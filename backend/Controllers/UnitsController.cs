using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PropMaster.Api.Data;
using PropMaster.Api.Models;

namespace PropMaster.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UnitsController : ControllerBase
{
    private readonly AppDbContext _db;

    public UnitsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? propertyId, [FromQuery] string? buildingId, [FromQuery] string? floorId)
    {
        var query = _db.RoomUnits.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(propertyId))
            query = query.Where(u => u.PropertyId == propertyId);
        if (!string.IsNullOrWhiteSpace(buildingId))
            query = query.Where(u => u.BuildingId == buildingId);
        if (!string.IsNullOrWhiteSpace(floorId))
            query = query.Where(u => u.FloorId == floorId);

        var units = await query.OrderBy(u => u.UnitNumber).ToListAsync();
        var unitIds = units.Select(u => u.Id).ToList();

        var beds = await _db.Beds
            .AsNoTracking()
            .Where(b => unitIds.Contains(b.UnitId))
            .OrderBy(b => b.BedNumber)
            .ToListAsync();

        var activeCustomers = await _db.Customers
            .AsNoTracking()
            .Where(c => unitIds.Contains(c.UnitId) && c.Status != "Moved Out" && c.Status != "Inactive")
            .ToListAsync();

        var bedsByUnit = beds.GroupBy(b => b.UnitId).ToDictionary(g => g.Key, g => g.ToList());
        var customerByBed = activeCustomers
            .Where(c => !string.IsNullOrWhiteSpace(c.BedId))
            .GroupBy(c => c.BedId!)
            .ToDictionary(g => g.Key, g => g.First());
        var customerByUnit = activeCustomers
            .Where(c => string.IsNullOrWhiteSpace(c.BedId))
            .GroupBy(c => c.UnitId)
            .ToDictionary(g => g.Key, g => g.First());

        var result = units.Select(u =>
        {
            var unitBeds = (bedsByUnit.GetValueOrDefault(u.Id) ?? new List<Bed>()).Select(b =>
            {
                var bedCustomer = customerByBed.GetValueOrDefault(b.Id);
                return new
                {
                    b.Id,
                    b.UnitId,
                    b.BedNumber,
                    b.Status,
                    b.MonthlyRent,
                    CustomerId = bedCustomer?.Id,
                    CustomerName = bedCustomer?.FullName
                };
            }).ToList();

            var unitCustomer = customerByUnit.GetValueOrDefault(u.Id);
            return new
            {
                u.Id,
                u.PropertyId,
                u.BuildingId,
                u.FloorId,
                u.UnitNumber,
                u.MeterNumber,
                u.LoadLimit,
                u.Category,
                u.AreaSqFt,
                u.MonthlyRent,
                u.DepositAmount,
                u.MaintenanceCharge,
                u.Status,
                u.LeaseStartDate,
                u.LeaseEndDate,
                CustomerId = unitCustomer?.Id,
                CustomerName = unitCustomer?.FullName,
                Amenities = Array.Empty<string>(),
                Beds = unitBeds
            };
        });

        return Ok(new { success = true, data = result, timestamp = DateTime.UtcNow });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id)
    {
        var unit = await _db.RoomUnits.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id);
        if (unit is null)
        {
            return NotFound(new { success = false, message = $"Unit '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        var beds = await _db.Beds
            .AsNoTracking()
            .Where(b => b.UnitId == unit.Id)
            .OrderBy(b => b.BedNumber)
            .ToListAsync();

        var activeCustomers = await _db.Customers
            .AsNoTracking()
            .Where(c => c.UnitId == unit.Id && c.Status != "Moved Out" && c.Status != "Inactive")
            .ToListAsync();

        var customerByBed = activeCustomers
            .Where(c => !string.IsNullOrWhiteSpace(c.BedId))
            .GroupBy(c => c.BedId!)
            .ToDictionary(g => g.Key, g => g.First());
        var unitCustomer = activeCustomers.FirstOrDefault(c => string.IsNullOrWhiteSpace(c.BedId));

        var result = new
        {
            unit.Id,
            unit.PropertyId,
            unit.BuildingId,
            unit.FloorId,
            unit.UnitNumber,
            unit.MeterNumber,
            unit.LoadLimit,
            unit.Category,
            unit.AreaSqFt,
            unit.MonthlyRent,
            unit.DepositAmount,
            unit.MaintenanceCharge,
            unit.Status,
            unit.LeaseStartDate,
            unit.LeaseEndDate,
            CustomerId = unitCustomer?.Id,
            CustomerName = unitCustomer?.FullName,
            Amenities = Array.Empty<string>(),
            Beds = beds.Select(b =>
            {
                var bedCustomer = customerByBed.GetValueOrDefault(b.Id);
                return new
                {
                    b.Id,
                    b.UnitId,
                    b.BedNumber,
                    b.Status,
                    b.MonthlyRent,
                    CustomerId = bedCustomer?.Id,
                    CustomerName = bedCustomer?.FullName
                };
            }).ToList()
        };

        return Ok(new { success = true, data = result, timestamp = DateTime.UtcNow });
    }

    [HttpPost]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> Create([FromBody] CreateUnitRequest request)
    {
        var unit = new RoomUnit
        {
            Id = Guid.NewGuid().ToString("N")[..12],
            PropertyId = request.PropertyId,
            BuildingId = request.BuildingId,
            FloorId = request.FloorId,
            UnitNumber = request.UnitNumber,
            MeterNumber = request.MeterNumber,
            LoadLimit = request.LoadLimit,
            Category = request.Category,
            AreaSqFt = request.AreaSqFt ?? 200,
            MonthlyRent = request.MonthlyRent,
            DepositAmount = request.DepositAmount ?? 0,
            MaintenanceCharge = request.MaintenanceCharge ?? 0,
            Status = string.IsNullOrWhiteSpace(request.Status) ? "Available" : request.Status,
            LeaseStartDate = request.LeaseStartDate,
            LeaseEndDate = request.LeaseEndDate
        };

        _db.RoomUnits.Add(unit);

        var createdBeds = new List<Bed>();
        if (request.Beds is { Count: > 0 })
        {
            foreach (var bedReq in request.Beds)
            {
                var bed = new Bed
                {
                    Id = Guid.NewGuid().ToString("N")[..12],
                    UnitId = unit.Id,
                    BedNumber = bedReq.BedNumber,
                    Status = string.IsNullOrWhiteSpace(bedReq.Status) ? "Available" : bedReq.Status,
                    MonthlyRent = bedReq.MonthlyRent ?? unit.MonthlyRent
                };
                createdBeds.Add(bed);
            }
            _db.Beds.AddRange(createdBeds);
        }

        await _db.SaveChangesAsync();

        var result = new
        {
            unit.Id,
            unit.PropertyId,
            unit.BuildingId,
            unit.FloorId,
            unit.UnitNumber,
            unit.MeterNumber,
            unit.LoadLimit,
            unit.Category,
            unit.AreaSqFt,
            unit.MonthlyRent,
            unit.DepositAmount,
            unit.MaintenanceCharge,
            unit.Status,
            unit.LeaseStartDate,
            unit.LeaseEndDate,
            CustomerId = (string?)null,
            CustomerName = (string?)null,
            Amenities = Array.Empty<string>(),
            Beds = createdBeds
        };

        return CreatedAtAction(nameof(GetById), new { id = unit.Id }, new { success = true, data = result, timestamp = DateTime.UtcNow });
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> Update(string id, [FromBody] UpdateUnitRequest request)
    {
        var unit = await _db.RoomUnits.FirstOrDefaultAsync(u => u.Id == id);
        if (unit is null)
        {
            return NotFound(new { success = false, message = $"Unit '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        if (request.UnitNumber is not null) unit.UnitNumber = request.UnitNumber;
        if (request.MeterNumber is not null) unit.MeterNumber = request.MeterNumber;
        if (request.LoadLimit.HasValue) unit.LoadLimit = request.LoadLimit.Value;
        if (request.Category is not null) unit.Category = request.Category;
        if (request.AreaSqFt.HasValue) unit.AreaSqFt = request.AreaSqFt.Value;
        if (request.MonthlyRent.HasValue) unit.MonthlyRent = request.MonthlyRent.Value;
        if (request.DepositAmount.HasValue) unit.DepositAmount = request.DepositAmount.Value;
        if (request.MaintenanceCharge.HasValue) unit.MaintenanceCharge = request.MaintenanceCharge.Value;
        if (request.Status is not null) unit.Status = request.Status;
        if (request.LeaseStartDate.HasValue) unit.LeaseStartDate = request.LeaseStartDate;
        if (request.LeaseEndDate.HasValue) unit.LeaseEndDate = request.LeaseEndDate;

        await _db.SaveChangesAsync();
        return await GetById(unit.Id);
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> Delete(string id)
    {
        var unit = await _db.RoomUnits.FirstOrDefaultAsync(u => u.Id == id);
        if (unit is null)
        {
            return NotFound(new { success = false, message = $"Unit '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        var beds = await _db.Beds.Where(b => b.UnitId == unit.Id).ToListAsync();
        if (beds.Count > 0)
        {
            _db.Beds.RemoveRange(beds);
        }

        _db.RoomUnits.Remove(unit);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = new { deleted = true }, timestamp = DateTime.UtcNow });
    }

    [HttpGet("/api/buildings")]
    public async Task<IActionResult> GetBuildings([FromQuery] string? propertyId)
    {
        var query = _db.Buildings.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(propertyId))
            query = query.Where(b => b.PropertyId == propertyId);

        var buildings = await query.OrderBy(b => b.Name).ToListAsync();
        return Ok(new { success = true, data = buildings, timestamp = DateTime.UtcNow });
    }

    [HttpGet("/api/buildings/{id}")]
    public async Task<IActionResult> GetBuildingById(string id)
    {
        var building = await _db.Buildings.AsNoTracking().FirstOrDefaultAsync(b => b.Id == id);
        if (building is null)
        {
            return NotFound(new { success = false, message = $"Building '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        return Ok(new { success = true, data = building, timestamp = DateTime.UtcNow });
    }

    [HttpPost("/api/buildings")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> CreateBuilding([FromBody] CreateBuildingRequest request)
    {
        var building = new Building
        {
            Id = Guid.NewGuid().ToString("N")[..12],
            PropertyId = request.PropertyId,
            Name = request.Name,
            Code = request.Code,
            TotalFloors = request.TotalFloors ?? 1,
            TotalUnits = request.TotalUnits ?? 0,
            Status = string.IsNullOrWhiteSpace(request.Status) ? "Active" : request.Status,
            CreatedAt = DateTime.UtcNow.Date
        };

        _db.Buildings.Add(building);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = building, timestamp = DateTime.UtcNow });
    }

    [HttpPut("/api/buildings/{id}")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> UpdateBuilding(string id, [FromBody] UpdateBuildingRequest request)
    {
        var building = await _db.Buildings.FirstOrDefaultAsync(b => b.Id == id);
        if (building is null)
        {
            return NotFound(new { success = false, message = $"Building '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        if (request.Name is not null) building.Name = request.Name;
        if (request.Code is not null) building.Code = request.Code;
        if (request.TotalFloors.HasValue) building.TotalFloors = request.TotalFloors.Value;
        if (request.TotalUnits.HasValue) building.TotalUnits = request.TotalUnits.Value;
        if (request.Status is not null) building.Status = request.Status;

        await _db.SaveChangesAsync();
        return Ok(new { success = true, data = building, timestamp = DateTime.UtcNow });
    }

    [HttpDelete("/api/buildings/{id}")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> DeleteBuilding(string id)
    {
        var building = await _db.Buildings.FirstOrDefaultAsync(b => b.Id == id);
        if (building is null)
        {
            return NotFound(new { success = false, message = $"Building '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        _db.Buildings.Remove(building);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = new { deleted = true }, timestamp = DateTime.UtcNow });
    }

    [HttpGet("/api/floors")]
    public async Task<IActionResult> GetFloors([FromQuery] string? propertyId, [FromQuery] string? buildingId)
    {
        var query = _db.Floors.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(propertyId))
            query = query.Where(f => f.PropertyId == propertyId);
        if (!string.IsNullOrWhiteSpace(buildingId))
            query = query.Where(f => f.BuildingId == buildingId);

        var floors = await query.OrderBy(f => f.FloorNumber).ToListAsync();
        return Ok(new { success = true, data = floors, timestamp = DateTime.UtcNow });
    }

    [HttpGet("/api/floors/{id}")]
    public async Task<IActionResult> GetFloorById(string id)
    {
        var floor = await _db.Floors.AsNoTracking().FirstOrDefaultAsync(f => f.Id == id);
        if (floor is null)
        {
            return NotFound(new { success = false, message = $"Floor '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        return Ok(new { success = true, data = floor, timestamp = DateTime.UtcNow });
    }

    [HttpPost("/api/floors")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> CreateFloor([FromBody] CreateFloorRequest request)
    {
        var floor = new Floor
        {
            Id = Guid.NewGuid().ToString("N")[..12],
            PropertyId = request.PropertyId,
            BuildingId = request.BuildingId,
            FloorNumber = request.FloorNumber,
            Name = request.Name,
            TotalUnits = request.TotalUnits ?? 0,
            Status = string.IsNullOrWhiteSpace(request.Status) ? "Active" : request.Status
        };

        _db.Floors.Add(floor);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = floor, timestamp = DateTime.UtcNow });
    }

    [HttpPut("/api/floors/{id}")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> UpdateFloor(string id, [FromBody] UpdateFloorRequest request)
    {
        var floor = await _db.Floors.FirstOrDefaultAsync(f => f.Id == id);
        if (floor is null)
        {
            return NotFound(new { success = false, message = $"Floor '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        if (request.FloorNumber.HasValue) floor.FloorNumber = request.FloorNumber.Value;
        if (request.Name is not null) floor.Name = request.Name;
        if (request.TotalUnits.HasValue) floor.TotalUnits = request.TotalUnits.Value;
        if (request.Status is not null) floor.Status = request.Status;

        await _db.SaveChangesAsync();
        return Ok(new { success = true, data = floor, timestamp = DateTime.UtcNow });
    }

    [HttpDelete("/api/floors/{id}")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> DeleteFloor(string id)
    {
        var floor = await _db.Floors.FirstOrDefaultAsync(f => f.Id == id);
        if (floor is null)
        {
            return NotFound(new { success = false, message = $"Floor '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        _db.Floors.Remove(floor);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = new { deleted = true }, timestamp = DateTime.UtcNow });
    }
}

public record CreateBuildingRequest(
    string PropertyId,
    string Name,
    string Code,
    int? TotalFloors,
    int? TotalUnits,
    string? Status);

public record UpdateBuildingRequest(
    string? Name,
    string? Code,
    int? TotalFloors,
    int? TotalUnits,
    string? Status);

public record CreateFloorRequest(
    string PropertyId,
    string BuildingId,
    int FloorNumber,
    string Name,
    int? TotalUnits,
    string? Status);

public record UpdateFloorRequest(
    int? FloorNumber,
    string? Name,
    int? TotalUnits,
    string? Status);

public record UnitBedInput(
    string BedNumber,
    string? Status,
    decimal? MonthlyRent);

public record CreateUnitRequest(
    string PropertyId,
    string BuildingId,
    string FloorId,
    string UnitNumber,
    string? MeterNumber,
    int? LoadLimit,
    string Category,
    int? AreaSqFt,
    decimal MonthlyRent,
    decimal? DepositAmount,
    decimal? MaintenanceCharge,
    string? Status,
    DateTime? LeaseStartDate,
    DateTime? LeaseEndDate,
    List<UnitBedInput>? Beds = null);

public record UpdateUnitRequest(
    string? UnitNumber,
    string? MeterNumber,
    int? LoadLimit,
    string? Category,
    int? AreaSqFt,
    decimal? MonthlyRent,
    decimal? DepositAmount,
    decimal? MaintenanceCharge,
    string? Status,
    DateTime? LeaseStartDate,
    DateTime? LeaseEndDate);
