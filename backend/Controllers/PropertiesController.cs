using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PropMaster.Api.Data;
using PropMaster.Api.Models;

namespace PropMaster.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PropertiesController : ControllerBase
{
    private readonly AppDbContext _db;

    public PropertiesController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var items = await _db.Properties
            .AsNoTracking()
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync();

        var assignments = await _db.ManagerProperties.AsNoTracking().ToListAsync();
        var managerMap = assignments
            .GroupBy(a => a.PropertyId)
            .ToDictionary(g => g.Key, g => g.Select(x => x.ManagerId).ToList());

        var subMap = await _db.PropertySubscriptions
            .AsNoTracking()
            .GroupBy(s => s.PropertyId)
            .ToDictionaryAsync(g => g.Key, g => g.OrderByDescending(s => s.StartDate).First().Id);

        var result = items.Select(p => new
        {
            p.Id,
            p.Name,
            p.PropertyType,
            Type = p.PropertyType,
            p.OwnerName,
            p.ContactNumber,
            p.Email,
            p.Address,
            p.City,
            p.State,
            p.PinCode,
            p.TotalBuildings,
            p.TotalFloors,
            p.TotalUnits,
            p.Status,
            p.MonthlyRevenueTarget,
            p.CreatedAt,
            SubscriptionId = subMap.GetValueOrDefault(p.Id),
            AssignedManagerIds = managerMap.GetValueOrDefault(p.Id) ?? new List<string>()
        });

        return Ok(new { success = true, data = result, timestamp = DateTime.UtcNow });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var p = await _db.Properties.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
        if (p is null)
        {
            return NotFound(new { success = false, message = $"Property '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        var assignedManagerIds = await _db.ManagerProperties
            .AsNoTracking()
            .Where(mp => mp.PropertyId == id)
            .Select(mp => mp.ManagerId)
            .ToListAsync();

        var subscriptionId = await _db.PropertySubscriptions
            .AsNoTracking()
            .Where(s => s.PropertyId == id)
            .OrderByDescending(s => s.StartDate)
            .Select(s => s.Id)
            .FirstOrDefaultAsync();

        var result = new
        {
            p.Id,
            p.Name,
            p.PropertyType,
            Type = p.PropertyType,
            p.OwnerName,
            p.ContactNumber,
            p.Email,
            p.Address,
            p.City,
            p.State,
            p.PinCode,
            p.TotalBuildings,
            p.TotalFloors,
            p.TotalUnits,
            p.Status,
            p.MonthlyRevenueTarget,
            p.CreatedAt,
            SubscriptionId = subscriptionId,
            AssignedManagerIds = assignedManagerIds
        };

        return Ok(new { success = true, data = result, timestamp = DateTime.UtcNow });
    }

    [HttpPost]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> Create([FromBody] CreatePropertyRequest request)
    {
        var propertyType = !string.IsNullOrWhiteSpace(request.PropertyType)
            ? request.PropertyType
            : (!string.IsNullOrWhiteSpace(request.Type) ? request.Type : "PG");

        var isManagerOnly = User.IsInRole("MANAGER") && !User.IsInRole("SUPER_ADMIN");
        var resolvedStatus = string.IsNullOrWhiteSpace(request.Status) ? "Active" : request.Status;
        if (isManagerOnly)
        {
            var settings = await _db.SystemSettings.AsNoTracking().FirstOrDefaultAsync(s => s.Id == 1);
            resolvedStatus = settings?.AutoApproveProperties == true ? "Active" : "Pending Approval";
        }

        var property = new Property
        {
            Id = $"PROP-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
            Name = request.Name,
            PropertyType = propertyType,
            OwnerName = request.OwnerName,
            ContactNumber = request.ContactNumber,
            Email = request.Email,
            Address = request.Address,
            City = request.City,
            State = request.State,
            PinCode = request.PinCode,
            TotalBuildings = request.TotalBuildings ?? 1,
            TotalFloors = request.TotalFloors ?? 1,
            TotalUnits = request.TotalUnits ?? 0,
            Status = resolvedStatus,
            MonthlyRevenueTarget = request.MonthlyRevenueTarget ?? 0,
            CreatedAt = DateTime.UtcNow.Date
        };

        _db.Properties.Add(property);

        var managerIds = request.AssignedManagerIds?.Where(mid => !string.IsNullOrWhiteSpace(mid)).Distinct().ToList() ?? new List<string>();
        if (isManagerOnly)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var email = User.FindFirstValue(ClaimTypes.Email)?.ToLowerInvariant();
            var mgr = await _db.Managers.AsNoTracking().FirstOrDefaultAsync(m =>
                (!string.IsNullOrEmpty(userId) && m.UserId == userId) ||
                (!string.IsNullOrEmpty(email) && m.Email.ToLower() == email));
            if (mgr is not null && !managerIds.Contains(mgr.Id))
            {
                managerIds.Add(mgr.Id);
            }
        }
        foreach (var managerId in managerIds)
        {
            _db.ManagerProperties.Add(new ManagerProperty { ManagerId = managerId, PropertyId = property.Id });
        }

        await _db.SaveChangesAsync();

        var result = new
        {
            property.Id,
            property.Name,
            property.PropertyType,
            Type = property.PropertyType,
            property.OwnerName,
            property.ContactNumber,
            property.Email,
            property.Address,
            property.City,
            property.State,
            property.PinCode,
            property.TotalBuildings,
            property.TotalFloors,
            property.TotalUnits,
            property.Status,
            property.MonthlyRevenueTarget,
            property.CreatedAt,
            AssignedManagerIds = managerIds
        };

        return CreatedAtAction(nameof(GetById), new { id = property.Id }, new { success = true, data = result, timestamp = DateTime.UtcNow });
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> Update(string id, [FromBody] UpdatePropertyRequest request)
    {
        var property = await _db.Properties.FirstOrDefaultAsync(p => p.Id == id);
        if (property is null)
        {
            return NotFound(new { success = false, message = $"Property '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        var propertyType = request.PropertyType ?? request.Type;
        if (request.Name is not null) property.Name = request.Name;
        if (propertyType is not null) property.PropertyType = propertyType;
        if (request.OwnerName is not null) property.OwnerName = request.OwnerName;
        if (request.ContactNumber is not null) property.ContactNumber = request.ContactNumber;
        if (request.Email is not null) property.Email = request.Email;
        if (request.Address is not null) property.Address = request.Address;
        if (request.City is not null) property.City = request.City;
        if (request.State is not null) property.State = request.State;
        if (request.PinCode is not null) property.PinCode = request.PinCode;
        if (request.TotalBuildings.HasValue) property.TotalBuildings = request.TotalBuildings.Value;
        if (request.TotalFloors.HasValue) property.TotalFloors = request.TotalFloors.Value;
        if (request.TotalUnits.HasValue) property.TotalUnits = request.TotalUnits.Value;
        if (request.Status is not null) property.Status = request.Status;
        if (request.MonthlyRevenueTarget.HasValue) property.MonthlyRevenueTarget = request.MonthlyRevenueTarget.Value;

        if (request.AssignedManagerIds is not null)
        {
            var existing = await _db.ManagerProperties.Where(mp => mp.PropertyId == id).ToListAsync();
            _db.ManagerProperties.RemoveRange(existing);
            foreach (var managerId in request.AssignedManagerIds.Where(mid => !string.IsNullOrWhiteSpace(mid)).Distinct())
            {
                _db.ManagerProperties.Add(new ManagerProperty { ManagerId = managerId, PropertyId = id });
            }
        }

        await _db.SaveChangesAsync();
        return Ok(new { success = true, data = property, timestamp = DateTime.UtcNow });
    }

    [HttpPatch("{id}/status")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> UpdateStatus(string id, [FromBody] UpdatePropertyStatusRequest request)
    {
        var property = await _db.Properties.FirstOrDefaultAsync(p => p.Id == id);
        if (property is null)
        {
            return NotFound(new { success = false, message = $"Property '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        property.Status = request.Status;
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = property, timestamp = DateTime.UtcNow });
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "SUPER_ADMIN")]
    public async Task<IActionResult> Delete(string id)
    {
        var property = await _db.Properties.FirstOrDefaultAsync(p => p.Id == id);
        if (property is null)
        {
            return NotFound(new { success = false, message = $"Property '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        _db.Properties.Remove(property);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = new { deleted = true }, timestamp = DateTime.UtcNow });
    }
}

public record CreatePropertyRequest(
    string Name,
    string? PropertyType,
    string? Type,
    string OwnerName,
    string ContactNumber,
    string Email,
    string Address,
    string City,
    string State,
    string PinCode,
    int? TotalBuildings,
    int? TotalFloors,
    int? TotalUnits,
    string? Status,
    decimal? MonthlyRevenueTarget,
    List<string>? AssignedManagerIds);

public record UpdatePropertyRequest(
    string? Name,
    string? PropertyType,
    string? Type,
    string? OwnerName,
    string? ContactNumber,
    string? Email,
    string? Address,
    string? City,
    string? State,
    string? PinCode,
    int? TotalBuildings,
    int? TotalFloors,
    int? TotalUnits,
    string? Status,
    decimal? MonthlyRevenueTarget,
    List<string>? AssignedManagerIds);

public record UpdatePropertyStatusRequest(string Status);
