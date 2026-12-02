using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PropMaster.Api.Data;
using PropMaster.Api.Models;

namespace PropMaster.Api.Controllers;

[ApiController]
[Route("api/electricity")]
[Authorize]
public class ElectricityBillsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ElectricityBillsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetBills([FromQuery] string? propertyId, [FromQuery] string? unitId)
    {
        var query = _db.ElectricityBills.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(propertyId))
            query = query.Where(b => b.PropertyId == propertyId);
        if (!string.IsNullOrWhiteSpace(unitId))
            query = query.Where(b => b.UnitId == unitId);

        var bills = await query.OrderByDescending(b => b.RecordedAt).ToListAsync();
        return Ok(new { success = true, data = bills, timestamp = DateTime.UtcNow });
    }

    [HttpPost]
    [HttpPost("readings")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> RecordReading([FromBody] RecordElectricityReadingRequest request)
    {
        if (request.CurrentReading < request.PreviousReading)
        {
            return BadRequest(new { success = false, message = "CurrentReading cannot be less than PreviousReading.", timestamp = DateTime.UtcNow });
        }

        var settings = await _db.SystemSettings.AsNoTracking().FirstOrDefaultAsync();
        var unit = await _db.RoomUnits.AsNoTracking().FirstOrDefaultAsync(u => u.Id == request.UnitId);

        var unitsConsumed = request.CurrentReading - request.PreviousReading;
        var ratePerUnit = request.RatePerUnit ?? settings?.ElectricityRatePerUnit ?? 8.00m;
        var fixedCharge = request.FixedCharge ?? 150.00m;
        var totalAmount = (unitsConsumed * ratePerUnit) + fixedCharge;

        var bill = new ElectricityBill
        {
            Id = Guid.NewGuid().ToString("N")[..12],
            BillNumber = $"EL-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..4].ToUpperInvariant()}",
            PropertyId = request.PropertyId,
            UnitId = request.UnitId,
            MeterNumber = request.MeterNumber ?? unit?.MeterNumber,
            BillingMonth = request.BillingMonth,
            PreviousReading = request.PreviousReading,
            CurrentReading = request.CurrentReading,
            UnitsConsumed = unitsConsumed,
            RatePerUnit = ratePerUnit,
            FixedCharge = fixedCharge,
            LoadLimit = request.LoadLimit ?? unit?.LoadLimit ?? settings?.ElectricityLoadLimit,
            TotalAmount = totalAmount,
            Status = "Pending",
            DueDate = request.DueDate.Date,
            RecordedAt = DateTime.UtcNow.Date,
            Notes = request.Notes
        };

        _db.ElectricityBills.Add(bill);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = bill, timestamp = DateTime.UtcNow });
    }

    [HttpPost("pay")]
    public async Task<IActionResult> PayBill([FromBody] PayElectricityBillRequest request)
    {
        var bill = await _db.ElectricityBills.FirstOrDefaultAsync(b => b.Id == request.BillId);
        if (bill is null)
        {
            return NotFound(new { success = false, message = $"Electricity bill '{request.BillId}' not found.", timestamp = DateTime.UtcNow });
        }

        if (string.Equals(bill.Status, "Paid", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { success = false, message = "Electricity bill is already paid.", timestamp = DateTime.UtcNow });
        }

        bill.Status = "Paid";
        bill.PaidAt = DateTime.UtcNow;

        var txn = new PaymentTransaction
        {
            Id = Guid.NewGuid().ToString("N")[..12],
            TransactionRef = $"TXN-{DateTime.UtcNow:yyyyMMddHHmmss}-{Guid.NewGuid().ToString("N")[..4].ToUpperInvariant()}",
            ReceiptNumber = $"RCP-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..4].ToUpperInvariant()}",
            TxnType = "Electricity",
            PropertyId = bill.PropertyId,
            CustomerId = request.CustomerId,
            ElectricityBillId = bill.Id,
            PayerName = request.PayerName,
            Amount = bill.TotalAmount,
            Method = string.IsNullOrWhiteSpace(request.Method) ? "UPI" : request.Method,
            Status = "Paid",
            PaidAt = DateTime.UtcNow,
            Notes = $"Payment for electricity bill {bill.BillNumber}"
        };

        _db.PaymentTransactions.Add(txn);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = txn, timestamp = DateTime.UtcNow });
    }
}

public record RecordElectricityReadingRequest(
    string PropertyId,
    string UnitId,
    string? MeterNumber,
    string BillingMonth,
    int PreviousReading,
    int CurrentReading,
    decimal? RatePerUnit,
    decimal? FixedCharge,
    int? LoadLimit,
    DateTime DueDate,
    string? Notes);

public record PayElectricityBillRequest(
    string BillId,
    string PayerName,
    string? CustomerId,
    string? Method);
