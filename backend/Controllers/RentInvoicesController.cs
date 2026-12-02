using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PropMaster.Api.Data;
using PropMaster.Api.Models;

namespace PropMaster.Api.Controllers;

[ApiController]
[Route("api/invoices")]
[Authorize]
public class RentInvoicesController : ControllerBase
{
    private readonly AppDbContext _db;

    public RentInvoicesController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? customerId, [FromQuery] string? propertyId)
    {
        var query = _db.RentInvoices.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(customerId))
            query = query.Where(i => i.CustomerId == customerId);
        if (!string.IsNullOrWhiteSpace(propertyId))
            query = query.Where(i => i.PropertyId == propertyId);

        var invoices = await query.OrderByDescending(i => i.CreatedAt).ToListAsync();
        return Ok(new { success = true, data = invoices, timestamp = DateTime.UtcNow });
    }

    [HttpPost]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> Create([FromBody] CreateRentInvoiceRequest request)
    {
        var maintenance = request.MaintenanceAmount ?? 0;
        var lateFee = request.LateFee ?? 0;
        var total = request.TotalAmount ?? (request.RentAmount + maintenance + lateFee);

        var invoice = new RentInvoice
        {
            Id = Guid.NewGuid().ToString("N")[..12],
            InvoiceNumber = string.IsNullOrWhiteSpace(request.InvoiceNumber)
                ? $"INV-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..4].ToUpperInvariant()}"
                : request.InvoiceNumber,
            CustomerId = request.CustomerId,
            PropertyId = request.PropertyId,
            UnitId = request.UnitId,
            BillingMonth = request.BillingMonth,
            RentAmount = request.RentAmount,
            MaintenanceAmount = maintenance,
            LateFee = lateFee,
            TotalAmount = total,
            PaidAmount = request.PaidAmount ?? 0,
            DueDate = request.DueDate.Date,
            Status = string.IsNullOrWhiteSpace(request.Status) ? "Pending" : request.Status,
            CreatedAt = DateTime.UtcNow.Date
        };

        _db.RentInvoices.Add(invoice);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = invoice, timestamp = DateTime.UtcNow });
    }
}

public record CreateRentInvoiceRequest(
    string? InvoiceNumber,
    string CustomerId,
    string PropertyId,
    string UnitId,
    string BillingMonth,
    decimal RentAmount,
    decimal? MaintenanceAmount,
    decimal? LateFee,
    decimal? TotalAmount,
    decimal? PaidAmount,
    DateTime DueDate,
    string? Status);
