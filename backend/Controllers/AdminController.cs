using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PropMaster.Api.Data;
using PropMaster.Api.Models;

namespace PropMaster.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AdminController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet("settings")]
    public async Task<IActionResult> GetSettings()
    {
        var settings = await _db.SystemSettings.AsNoTracking().FirstOrDefaultAsync();
        return Ok(new { success = true, data = settings, timestamp = DateTime.UtcNow });
    }

    [HttpPut("settings")]
    [Authorize(Roles = "SUPER_ADMIN")]
    public async Task<IActionResult> UpdateSettings([FromBody] UpdateSystemSettingsRequest request)
    {
        var settings = await _db.SystemSettings.FirstOrDefaultAsync();
        if (settings is null)
        {
            settings = new SystemSettings { Id = 1 };
            _db.SystemSettings.Add(settings);
        }

        if (request.PlatformName is not null) settings.PlatformName = request.PlatformName;
        if (request.SupportEmail is not null) settings.SupportEmail = request.SupportEmail;
        if (request.SupportPhone is not null) settings.SupportPhone = request.SupportPhone;
        if (request.DefaultCurrency is not null) settings.DefaultCurrency = request.DefaultCurrency;
        if (request.TaxRatePercent.HasValue) settings.TaxRatePercent = request.TaxRatePercent.Value;
        if (request.LateFeePerDay.HasValue) settings.LateFeePerDay = request.LateFeePerDay.Value;
        if (request.ElectricityRatePerUnit.HasValue) settings.ElectricityRatePerUnit = request.ElectricityRatePerUnit.Value;
        if (request.ElectricityLoadLimit.HasValue) settings.ElectricityLoadLimit = request.ElectricityLoadLimit.Value;
        if (request.AutoApproveProperties.HasValue) settings.AutoApproveProperties = request.AutoApproveProperties.Value;
        if (request.MaintenanceMode.HasValue) settings.MaintenanceMode = request.MaintenanceMode.Value;
        if (request.EmailNotificationsEnabled.HasValue) settings.EmailNotificationsEnabled = request.EmailNotificationsEnabled.Value;
        if (request.SmsNotificationsEnabled.HasValue) settings.SmsNotificationsEnabled = request.SmsNotificationsEnabled.Value;
        if (request.FcmPushEnabled.HasValue) settings.FcmPushEnabled = request.FcmPushEnabled.Value;

        settings.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = settings, timestamp = DateTime.UtcNow });
    }

    [HttpGet("permissions")]
    public async Task<IActionResult> GetPermissions()
    {
        var map = await BuildRolePermissionsMapAsync();
        return Ok(new { success = true, data = map, timestamp = DateTime.UtcNow });
    }

    [HttpPut("permissions")]
    [Authorize(Roles = "SUPER_ADMIN")]
    public async Task<IActionResult> UpdatePermissions([FromBody] UpdateRolePermissionsRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Role))
        {
            return BadRequest(new { success = false, message = "Role is required.", timestamp = DateTime.UtcNow });
        }

        var existing = await _db.RolePermissions
            .Where(rp => rp.RoleName == request.Role)
            .ToListAsync();

        foreach (var (routePath, isEnabled) in request.Permissions)
        {
            var entry = existing.FirstOrDefault(e => e.RoutePath == routePath);
            if (entry is not null)
            {
                entry.IsEnabled = isEnabled;
                entry.UpdatedAt = DateTime.UtcNow;
            }
            else
            {
                _db.RolePermissions.Add(new RolePermission
                {
                    RoleName = request.Role,
                    RoutePath = routePath,
                    IsEnabled = isEnabled,
                    UpdatedAt = DateTime.UtcNow
                });
            }
        }

        await _db.SaveChangesAsync();
        var map = await BuildRolePermissionsMapAsync();
        return Ok(new { success = true, data = map, timestamp = DateTime.UtcNow });
    }

    [HttpGet("property-types")]
    public async Task<IActionResult> GetPropertyTypes()
    {
        var types = await _db.PropertyTypes.AsNoTracking().OrderBy(pt => pt.Code).ToListAsync();
        return Ok(new { success = true, data = types, timestamp = DateTime.UtcNow });
    }

    [HttpPatch("property-types/{code}/toggle")]
    [Authorize(Roles = "SUPER_ADMIN")]
    public async Task<IActionResult> TogglePropertyType(string code, [FromBody] TogglePropertyTypeRequest? request = null)
    {
        var propertyType = await _db.PropertyTypes
            .FirstOrDefaultAsync(pt => pt.Code.ToUpper() == code.ToUpper());

        if (propertyType is null)
        {
            return NotFound(new { success = false, message = $"Property type '{code}' not found.", timestamp = DateTime.UtcNow });
        }

        propertyType.Enabled = request?.Enabled ?? !propertyType.Enabled;
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = propertyType, timestamp = DateTime.UtcNow });
    }

    [HttpGet("managers")]
    public async Task<IActionResult> GetManagers()
    {
        var managers = await _db.Managers.AsNoTracking().OrderBy(m => m.FullName).ToListAsync();
        var assignments = await _db.ManagerProperties.AsNoTracking().ToListAsync();
        var map = assignments
            .GroupBy(a => a.ManagerId)
            .ToDictionary(g => g.Key, g => g.Select(x => x.PropertyId).ToList());

        var result = managers.Select(m => new
        {
            m.Id,
            m.UserId,
            m.FullName,
            Name = m.FullName,
            m.Email,
            m.Phone,
            m.EmployeeCode,
            m.City,
            m.Status,
            AssignedPropertyIds = map.GetValueOrDefault(m.Id) ?? new List<string>(),
            m.JoinedDate,
            m.LastActive
        });

        return Ok(new { success = true, data = result, timestamp = DateTime.UtcNow });
    }

    [HttpPost("managers")]
    [Authorize(Roles = "SUPER_ADMIN")]
    public async Task<IActionResult> CreateManager([FromBody] CreateManagerRequest request)
    {
        var fullName = !string.IsNullOrWhiteSpace(request.FullName) ? request.FullName : request.Name;
        if (string.IsNullOrWhiteSpace(fullName) || string.IsNullOrWhiteSpace(request.Email))
        {
            return BadRequest(new { success = false, message = "FullName and Email are required.", timestamp = DateTime.UtcNow });
        }

        if (await _db.Managers.AnyAsync(m => m.Email == request.Email))
        {
            return Conflict(new { success = false, message = $"A manager with email '{request.Email}' already exists.", timestamp = DateTime.UtcNow });
        }

        var employeeCode = string.IsNullOrWhiteSpace(request.EmployeeCode)
            ? $"PM-MGR-{Random.Shared.Next(200, 999)}"
            : request.EmployeeCode;

        if (await _db.Managers.AnyAsync(m => m.EmployeeCode == employeeCode))
        {
            return Conflict(new { success = false, message = $"Employee code '{employeeCode}' already exists.", timestamp = DateTime.UtcNow });
        }

        var manager = new Manager
        {
            Id = $"MGR-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
            UserId = request.UserId,
            FullName = fullName,
            Email = request.Email,
            Phone = request.Phone ?? string.Empty,
            EmployeeCode = employeeCode,
            City = request.City ?? string.Empty,
            Status = string.IsNullOrWhiteSpace(request.Status) ? "Active" : request.Status,
            JoinedDate = DateTime.UtcNow.Date,
            LastActive = DateTime.UtcNow
        };

        _db.Managers.Add(manager);

        var propertyIds = request.AssignedPropertyIds?.Where(id => !string.IsNullOrWhiteSpace(id)).Distinct().ToList() ?? new List<string>();
        foreach (var propertyId in propertyIds)
        {
            _db.ManagerProperties.Add(new ManagerProperty
            {
                ManagerId = manager.Id,
                PropertyId = propertyId
            });
        }

        await _db.SaveChangesAsync();

        var dto = new
        {
            manager.Id,
            manager.UserId,
            manager.FullName,
            Name = manager.FullName,
            manager.Email,
            manager.Phone,
            manager.EmployeeCode,
            manager.City,
            manager.Status,
            AssignedPropertyIds = propertyIds,
            manager.JoinedDate,
            manager.LastActive
        };

        return Ok(new { success = true, data = dto, timestamp = DateTime.UtcNow });
    }

    [HttpPut("managers/{id}")]
    [Authorize(Roles = "SUPER_ADMIN")]
    public async Task<IActionResult> UpdateManager(string id, [FromBody] UpdateManagerRequest request)
    {
        var manager = await _db.Managers.FirstOrDefaultAsync(m => m.Id == id);
        if (manager is null)
        {
            return NotFound(new { success = false, message = $"Manager '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        var fullName = request.FullName ?? request.Name;
        if (!string.IsNullOrWhiteSpace(fullName)) manager.FullName = fullName;
        if (!string.IsNullOrWhiteSpace(request.Email)) manager.Email = request.Email;
        if (request.Phone is not null) manager.Phone = request.Phone;
        if (!string.IsNullOrWhiteSpace(request.EmployeeCode)) manager.EmployeeCode = request.EmployeeCode;
        if (request.City is not null) manager.City = request.City;
        if (!string.IsNullOrWhiteSpace(request.Status)) manager.Status = request.Status;

        if (request.AssignedPropertyIds is not null)
        {
            var existing = await _db.ManagerProperties.Where(mp => mp.ManagerId == id).ToListAsync();
            _db.ManagerProperties.RemoveRange(existing);

            foreach (var propertyId in request.AssignedPropertyIds.Where(pid => !string.IsNullOrWhiteSpace(pid)).Distinct())
            {
                _db.ManagerProperties.Add(new ManagerProperty { ManagerId = id, PropertyId = propertyId });
            }
        }

        await _db.SaveChangesAsync();

        var assignedPropertyIds = await _db.ManagerProperties
            .AsNoTracking()
            .Where(mp => mp.ManagerId == id)
            .Select(mp => mp.PropertyId)
            .ToListAsync();

        var dto = new
        {
            manager.Id,
            manager.UserId,
            manager.FullName,
            Name = manager.FullName,
            manager.Email,
            manager.Phone,
            manager.EmployeeCode,
            manager.City,
            manager.Status,
            AssignedPropertyIds = assignedPropertyIds,
            manager.JoinedDate,
            manager.LastActive
        };

        return Ok(new { success = true, data = dto, timestamp = DateTime.UtcNow });
    }

    [HttpPut("managers/{id}/assign")]
    [Authorize(Roles = "SUPER_ADMIN")]
    public async Task<IActionResult> AssignManagerProperties(string id, [FromBody] AssignManagerPropertiesRequest request)
    {
        var manager = await _db.Managers.FirstOrDefaultAsync(m => m.Id == id);
        if (manager is null)
        {
            return NotFound(new { success = false, message = $"Manager '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        var propertyIds = (request.PropertyIds ?? request.AssignedPropertyIds ?? new List<string>())
            .Where(pid => !string.IsNullOrWhiteSpace(pid))
            .Distinct()
            .ToList();

        var existing = await _db.ManagerProperties.Where(mp => mp.ManagerId == id).ToListAsync();
        _db.ManagerProperties.RemoveRange(existing);

        foreach (var propertyId in propertyIds)
        {
            _db.ManagerProperties.Add(new ManagerProperty { ManagerId = id, PropertyId = propertyId });
        }

        await _db.SaveChangesAsync();

        var dto = new
        {
            manager.Id,
            manager.UserId,
            manager.FullName,
            Name = manager.FullName,
            manager.Email,
            manager.Phone,
            manager.EmployeeCode,
            manager.City,
            manager.Status,
            AssignedPropertyIds = propertyIds,
            manager.JoinedDate,
            manager.LastActive
        };

        return Ok(new { success = true, data = dto, timestamp = DateTime.UtcNow });
    }

    [HttpGet("plans")]
    public async Task<IActionResult> GetPlans()
    {
        var plans = await _db.SubscriptionPlans.AsNoTracking().OrderBy(p => p.PriceMonthly).ToListAsync();
        return Ok(new { success = true, data = plans, timestamp = DateTime.UtcNow });
    }

    [HttpPost("plans")]
    [Authorize(Roles = "SUPER_ADMIN")]
    public async Task<IActionResult> CreatePlan([FromBody] CreateSubscriptionPlanRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.Code))
        {
            return BadRequest(new { success = false, message = "Plan Name and Code are required.", timestamp = DateTime.UtcNow });
        }

        if (await _db.SubscriptionPlans.AnyAsync(p => p.Code == request.Code))
        {
            return Conflict(new { success = false, message = $"Plan code '{request.Code}' already exists.", timestamp = DateTime.UtcNow });
        }

        var plan = new SubscriptionPlan
        {
            Id = $"PLAN-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
            Name = request.Name,
            Code = request.Code,
            PriceMonthly = request.PriceMonthly,
            PriceYearly = request.PriceYearly,
            MaxProperties = request.MaxProperties,
            MaxUnits = request.MaxUnits,
            MaxManagers = request.MaxManagers,
            IsPopular = request.IsPopular ?? false,
            Status = string.IsNullOrWhiteSpace(request.Status) ? "Active" : request.Status
        };

        _db.SubscriptionPlans.Add(plan);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = plan, timestamp = DateTime.UtcNow });
    }

    [HttpPut("plans/{id}")]
    [Authorize(Roles = "SUPER_ADMIN")]
    public async Task<IActionResult> UpdatePlan(string id, [FromBody] UpdateSubscriptionPlanRequest request)
    {
        var plan = await _db.SubscriptionPlans.FirstOrDefaultAsync(p => p.Id == id);
        if (plan is null)
        {
            return NotFound(new { success = false, message = $"Subscription plan '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        if (!string.IsNullOrWhiteSpace(request.Name)) plan.Name = request.Name;
        if (!string.IsNullOrWhiteSpace(request.Code)) plan.Code = request.Code;
        if (request.PriceMonthly.HasValue) plan.PriceMonthly = request.PriceMonthly.Value;
        if (request.PriceYearly.HasValue) plan.PriceYearly = request.PriceYearly.Value;
        if (request.MaxProperties.HasValue) plan.MaxProperties = request.MaxProperties.Value;
        if (request.MaxUnits.HasValue) plan.MaxUnits = request.MaxUnits.Value;
        if (request.MaxManagers.HasValue) plan.MaxManagers = request.MaxManagers.Value;
        if (request.IsPopular.HasValue) plan.IsPopular = request.IsPopular.Value;
        if (!string.IsNullOrWhiteSpace(request.Status)) plan.Status = request.Status;

        await _db.SaveChangesAsync();
        return Ok(new { success = true, data = plan, timestamp = DateTime.UtcNow });
    }

    [HttpGet("subscriptions")]
    public async Task<IActionResult> GetSubscriptions()
    {
        var subs = await _db.PropertySubscriptions.AsNoTracking().OrderByDescending(s => s.StartDate).ToListAsync();
        return Ok(new { success = true, data = subs, timestamp = DateTime.UtcNow });
    }

    [HttpPost("subscriptions/{id}/renew")]
    [Authorize(Roles = "SUPER_ADMIN")]
    public async Task<IActionResult> RenewSubscription(string id, [FromBody] RenewSubscriptionRequest? request = null)
    {
        var sub = await _db.PropertySubscriptions.FirstOrDefaultAsync(s => s.Id == id);
        if (sub is null)
        {
            return NotFound(new { success = false, message = $"Subscription '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        var billingCycle = !string.IsNullOrWhiteSpace(request?.BillingCycle) ? request.BillingCycle : sub.BillingCycle;
        var planId = !string.IsNullOrWhiteSpace(request?.PlanId) ? request.PlanId : sub.PlanId;

        var plan = await _db.SubscriptionPlans.AsNoTracking().FirstOrDefaultAsync(p => p.Id == planId);
        if (plan is not null)
        {
            sub.PlanId = plan.Id;
            sub.Amount = string.Equals(billingCycle, "Yearly", StringComparison.OrdinalIgnoreCase)
                ? plan.PriceYearly
                : plan.PriceMonthly;
        }

        sub.BillingCycle = billingCycle;
        var baseDate = sub.EndDate > DateTime.UtcNow.Date ? sub.EndDate : DateTime.UtcNow.Date;
        sub.EndDate = string.Equals(billingCycle, "Yearly", StringComparison.OrdinalIgnoreCase)
            ? baseDate.AddYears(1)
            : baseDate.AddMonths(1);
        sub.Status = "Active";
        if (request?.AutoRenew is not null)
        {
            sub.AutoRenew = request.AutoRenew.Value;
        }

        await _db.SaveChangesAsync();
        return Ok(new { success = true, data = sub, timestamp = DateTime.UtcNow });
    }

    [HttpGet("audit-logs")]
    [Authorize(Roles = "SUPER_ADMIN")]
    public async Task<IActionResult> GetAuditLogs()
    {
        var logs = await _db.AuditLogs.AsNoTracking().OrderByDescending(l => l.CreatedAt).Take(200).ToListAsync();
        return Ok(new { success = true, data = logs, timestamp = DateTime.UtcNow });
    }

    private async Task<Dictionary<string, Dictionary<string, bool>>> BuildRolePermissionsMapAsync()
    {
        var rows = await _db.RolePermissions.AsNoTracking().ToListAsync();
        return rows
            .GroupBy(r => r.RoleName)
            .ToDictionary(
                g => g.Key,
                g => g.ToDictionary(r => r.RoutePath, r => r.IsEnabled));
    }
}

public record UpdateSystemSettingsRequest(
    string? PlatformName,
    string? SupportEmail,
    string? SupportPhone,
    string? DefaultCurrency,
    decimal? TaxRatePercent,
    decimal? LateFeePerDay,
    decimal? ElectricityRatePerUnit,
    int? ElectricityLoadLimit,
    bool? AutoApproveProperties,
    bool? MaintenanceMode,
    bool? EmailNotificationsEnabled,
    bool? SmsNotificationsEnabled,
    bool? FcmPushEnabled);

public record UpdateRolePermissionsRequest(
    string Role,
    Dictionary<string, bool> Permissions);

public record TogglePropertyTypeRequest(bool? Enabled);

public record CreateManagerRequest(
    string? FullName,
    string? Name,
    string Email,
    string? Phone,
    string? EmployeeCode,
    string? City,
    string? Status,
    string? UserId,
    List<string>? AssignedPropertyIds);

public record UpdateManagerRequest(
    string? FullName,
    string? Name,
    string? Email,
    string? Phone,
    string? EmployeeCode,
    string? City,
    string? Status,
    List<string>? AssignedPropertyIds);

public record AssignManagerPropertiesRequest(
    List<string>? PropertyIds,
    List<string>? AssignedPropertyIds);

public record CreateSubscriptionPlanRequest(
    string Name,
    string Code,
    decimal PriceMonthly,
    decimal PriceYearly,
    int MaxProperties,
    int MaxUnits,
    int MaxManagers,
    bool? IsPopular,
    string? Status);

public record UpdateSubscriptionPlanRequest(
    string? Name,
    string? Code,
    decimal? PriceMonthly,
    decimal? PriceYearly,
    int? MaxProperties,
    int? MaxUnits,
    int? MaxManagers,
    bool? IsPopular,
    string? Status);

public record RenewSubscriptionRequest(
    string? BillingCycle,
    string? PlanId,
    bool? AutoRenew);
