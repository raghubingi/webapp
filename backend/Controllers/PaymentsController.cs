using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PropMaster.Api.Data;
using PropMaster.Api.Models;

namespace PropMaster.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PaymentsController : ControllerBase
{
    private readonly AppDbContext _db;

    public PaymentsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetTransactions([FromQuery] string? propertyId, [FromQuery] string? customerId)
    {
        var query = _db.PaymentTransactions.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(propertyId))
            query = query.Where(t => t.PropertyId == propertyId);
        if (!string.IsNullOrWhiteSpace(customerId))
            query = query.Where(t => t.CustomerId == customerId);

        var transactions = await query.OrderByDescending(t => t.PaidAt).ToListAsync();
        return Ok(new { success = true, data = transactions, timestamp = DateTime.UtcNow });
    }

    [HttpPost]
    public async Task<IActionResult> RecordPayment([FromBody] RecordPaymentRequest request)
    {
        var txn = new PaymentTransaction
        {
            Id = Guid.NewGuid().ToString("N")[..12],
            TransactionRef = string.IsNullOrWhiteSpace(request.TransactionRef)
                ? $"TXN-{DateTime.UtcNow:yyyyMMddHHmmss}-{Guid.NewGuid().ToString("N")[..4].ToUpperInvariant()}"
                : request.TransactionRef,
            ReceiptNumber = string.IsNullOrWhiteSpace(request.ReceiptNumber)
                ? $"RCP-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..4].ToUpperInvariant()}"
                : request.ReceiptNumber,
            TxnType = string.IsNullOrWhiteSpace(request.TxnType) ? "Rent" : request.TxnType,
            PropertyId = request.PropertyId,
            CustomerId = request.CustomerId,
            InvoiceId = request.InvoiceId,
            ElectricityBillId = request.ElectricityBillId,
            PayerName = request.PayerName,
            Amount = request.Amount,
            Method = string.IsNullOrWhiteSpace(request.Method) ? "UPI" : request.Method,
            Status = string.IsNullOrWhiteSpace(request.Status) ? "Paid" : request.Status,
            PaidAt = DateTime.UtcNow,
            Notes = request.Notes
        };

        _db.PaymentTransactions.Add(txn);

        if (!string.IsNullOrWhiteSpace(request.InvoiceId))
        {
            var invoice = await _db.RentInvoices.FirstOrDefaultAsync(i => i.Id == request.InvoiceId);
            if (invoice is not null)
            {
                invoice.PaidAmount += request.Amount;
                invoice.Status = invoice.PaidAmount >= invoice.TotalAmount ? "Paid" : "Partial";
            }
        }

        if (!string.IsNullOrWhiteSpace(request.ElectricityBillId))
        {
            var bill = await _db.ElectricityBills.FirstOrDefaultAsync(b => b.Id == request.ElectricityBillId);
            if (bill is not null)
            {
                bill.Status = "Paid";
                bill.PaidAt = DateTime.UtcNow;
            }
        }

        await _db.SaveChangesAsync();
        return Ok(new { success = true, data = txn, timestamp = DateTime.UtcNow });
    }

    [HttpPost("{id}/refund")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> RefundPayment(string id, [FromBody] RefundPaymentRequest? request = null)
    {
        var txn = await _db.PaymentTransactions.FirstOrDefaultAsync(t => t.Id == id);
        if (txn is null)
        {
            return NotFound(new { success = false, message = $"Transaction '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        if (string.Equals(txn.Status, "Refunded", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { success = false, message = "Transaction is already refunded.", timestamp = DateTime.UtcNow });
        }

        txn.Status = "Refunded";
        var reason = request?.Reason ?? request?.Notes;
        if (!string.IsNullOrWhiteSpace(reason))
        {
            txn.Notes = string.IsNullOrWhiteSpace(txn.Notes)
                ? $"Refunded: {reason}"
                : $"{txn.Notes} | Refunded: {reason}";
        }

        await _db.SaveChangesAsync();
        return Ok(new { success = true, data = txn, timestamp = DateTime.UtcNow });
    }
}

public record RefundPaymentRequest(string? Reason, string? Notes);

public record RecordPaymentRequest(
    string? TransactionRef,
    string? ReceiptNumber,
    string? TxnType,
    string PropertyId,
    string? CustomerId,
    string? InvoiceId,
    string? ElectricityBillId,
    string PayerName,
    decimal Amount,
    string? Method,
    string? Status,
    string? Notes);
