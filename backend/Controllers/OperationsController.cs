using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PropMaster.Api.Data;
using PropMaster.Api.Models;

namespace PropMaster.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OperationsController : ControllerBase
{
    private readonly AppDbContext _db;

    public OperationsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet("maintenance")]
    public async Task<IActionResult> GetMaintenance([FromQuery] string? propertyId)
    {
        var query = _db.MaintenanceRequests.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(propertyId))
            query = query.Where(m => m.PropertyId == propertyId);

        var items = await query.OrderByDescending(m => m.CreatedAt).ToListAsync();
        return Ok(new { success = true, data = items, timestamp = DateTime.UtcNow });
    }

    [HttpPost("maintenance")]
    public async Task<IActionResult> CreateMaintenance([FromBody] CreateMaintenanceRequest request)
    {
        var item = new MaintenanceRequest
        {
            Id = Guid.NewGuid().ToString("N")[..12],
            TicketNumber = $"MNT-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..4].ToUpperInvariant()}",
            PropertyId = request.PropertyId,
            UnitId = request.UnitId,
            CustomerId = request.CustomerId,
            Title = request.Title,
            Category = request.Category,
            Description = request.Description,
            Priority = string.IsNullOrWhiteSpace(request.Priority) ? "Medium" : request.Priority,
            Status = "Open",
            AssignedTechnician = request.AssignedTechnician,
            EstimatedCost = request.EstimatedCost,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.MaintenanceRequests.Add(item);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = item, timestamp = DateTime.UtcNow });
    }

    [HttpPut("maintenance/{id}")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> UpdateMaintenance(string id, [FromBody] UpdateMaintenanceRequest request)
    {
        var item = await _db.MaintenanceRequests.FirstOrDefaultAsync(m => m.Id == id);
        if (item is null)
        {
            return NotFound(new { success = false, message = $"Maintenance request '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        if (!string.IsNullOrWhiteSpace(request.Status)) item.Status = request.Status;
        if (!string.IsNullOrWhiteSpace(request.Priority)) item.Priority = request.Priority;
        if (request.AssignedTechnician is not null) item.AssignedTechnician = request.AssignedTechnician;
        if (request.EstimatedCost.HasValue) item.EstimatedCost = request.EstimatedCost.Value;
        if (request.ResolutionNotes is not null) item.ResolutionNotes = request.ResolutionNotes;
        if (!string.IsNullOrWhiteSpace(request.Title)) item.Title = request.Title;
        if (!string.IsNullOrWhiteSpace(request.Category)) item.Category = request.Category;
        if (!string.IsNullOrWhiteSpace(request.Description)) item.Description = request.Description;
        item.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(new { success = true, data = item, timestamp = DateTime.UtcNow });
    }

    [HttpGet("complaints")]
    public async Task<IActionResult> GetComplaints([FromQuery] string? propertyId)
    {
        var query = _db.Complaints.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(propertyId))
            query = query.Where(c => c.PropertyId == propertyId);

        var items = await query.OrderByDescending(c => c.CreatedAt).ToListAsync();
        return Ok(new { success = true, data = items, timestamp = DateTime.UtcNow });
    }

    [HttpPost("complaints")]
    public async Task<IActionResult> CreateComplaint([FromBody] CreateComplaintRequest request)
    {
        var item = new Complaint
        {
            Id = Guid.NewGuid().ToString("N")[..12],
            ComplaintNumber = $"CMP-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..4].ToUpperInvariant()}",
            PropertyId = request.PropertyId,
            UnitId = request.UnitId,
            CustomerId = request.CustomerId,
            Subject = request.Subject,
            Category = request.Category,
            Description = request.Description,
            Priority = string.IsNullOrWhiteSpace(request.Priority) ? "Medium" : request.Priority,
            Status = "Open",
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.Complaints.Add(item);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = item, timestamp = DateTime.UtcNow });
    }

    [HttpPut("complaints/{id}")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> UpdateComplaint(string id, [FromBody] UpdateComplaintRequest request)
    {
        var complaint = await _db.Complaints.FirstOrDefaultAsync(c => c.Id == id);
        if (complaint is null)
        {
            return NotFound(new { success = false, message = $"Complaint '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        if (!string.IsNullOrWhiteSpace(request.Status)) complaint.Status = request.Status;
        if (!string.IsNullOrWhiteSpace(request.Priority)) complaint.Priority = request.Priority;
        if (!string.IsNullOrWhiteSpace(request.Subject)) complaint.Subject = request.Subject;
        if (!string.IsNullOrWhiteSpace(request.Category)) complaint.Category = request.Category;
        if (!string.IsNullOrWhiteSpace(request.Description)) complaint.Description = request.Description;
        complaint.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(new { success = true, data = complaint, timestamp = DateTime.UtcNow });
    }

    [HttpGet("visitors")]
    public async Task<IActionResult> GetVisitors([FromQuery] string? propertyId)
    {
        var query = _db.Visitors.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(propertyId))
            query = query.Where(v => v.PropertyId == propertyId);

        var items = await query.OrderByDescending(v => v.ExpectedDate).ToListAsync();
        return Ok(new { success = true, data = items, timestamp = DateTime.UtcNow });
    }

    [HttpPost("visitors")]
    public async Task<IActionResult> CreateVisitor([FromBody] CreateVisitorRequest request)
    {
        var item = new Visitor
        {
            Id = Guid.NewGuid().ToString("N")[..12],
            PropertyId = request.PropertyId,
            CustomerId = request.CustomerId,
            UnitId = request.UnitId,
            VisitorName = request.VisitorName,
            Phone = request.Phone,
            Purpose = request.Purpose,
            VehicleNumber = request.VehicleNumber,
            ExpectedDate = request.ExpectedDate.Date,
            Status = string.IsNullOrWhiteSpace(request.Status) ? "Expected" : request.Status,
            PassCode = string.IsNullOrWhiteSpace(request.PassCode)
                ? $"VP-{Random.Shared.Next(1000, 9999)}"
                : request.PassCode
        };

        _db.Visitors.Add(item);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = item, timestamp = DateTime.UtcNow });
    }

    [HttpPatch("visitors/{id}/status")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> UpdateVisitorStatus(string id, [FromBody] UpdateVisitorStatusRequest request)
    {
        var visitor = await _db.Visitors.FirstOrDefaultAsync(v => v.Id == id);
        if (visitor is null)
        {
            return NotFound(new { success = false, message = $"Visitor '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        visitor.Status = request.Status;
        if (string.Equals(request.Status, "Checked In", StringComparison.OrdinalIgnoreCase) && visitor.CheckInTime is null)
        {
            visitor.CheckInTime = DateTime.UtcNow;
        }
        else if (string.Equals(request.Status, "Checked Out", StringComparison.OrdinalIgnoreCase) && visitor.CheckOutTime is null)
        {
            visitor.CheckOutTime = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();
        return Ok(new { success = true, data = visitor, timestamp = DateTime.UtcNow });
    }

    [HttpGet("announcements")]
    public async Task<IActionResult> GetAnnouncements([FromQuery] string? propertyId)
    {
        var query = _db.Announcements.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(propertyId))
            query = query.Where(a => a.PropertyId == propertyId || a.PropertyId == "ALL");

        var items = await query
            .OrderByDescending(a => a.Pinned)
            .ThenByDescending(a => a.PublishedAt)
            .ToListAsync();

        return Ok(new { success = true, data = items, timestamp = DateTime.UtcNow });
    }

    [HttpPost("announcements")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> CreateAnnouncement([FromBody] CreateAnnouncementRequest request)
    {
        var item = new Announcement
        {
            Id = Guid.NewGuid().ToString("N")[..12],
            PropertyId = string.IsNullOrWhiteSpace(request.PropertyId) ? "ALL" : request.PropertyId,
            Title = request.Title,
            Content = request.Content,
            Category = string.IsNullOrWhiteSpace(request.Category) ? "General" : request.Category,
            AuthorName = string.IsNullOrWhiteSpace(request.AuthorName) ? "Manager" : request.AuthorName,
            AuthorRole = string.IsNullOrWhiteSpace(request.AuthorRole) ? "MANAGER" : request.AuthorRole,
            Status = string.IsNullOrWhiteSpace(request.Status) ? "Published" : request.Status,
            Pinned = request.Pinned ?? false,
            PublishedAt = DateTime.UtcNow
        };

        _db.Announcements.Add(item);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = item, timestamp = DateTime.UtcNow });
    }

    [HttpPut("announcements/{id}")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> UpdateAnnouncement(string id, [FromBody] UpdateAnnouncementRequest request)
    {
        var item = await _db.Announcements.FirstOrDefaultAsync(a => a.Id == id);
        if (item is null)
        {
            return NotFound(new { success = false, message = $"Announcement '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        if (!string.IsNullOrWhiteSpace(request.PropertyId)) item.PropertyId = request.PropertyId;
        if (!string.IsNullOrWhiteSpace(request.Title)) item.Title = request.Title;
        if (!string.IsNullOrWhiteSpace(request.Content)) item.Content = request.Content;
        if (!string.IsNullOrWhiteSpace(request.Category)) item.Category = request.Category;
        if (!string.IsNullOrWhiteSpace(request.Status)) item.Status = request.Status;
        if (request.Pinned.HasValue) item.Pinned = request.Pinned.Value;

        await _db.SaveChangesAsync();
        return Ok(new { success = true, data = item, timestamp = DateTime.UtcNow });
    }

    [HttpDelete("announcements/{id}")]
    [Authorize(Roles = "SUPER_ADMIN,MANAGER")]
    public async Task<IActionResult> DeleteAnnouncement(string id)
    {
        var item = await _db.Announcements.FirstOrDefaultAsync(a => a.Id == id);
        if (item is null)
        {
            return NotFound(new { success = false, message = $"Announcement '{id}' not found.", timestamp = DateTime.UtcNow });
        }

        _db.Announcements.Remove(item);
        await _db.SaveChangesAsync();

        return Ok(new { success = true, data = new { deleted = true }, timestamp = DateTime.UtcNow });
    }
}

public record CreateMaintenanceRequest(
    string PropertyId,
    string UnitId,
    string CustomerId,
    string Title,
    string Category,
    string Description,
    string? Priority,
    string? AssignedTechnician,
    decimal? EstimatedCost);

public record UpdateMaintenanceRequest(
    string? Status,
    string? Priority,
    string? AssignedTechnician,
    decimal? EstimatedCost,
    string? ResolutionNotes,
    string? Title,
    string? Category,
    string? Description);

public record CreateComplaintRequest(
    string PropertyId,
    string? UnitId,
    string CustomerId,
    string Subject,
    string Category,
    string Description,
    string? Priority);

public record UpdateComplaintRequest(
    string? Status,
    string? Priority,
    string? Subject,
    string? Category,
    string? Description);

public record CreateVisitorRequest(
    string PropertyId,
    string? CustomerId,
    string? UnitId,
    string VisitorName,
    string Phone,
    string Purpose,
    string? VehicleNumber,
    DateTime ExpectedDate,
    string? Status,
    string? PassCode);

public record UpdateVisitorStatusRequest(string Status);

public record CreateAnnouncementRequest(
    string? PropertyId,
    string Title,
    string Content,
    string? Category,
    string? AuthorName,
    string? AuthorRole,
    string? Status,
    bool? Pinned);

public record UpdateAnnouncementRequest(
    string? PropertyId,
    string? Title,
    string? Content,
    string? Category,
    string? Status,
    bool? Pinned);
