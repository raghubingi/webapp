using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace PropMaster.Api.Models;

[Table("SystemSettings")]
public class SystemSettings
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.None)]
    public int Id { get; set; } = 1;

    [Required, MaxLength(120)]
    public string PlatformName { get; set; } = "PropMaster SaaS";

    [Required, MaxLength(150)]
    public string SupportEmail { get; set; } = "support@propmaster.demo";

    [Required, MaxLength(40)]
    public string SupportPhone { get; set; } = "+91 80 4568 9000";

    [Required, MaxLength(10)]
    public string DefaultCurrency { get; set; } = "INR";

    [Column(TypeName = "decimal(5,2)")]
    public decimal TaxRatePercent { get; set; } = 18.00m;

    [Column(TypeName = "decimal(10,2)")]
    public decimal LateFeePerDay { get; set; } = 150.00m;

    [Column(TypeName = "decimal(10,2)")]
    public decimal ElectricityRatePerUnit { get; set; } = 8.00m;

    public int ElectricityLoadLimit { get; set; } = 300;
    public bool AutoApproveProperties { get; set; } = false;
    public bool MaintenanceMode { get; set; } = false;
    public bool EmailNotificationsEnabled { get; set; } = true;
    public bool SmsNotificationsEnabled { get; set; } = true;
    public bool FcmPushEnabled { get; set; } = true;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

[Table("Users")]
public class User
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [Required, MaxLength(180)]
    public string Email { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string Phone { get; set; } = string.Empty;

    [Required, MaxLength(255)]
    public string PasswordHash { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Role { get; set; } = "CUSTOMER"; // SUPER_ADMIN | MANAGER | CUSTOMER

    [Required, MaxLength(10)]
    public string AvatarInitials { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Status { get; set; } = "Active";

    [MaxLength(100)]
    public string? Designation { get; set; }

    [MaxLength(300)]
    public string? Address { get; set; }

    [Column(TypeName = "date")]
    public DateTime JoinedDate { get; set; } = DateTime.UtcNow.Date;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

[Table("RolePermissions")]
public class RolePermission
{
    [Key]
    public int Id { get; set; }

    [Required, MaxLength(20)]
    public string RoleName { get; set; } = string.Empty; // MANAGER | CUSTOMER

    [Required, MaxLength(120)]
    public string RoutePath { get; set; } = string.Empty;

    public bool IsEnabled { get; set; } = true;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

[Table("PropertyTypes")]
public class PropertyType
{
    [Key, MaxLength(40)]
    public string Code { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(400)]
    public string? Description { get; set; }

    public bool Enabled { get; set; } = true;
    public bool SupportsBeds { get; set; } = false;
    public bool SupportsMaintenanceCharges { get; set; } = false;
}

[Table("SubscriptionPlans")]
public class SubscriptionPlan
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string Code { get; set; } = string.Empty;

    [Column(TypeName = "decimal(12,2)")]
    public decimal PriceMonthly { get; set; }

    [Column(TypeName = "decimal(12,2)")]
    public decimal PriceYearly { get; set; }

    public int MaxProperties { get; set; }
    public int MaxUnits { get; set; }
    public int MaxManagers { get; set; }
    public bool IsPopular { get; set; } = false;

    [Required, MaxLength(20)]
    public string Status { get; set; } = "Active";
}

[Table("Properties")]
public class Property
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(160)]
    public string Name { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string PropertyType { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string OwnerName { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string ContactNumber { get; set; } = string.Empty;

    [Required, MaxLength(180)]
    public string Email { get; set; } = string.Empty;

    [Required, MaxLength(300)]
    public string Address { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string City { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string State { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string PinCode { get; set; } = string.Empty;

    public int TotalBuildings { get; set; } = 1;
    public int TotalFloors { get; set; } = 1;
    public int TotalUnits { get; set; } = 0;

    [Required, MaxLength(30)]
    public string Status { get; set; } = "Active";

    [Column(TypeName = "decimal(14,2)")]
    public decimal MonthlyRevenueTarget { get; set; } = 0;

    [Column(TypeName = "date")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow.Date;
}

[Table("PropertySubscriptions")]
public class PropertySubscription
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(40)]
    public string PropertyId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string PlanId { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string BillingCycle { get; set; } = "Monthly"; // Monthly | Yearly

    [Column(TypeName = "decimal(12,2)")]
    public decimal Amount { get; set; }

    [Column(TypeName = "date")]
    public DateTime StartDate { get; set; }

    [Column(TypeName = "date")]
    public DateTime EndDate { get; set; }

    public bool AutoRenew { get; set; } = true;

    [Required, MaxLength(30)]
    public string Status { get; set; } = "Active";
}

[Table("Managers")]
public class Manager
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [MaxLength(40)]
    public string? UserId { get; set; }

    [Required, MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [Required, MaxLength(180)]
    public string Email { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string Phone { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string EmployeeCode { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string City { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Status { get; set; } = "Active";

    [Column(TypeName = "date")]
    public DateTime JoinedDate { get; set; } = DateTime.UtcNow.Date;

    public DateTime? LastActive { get; set; }
}

[Table("ManagerProperties")]
public class ManagerProperty
{
    [Required, MaxLength(40)]
    public string ManagerId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string PropertyId { get; set; } = string.Empty;
}

[Table("Buildings")]
public class Building
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(40)]
    public string PropertyId { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string Code { get; set; } = string.Empty;

    public int TotalFloors { get; set; } = 1;
    public int TotalUnits { get; set; } = 0;

    [Required, MaxLength(20)]
    public string Status { get; set; } = "Active";

    [Column(TypeName = "date")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow.Date;
}

[Table("Floors")]
public class Floor
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(40)]
    public string PropertyId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string BuildingId { get; set; } = string.Empty;

    public int FloorNumber { get; set; }

    [Required, MaxLength(80)]
    public string Name { get; set; } = string.Empty;

    public int TotalUnits { get; set; } = 0;

    [Required, MaxLength(20)]
    public string Status { get; set; } = "Active";
}

[Table("RoomUnits")]
public class RoomUnit
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(40)]
    public string PropertyId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string BuildingId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string FloorId { get; set; } = string.Empty;

    [Required, MaxLength(60)]
    public string UnitNumber { get; set; } = string.Empty;

    [MaxLength(60)]
    public string? MeterNumber { get; set; }

    public int? LoadLimit { get; set; }

    [Required, MaxLength(80)]
    public string Category { get; set; } = string.Empty;

    public int AreaSqFt { get; set; } = 200;

    [Column(TypeName = "decimal(12,2)")]
    public decimal MonthlyRent { get; set; }

    [Column(TypeName = "decimal(12,2)")]
    public decimal DepositAmount { get; set; } = 0;

    [Column(TypeName = "decimal(12,2)")]
    public decimal? MaintenanceCharge { get; set; } = 0;

    [Required, MaxLength(30)]
    public string Status { get; set; } = "Available";

    [Column(TypeName = "date")]
    public DateTime? LeaseStartDate { get; set; }

    [Column(TypeName = "date")]
    public DateTime? LeaseEndDate { get; set; }
}

[Table("Beds")]
public class Bed
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(40)]
    public string UnitId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string BedNumber { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Status { get; set; } = "Available";

    [Column(TypeName = "decimal(12,2)")]
    public decimal MonthlyRent { get; set; }
}

[Table("Customers")]
public class Customer
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [MaxLength(40)]
    public string? UserId { get; set; }

    [Required, MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string Phone { get; set; } = string.Empty;

    [Required, MaxLength(180)]
    public string Email { get; set; } = string.Empty;

    [Required, MaxLength(300)]
    public string Address { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string IdDocumentType { get; set; } = string.Empty;

    [Required, MaxLength(80)]
    public string IdDocumentNumber { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string PropertyId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string BuildingId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string FloorId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string UnitId { get; set; } = string.Empty;

    [MaxLength(40)]
    public string? BedId { get; set; }

    [Column(TypeName = "date")]
    public DateTime MoveInDate { get; set; }

    [Column(TypeName = "date")]
    public DateTime? MoveOutDate { get; set; }

    [Column(TypeName = "date")]
    public DateTime AgreementStartDate { get; set; }

    [Column(TypeName = "date")]
    public DateTime AgreementEndDate { get; set; }

    [Column(TypeName = "decimal(12,2)")]
    public decimal Deposit { get; set; } = 0;

    [Column(TypeName = "decimal(12,2)")]
    public decimal MonthlyRent { get; set; }

    [Column(TypeName = "decimal(12,2)")]
    public decimal OutstandingBalance { get; set; } = 0;

    [Column(TypeName = "date")]
    public DateTime NextDueDate { get; set; }

    [Required, MaxLength(30)]
    public string Status { get; set; } = "Active";

    [Required, MaxLength(40)]
    public string ResidentType { get; set; } = "Tenant";
}

[Table("Bookings")]
public class Booking
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(50)]
    public string BookingNumber { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string CustomerName { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string CustomerPhone { get; set; } = string.Empty;

    [Required, MaxLength(180)]
    public string CustomerEmail { get; set; } = string.Empty;

    [MaxLength(40)]
    public string? CustomerId { get; set; }

    [Required, MaxLength(40)]
    public string PropertyId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string BuildingId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string UnitId { get; set; } = string.Empty;

    [MaxLength(40)]
    public string? BedId { get; set; }

    [Column(TypeName = "date")]
    public DateTime CheckInDate { get; set; }

    [Column(TypeName = "decimal(12,2)")]
    public decimal MonthlyRent { get; set; }

    [Column(TypeName = "decimal(12,2)")]
    public decimal TokenAmount { get; set; } = 0;

    [Required, MaxLength(30)]
    public string Status { get; set; } = "Pending";

    [MaxLength(400)]
    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

[Table("RentInvoices")]
public class RentInvoice
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(50)]
    public string InvoiceNumber { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string CustomerId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string PropertyId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string UnitId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string BillingMonth { get; set; } = string.Empty;

    [Column(TypeName = "decimal(12,2)")]
    public decimal RentAmount { get; set; }

    [Column(TypeName = "decimal(12,2)")]
    public decimal MaintenanceAmount { get; set; } = 0;

    [Column(TypeName = "decimal(12,2)")]
    public decimal LateFee { get; set; } = 0;

    [Column(TypeName = "decimal(12,2)")]
    public decimal TotalAmount { get; set; }

    [Column(TypeName = "decimal(12,2)")]
    public decimal PaidAmount { get; set; } = 0;

    [Column(TypeName = "date")]
    public DateTime DueDate { get; set; }

    [Required, MaxLength(20)]
    public string Status { get; set; } = "Pending";

    [Column(TypeName = "date")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow.Date;
}

[Table("ElectricityBills")]
public class ElectricityBill
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(50)]
    public string BillNumber { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string PropertyId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string UnitId { get; set; } = string.Empty;

    [MaxLength(60)]
    public string? MeterNumber { get; set; }

    [Required, MaxLength(40)]
    public string BillingMonth { get; set; } = string.Empty;

    public int PreviousReading { get; set; }
    public int CurrentReading { get; set; }
    public int UnitsConsumed { get; set; }

    [Column(TypeName = "decimal(10,2)")]
    public decimal RatePerUnit { get; set; }

    [Column(TypeName = "decimal(10,2)")]
    public decimal FixedCharge { get; set; } = 150;

    public int? LoadLimit { get; set; }

    [Column(TypeName = "decimal(12,2)")]
    public decimal TotalAmount { get; set; }

    [Required, MaxLength(20)]
    public string Status { get; set; } = "Pending";

    [Column(TypeName = "date")]
    public DateTime DueDate { get; set; }

    [Column(TypeName = "date")]
    public DateTime RecordedAt { get; set; } = DateTime.UtcNow.Date;

    public DateTime? PaidAt { get; set; }

    [MaxLength(300)]
    public string? Notes { get; set; }
}

[Table("PaymentTransactions")]
public class PaymentTransaction
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(80)]
    public string TransactionRef { get; set; } = string.Empty;

    [Required, MaxLength(60)]
    public string ReceiptNumber { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string TxnType { get; set; } = "Rent"; // Rent | Deposit | Subscription | Maintenance | Electricity

    [Required, MaxLength(40)]
    public string PropertyId { get; set; } = string.Empty;

    [MaxLength(40)]
    public string? CustomerId { get; set; }

    [MaxLength(40)]
    public string? InvoiceId { get; set; }

    [MaxLength(40)]
    public string? ElectricityBillId { get; set; }

    [Required, MaxLength(150)]
    public string PayerName { get; set; } = string.Empty;

    [Column(TypeName = "decimal(12,2)")]
    public decimal Amount { get; set; }

    [Required, MaxLength(60)]
    public string Method { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Status { get; set; } = "Paid";

    public DateTime PaidAt { get; set; } = DateTime.UtcNow;

    [MaxLength(300)]
    public string? Notes { get; set; }
}

[Table("MaintenanceRequests")]
public class MaintenanceRequest
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(50)]
    public string TicketNumber { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string PropertyId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string UnitId { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string CustomerId { get; set; } = string.Empty;

    [Required, MaxLength(180)]
    public string Title { get; set; } = string.Empty;

    [Required, MaxLength(60)]
    public string Category { get; set; } = string.Empty;

    [Required]
    public string Description { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Priority { get; set; } = "Medium";

    [Required, MaxLength(30)]
    public string Status { get; set; } = "Open";

    [MaxLength(120)]
    public string? AssignedTechnician { get; set; }

    [Column(TypeName = "decimal(12,2)")]
    public decimal? EstimatedCost { get; set; }

    [MaxLength(500)]
    public string? ResolutionNotes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

[Table("Complaints")]
public class Complaint
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(50)]
    public string ComplaintNumber { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string PropertyId { get; set; } = string.Empty;

    [MaxLength(40)]
    public string? UnitId { get; set; }

    [Required, MaxLength(40)]
    public string CustomerId { get; set; } = string.Empty;

    [Required, MaxLength(180)]
    public string Subject { get; set; } = string.Empty;

    [Required, MaxLength(60)]
    public string Category { get; set; } = string.Empty;

    [Required]
    public string Description { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Priority { get; set; } = "Medium";

    [Required, MaxLength(30)]
    public string Status { get; set; } = "Open";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

[Table("Visitors")]
public class Visitor
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(40)]
    public string PropertyId { get; set; } = string.Empty;

    [MaxLength(40)]
    public string? CustomerId { get; set; }

    [MaxLength(40)]
    public string? UnitId { get; set; }

    [Required, MaxLength(150)]
    public string VisitorName { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string Phone { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string Purpose { get; set; } = string.Empty;

    [MaxLength(40)]
    public string? VehicleNumber { get; set; }

    [Column(TypeName = "date")]
    public DateTime ExpectedDate { get; set; }

    public DateTime? CheckInTime { get; set; }
    public DateTime? CheckOutTime { get; set; }

    [Required, MaxLength(30)]
    public string Status { get; set; } = "Expected";

    [Required, MaxLength(20)]
    public string PassCode { get; set; } = string.Empty;
}

[Table("Announcements")]
public class Announcement
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(40)]
    public string PropertyId { get; set; } = "ALL";

    [Required, MaxLength(180)]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string Content { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string Category { get; set; } = "General";

    [Required, MaxLength(120)]
    public string AuthorName { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string AuthorRole { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Status { get; set; } = "Published";

    public bool Pinned { get; set; } = false;
    public DateTime PublishedAt { get; set; } = DateTime.UtcNow;
}

[Table("AuditLogs")]
public class AuditLog
{
    [Key, MaxLength(40)]
    public string Id { get; set; } = Guid.NewGuid().ToString("N")[..12];

    [Required, MaxLength(120)]
    public string ActorName { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string ActorRole { get; set; } = string.Empty;

    [Required, MaxLength(180)]
    public string Action { get; set; } = string.Empty;

    [Required, MaxLength(80)]
    public string Module { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string Target { get; set; } = string.Empty;

    [Required, MaxLength(50)]
    public string IpAddress { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
