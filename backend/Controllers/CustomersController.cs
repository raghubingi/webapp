using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PropMaster.Api.Data;
using PropMaster.Api.Models;

namespace PropMaster.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CustomersController : ControllerBase
{
    private readonly AppDbContext _db;

    public CustomersController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? propertyId)
    {
        var query = _db.Customers.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(propertyId))
            query = query.Where(c => c.PropertyId == propertyId);

        var customers = await query.OrderByDescending(c => c.MoveInDate).ToListAsync();
        return Ok(new { success = true, data = customers, timestamp = DateTime.UtcNow });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var customer = await _db.Customers.AsNoTracking().FirstOrDefaultAsync(c => c.Id == id);
        if (customer is null)
        {
            return NotFound(new { success = false, message = $"Customer '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        return Ok(new { success = true, data = customer, timestamp = DateTime.UtcNow });
    }

    [HttpPost]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> Onboard([FromBody] OnboardCustomerRequest request)
    {
        var customer = new Customer
        {
            Id = Guid.NewGuid().ToString("N")[..12],
            UserId = request.UserId,
            FullName = request.FullName,
            Phone = request.Phone,
            Email = request.Email,
            Address = request.Address,
            IdDocumentType = request.IdDocumentType,
            IdDocumentNumber = request.IdDocumentNumber,
            PropertyId = request.PropertyId,
            BuildingId = request.BuildingId,
            FloorId = request.FloorId,
            UnitId = request.UnitId,
            BedId = request.BedId,
            MoveInDate = request.MoveInDate.Date,
            MoveOutDate = request.MoveOutDate?.Date,
            AgreementStartDate = (request.AgreementStartDate ?? request.MoveInDate).Date,
            AgreementEndDate = (request.AgreementEndDate ?? request.MoveInDate.AddMonths(11)).Date,
            Deposit = request.Deposit ?? 0,
            MonthlyRent = request.MonthlyRent,
            OutstandingBalance = request.OutstandingBalance ?? 0,
            NextDueDate = (request.NextDueDate ?? request.MoveInDate.AddMonths(1)).Date,
            Status = string.IsNullOrWhiteSpace(request.Status) ? "Active" : request.Status,
            ResidentType = string.IsNullOrWhiteSpace(request.ResidentType) ? "Tenant" : request.ResidentType
        };

        _db.Customers.Add(customer);

        var unit = await _db.RoomUnits.FirstOrDefaultAsync(u => u.Id == request.UnitId);
        if (unit is not null && unit.Status == "Available")
        {
            unit.Status = "Occupied";
        }

        if (!string.IsNullOrWhiteSpace(request.BedId))
        {
            var bed = await _db.Beds.FirstOrDefaultAsync(b => b.Id == request.BedId);
            if (bed is not null)
            {
                bed.Status = "Occupied";
            }
        }

        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = customer.Id }, new { success = true, data = customer, timestamp = DateTime.UtcNow });
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> Update(string id, [FromBody] UpdateCustomerRequest request)
    {
        var customer = await _db.Customers.FirstOrDefaultAsync(c => c.Id == id);
        if (customer is null)
        {
            return NotFound(new { success = false, message = $"Customer '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        if (request.FullName is not null) customer.FullName = request.FullName;
        if (request.Phone is not null) customer.Phone = request.Phone;
        if (request.Email is not null) customer.Email = request.Email;
        if (request.Address is not null) customer.Address = request.Address;
        if (request.IdDocumentType is not null) customer.IdDocumentType = request.IdDocumentType;
        if (request.IdDocumentNumber is not null) customer.IdDocumentNumber = request.IdDocumentNumber;
        if (request.UnitId is not null) customer.UnitId = request.UnitId;
        if (request.BedId is not null) customer.BedId = request.BedId;
        if (request.MoveOutDate.HasValue) customer.MoveOutDate = request.MoveOutDate.Value.Date;
        if (request.AgreementEndDate.HasValue) customer.AgreementEndDate = request.AgreementEndDate.Value.Date;
        if (request.Deposit.HasValue) customer.Deposit = request.Deposit.Value;
        if (request.MonthlyRent.HasValue) customer.MonthlyRent = request.MonthlyRent.Value;
        if (request.OutstandingBalance.HasValue) customer.OutstandingBalance = request.OutstandingBalance.Value;
        if (request.NextDueDate.HasValue) customer.NextDueDate = request.NextDueDate.Value.Date;
        if (request.Status is not null) customer.Status = request.Status;
        if (request.ResidentType is not null) customer.ResidentType = request.ResidentType;

        await _db.SaveChangesAsync();
        return Ok(new { success = true, data = customer, timestamp = DateTime.UtcNow });
    }

    [HttpPost("{id}/move-out")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> MoveOut(string id, [FromBody] MoveOutCustomerRequest? request = null)
    {
        var customer = await _db.Customers.FirstOrDefaultAsync(c => c.Id == id);
        if (customer is null)
        {
            return NotFound(new { success = false, message = $"Customer '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        customer.Status = string.IsNullOrWhiteSpace(request?.Status) ? "Moved Out" : request.Status;
        customer.MoveOutDate = (request?.MoveOutDate ?? DateTime.UtcNow).Date;

        if (!string.IsNullOrWhiteSpace(customer.BedId))
        {
            var bed = await _db.Beds.FirstOrDefaultAsync(b => b.Id == customer.BedId);
            if (bed is not null)
            {
                bed.Status = "Available";
            }
        }

        var unit = await _db.RoomUnits.FirstOrDefaultAsync(u => u.Id == customer.UnitId);
        if (unit is not null)
        {
            var unitBeds = await _db.Beds.Where(b => b.UnitId == unit.Id).ToListAsync();
            if (unitBeds.Count > 0)
            {
                var occupiedBeds = unitBeds.Count(b => b.Id != customer.BedId && string.Equals(b.Status, "Occupied", StringComparison.OrdinalIgnoreCase));
                unit.Status = occupiedBeds == 0 ? "Available" : (occupiedBeds < unitBeds.Count ? "Partially Occupied" : "Occupied");
            }
            else
            {
                var hasOtherActiveCustomer = await _db.Customers.AnyAsync(c =>
                    c.Id != customer.Id &&
                    c.UnitId == unit.Id &&
                    c.Status != "Moved Out" &&
                    c.Status != "Inactive");

                if (!hasOtherActiveCustomer)
                {
                    unit.Status = "Available";
                }
            }
        }

        await _db.SaveChangesAsync();
        return Ok(new { success = true, data = customer, timestamp = DateTime.UtcNow });
    }

    [HttpGet("/api/bookings")]
    public async Task<IActionResult> GetBookings([FromQuery] string? propertyId, [FromQuery] string? status)
    {
        var query = _db.Bookings.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(propertyId))
            query = query.Where(b => b.PropertyId == propertyId);
        if (!string.IsNullOrWhiteSpace(status))
            query = query.Where(b => b.Status == status);

        var bookings = await query.OrderByDescending(b => b.CreatedAt).ToListAsync();
        return Ok(new { success = true, data = bookings, timestamp = DateTime.UtcNow });
    }

    [HttpPost("/api/bookings")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER,CUSTOMER")]
    public async Task<IActionResult> CreateBooking([FromBody] CreateBookingRequest request)
    {
        var booking = new Booking
        {
            Id = Guid.NewGuid().ToString("N")[..12],
            BookingNumber = string.IsNullOrWhiteSpace(request.BookingNumber)
                ? $"BKG-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..4].ToUpperInvariant()}"
                : request.BookingNumber,
            CustomerName = request.CustomerName,
            CustomerPhone = request.CustomerPhone,
            CustomerEmail = request.CustomerEmail,
            CustomerId = request.CustomerId,
            PropertyId = request.PropertyId,
            BuildingId = request.BuildingId,
            UnitId = request.UnitId,
            BedId = request.BedId,
            CheckInDate = request.CheckInDate.Date,
            MonthlyRent = request.MonthlyRent,
            TokenAmount = request.TokenAmount ?? 0,
            Status = string.IsNullOrWhiteSpace(request.Status) ? "Pending" : request.Status,
            Notes = request.Notes,
            CreatedAt = DateTime.UtcNow
        };

        _db.Bookings.Add(booking);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = booking, timestamp = DateTime.UtcNow });
    }

    [HttpPatch("/api/bookings/{id}/status")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> UpdateBookingStatus(string id, [FromBody] UpdateBookingStatusRequest request)
    {
        var booking = await _db.Bookings.FirstOrDefaultAsync(b => b.Id == id);
        if (booking is null)
        {
            return NotFound(new { success = false, message = $"Booking '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        booking.Status = request.Status;
        if (request.Notes is not null)
        {
            booking.Notes = request.Notes;
        }

        await _db.SaveChangesAsync();
        return Ok(new { success = true, data = booking, timestamp = DateTime.UtcNow });
    }
}

public record OnboardCustomerRequest(
    string? UserId,
    string FullName,
    string Phone,
    string Email,
    string Address,
    string IdDocumentType,
    string IdDocumentNumber,
    string PropertyId,
    string BuildingId,
    string FloorId,
    string UnitId,
    string? BedId,
    DateTime MoveInDate,
    DateTime? MoveOutDate,
    DateTime? AgreementStartDate,
    DateTime? AgreementEndDate,
    decimal? Deposit,
    decimal MonthlyRent,
    decimal? OutstandingBalance,
    DateTime? NextDueDate,
    string? Status,
    string? ResidentType);

public record UpdateCustomerRequest(
    string? FullName,
    string? Phone,
    string? Email,
    string? Address,
    string? IdDocumentType,
    string? IdDocumentNumber,
    string? UnitId,
    string? BedId,
    DateTime? MoveOutDate,
    DateTime? AgreementEndDate,
    decimal? Deposit,
    decimal? MonthlyRent,
    decimal? OutstandingBalance,
    DateTime? NextDueDate,
    string? Status,
    string? ResidentType);

public record MoveOutCustomerRequest(
    DateTime? MoveOutDate,
    string? Status,
    string? Notes);

public record CreateBookingRequest(
    string? BookingNumber,
    string CustomerName,
    string CustomerPhone,
    string CustomerEmail,
    string? CustomerId,
    string PropertyId,
    string BuildingId,
    string UnitId,
    string? BedId,
    DateTime CheckInDate,
    decimal MonthlyRent,
    decimal? TokenAmount,
    string? Status,
    string? Notes);

public record UpdateBookingStatusRequest(
    string Status,
    string? Notes);
