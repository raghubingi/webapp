using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PropMaster.Api.Data;
using PropMaster.Api.Models;
using PropMaster.Api.Services;

namespace PropMaster.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly JwtTokenService _jwtTokenService;

    public AuthController(AppDbContext db, JwtTokenService jwtTokenService)
    {
        _db = db;
        _jwtTokenService = jwtTokenService;
    }

    public record LoginRequest(string Email, string Password);
    public record RegisterRequest(string Name, string Email, string Phone, string Password);
    public record ForgotPasswordRequest(string Email);

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
        {
            return Unauthorized(new
            {
                success = false,
                data = (object?)null,
                message = "Email and password are required.",
                timestamp = DateTime.UtcNow.ToString("O")
            });
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);

        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            return Unauthorized(new
            {
                success = false,
                data = (object?)null,
                message = "Invalid email or password.",
                timestamp = DateTime.UtcNow.ToString("O")
            });
        }

        if (!string.Equals(user.Status, "Active", StringComparison.OrdinalIgnoreCase))
        {
            return Unauthorized(new
            {
                success = false,
                data = (object?)null,
                message = "User account is not active.",
                timestamp = DateTime.UtcNow.ToString("O")
            });
        }

        var accessToken = _jwtTokenService.GenerateAccessToken(user);
        var refreshToken = _jwtTokenService.GenerateRefreshToken();
        var userDto = await BuildUserDtoAsync(user);

        return Ok(new
        {
            success = true,
            data = new
            {
                user = userDto,
                accessToken,
                refreshToken
            },
            message = "Login successful.",
            timestamp = DateTime.UtcNow.ToString("O")
        });
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name) ||
            string.IsNullOrWhiteSpace(request.Email) ||
            string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest(new
            {
                success = false,
                data = (object?)null,
                message = "Name, email, and password are required.",
                timestamp = DateTime.UtcNow.ToString("O")
            });
        }

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var exists = await _db.Users.AnyAsync(u => u.Email.ToLower() == normalizedEmail);
        if (exists)
        {
            return Conflict(new
            {
                success = false,
                data = (object?)null,
                message = "An account with this email already exists.",
                timestamp = DateTime.UtcNow.ToString("O")
            });
        }

        var trimmedName = request.Name.Trim();
        var user = new User
        {
            Id = Guid.NewGuid().ToString("N")[..12],
            FullName = trimmedName,
            Email = normalizedEmail,
            Phone = request.Phone?.Trim() ?? string.Empty,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Role = "CUSTOMER",
            AvatarInitials = ComputeInitials(trimmedName),
            Status = "Active",
            JoinedDate = DateTime.UtcNow.Date,
            CreatedAt = DateTime.UtcNow
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        var accessToken = _jwtTokenService.GenerateAccessToken(user);
        var refreshToken = _jwtTokenService.GenerateRefreshToken();
        var userDto = await BuildUserDtoAsync(user);

        return Ok(new
        {
            success = true,
            data = new
            {
                user = userDto,
                accessToken,
                refreshToken
            },
            message = "Registration successful.",
            timestamp = DateTime.UtcNow.ToString("O")
        });
    }

    [HttpPost("forgot-password")]
    public IActionResult ForgotPassword([FromBody] ForgotPasswordRequest request)
    {
        return Ok(new
        {
            success = true,
            data = new { resetRequested = true },
            message = "If an account exists for that email, a password reset link has been sent.",
            timestamp = DateTime.UtcNow.ToString("O")
        });
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(userId))
        {
            return Unauthorized(new
            {
                success = false,
                data = (object?)null,
                message = "Invalid token claims.",
                timestamp = DateTime.UtcNow.ToString("O")
            });
        }

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);
        if (user is null)
        {
            return Unauthorized(new
            {
                success = false,
                data = (object?)null,
                message = "User not found.",
                timestamp = DateTime.UtcNow.ToString("O")
            });
        }

        var userDto = await BuildUserDtoAsync(user);

        return Ok(new
        {
            success = true,
            data = userDto,
            timestamp = DateTime.UtcNow.ToString("O")
        });
    }

    [Authorize]
    [HttpGet("permissions")]
    public async Task<IActionResult> GetPermissions()
    {
        var rows = await _db.RolePermissions.AsNoTracking().ToListAsync();
        var map = rows
            .GroupBy(r => r.RoleName)
            .ToDictionary(
                g => g.Key,
                g => g.ToDictionary(r => r.RoutePath, r => r.IsEnabled));

        return Ok(new
        {
            success = true,
            data = map,
            timestamp = DateTime.UtcNow.ToString("O")
        });
    }

    private async Task<object> BuildUserDtoAsync(User user)
    {
        string? managerId = null;
        string? customerId = null;
        List<string>? assignedPropertyIds = null;

        if (string.Equals(user.Role, "MANAGER", StringComparison.OrdinalIgnoreCase))
        {
            var manager = await _db.Managers.FirstOrDefaultAsync(m =>
                m.UserId == user.Id || m.Email.ToLower() == user.Email.ToLower());
            if (manager is not null)
            {
                managerId = manager.Id;
                assignedPropertyIds = await _db.ManagerProperties
                    .Where(mp => mp.ManagerId == manager.Id)
                    .Select(mp => mp.PropertyId)
                    .ToListAsync();
            }
        }
        else if (string.Equals(user.Role, "CUSTOMER", StringComparison.OrdinalIgnoreCase))
        {
            var customer = await _db.Customers.FirstOrDefaultAsync(c =>
                c.UserId == user.Id || c.Email.ToLower() == user.Email.ToLower());
            if (customer is not null)
            {
                customerId = customer.Id;
            }
        }

        return new
        {
            id = user.Id,
            name = user.FullName,
            email = user.Email,
            phone = user.Phone,
            role = user.Role,
            avatarInitials = user.AvatarInitials,
            status = user.Status,
            designation = user.Designation,
            address = user.Address,
            joinedDate = user.JoinedDate.ToString("yyyy-MM-dd"),
            assignedPropertyIds,
            customerId,
            managerId
        };
    }

    private static string ComputeInitials(string fullName)
    {
        var parts = fullName.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length == 0) return "U";
        if (parts.Length == 1) return parts[0][..Math.Min(2, parts[0].Length)].ToUpperInvariant();
        return $"{char.ToUpperInvariant(parts[0][0])}{char.ToUpperInvariant(parts[^1][0])}";
    }
}
