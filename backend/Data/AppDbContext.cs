using Microsoft.EntityFrameworkCore;
using PropMaster.Api.Models;

namespace PropMaster.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<SystemSettings> SystemSettings => Set<SystemSettings>();
    public DbSet<User> Users => Set<User>();
    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();
    public DbSet<PropertyType> PropertyTypes => Set<PropertyType>();
    public DbSet<SubscriptionPlan> SubscriptionPlans => Set<SubscriptionPlan>();
    public DbSet<Property> Properties => Set<Property>();
    public DbSet<PropertySubscription> PropertySubscriptions => Set<PropertySubscription>();
    public DbSet<Manager> Managers => Set<Manager>();
    public DbSet<ManagerProperty> ManagerProperties => Set<ManagerProperty>();
    public DbSet<Building> Buildings => Set<Building>();
    public DbSet<Floor> Floors => Set<Floor>();
    public DbSet<RoomUnit> RoomUnits => Set<RoomUnit>();
    public DbSet<Bed> Beds => Set<Bed>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Booking> Bookings => Set<Booking>();
    public DbSet<RentInvoice> RentInvoices => Set<RentInvoice>();
    public DbSet<ElectricityBill> ElectricityBills => Set<ElectricityBill>();
    public DbSet<PaymentTransaction> PaymentTransactions => Set<PaymentTransaction>();
    public DbSet<MaintenanceRequest> MaintenanceRequests => Set<MaintenanceRequest>();
    public DbSet<Complaint> Complaints => Set<Complaint>();
    public DbSet<Visitor> Visitors => Set<Visitor>();
    public DbSet<Announcement> Announcements => Set<Announcement>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<ManagerProperty>()
            .HasKey(mp => new { mp.ManagerId, mp.PropertyId });

        modelBuilder.Entity<User>()
            .HasIndex(u => u.Email)
            .IsUnique();

        modelBuilder.Entity<RolePermission>()
            .HasIndex(rp => new { rp.RoleName, rp.RoutePath })
            .IsUnique();

        modelBuilder.Entity<SubscriptionPlan>()
            .HasIndex(sp => sp.Code)
            .IsUnique();

        modelBuilder.Entity<Manager>()
            .HasIndex(m => m.Email)
            .IsUnique();

        modelBuilder.Entity<Manager>()
            .HasIndex(m => m.EmployeeCode)
            .IsUnique();

        modelBuilder.Entity<Booking>()
            .HasIndex(b => b.BookingNumber)
            .IsUnique();

        modelBuilder.Entity<RentInvoice>()
            .HasIndex(ri => ri.InvoiceNumber)
            .IsUnique();

        modelBuilder.Entity<ElectricityBill>()
            .HasIndex(eb => eb.BillNumber)
            .IsUnique();

        modelBuilder.Entity<PaymentTransaction>()
            .HasIndex(pt => pt.TransactionRef)
            .IsUnique();

        modelBuilder.Entity<PaymentTransaction>()
            .HasIndex(pt => pt.ReceiptNumber)
            .IsUnique();

        modelBuilder.Entity<MaintenanceRequest>()
            .HasIndex(mr => mr.TicketNumber)
            .IsUnique();

        modelBuilder.Entity<Complaint>()
            .HasIndex(c => c.ComplaintNumber)
            .IsUnique();
    }
}
