using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using PropMaster.Api.Models;

namespace PropMaster.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        await db.Database.EnsureCreatedAsync();

        // 1. Seed SystemSettings if missing
        if (!await db.SystemSettings.AnyAsync(s => s.Id == 1))
        {
            db.SystemSettings.Add(new SystemSettings
            {
                Id = 1,
                PlatformName = "PropMaster SaaS",
                SupportEmail = "support@propmaster.demo",
                SupportPhone = "+91 80 4568 9000",
                DefaultCurrency = "INR",
                TaxRatePercent = 18.00m,
                LateFeePerDay = 150.00m,
                ElectricityRatePerUnit = 8.00m,
                ElectricityLoadLimit = 300,
                AutoApproveProperties = false,
                MaintenanceMode = false,
                EmailNotificationsEnabled = true,
                SmsNotificationsEnabled = true,
                FcmPushEnabled = true,
                UpdatedAt = DateTime.UtcNow
            });
            await db.SaveChangesAsync();
        }

        // 2. Seed PropertyTypes if missing
        if (!await db.PropertyTypes.AnyAsync())
        {
            db.PropertyTypes.AddRange(
                new PropertyType { Code = "PG", Name = "Paying Guest (PG)", SupportsBeds = true, SupportsMaintenanceCharges = false, Enabled = true },
                new PropertyType { Code = "HOSTEL", Name = "Student / Working Hostel", SupportsBeds = true, SupportsMaintenanceCharges = false, Enabled = true },
                new PropertyType { Code = "APARTMENT", Name = "Apartment / Residential Flat", SupportsBeds = false, SupportsMaintenanceCharges = true, Enabled = true },
                new PropertyType { Code = "GATED_COMMUNITY", Name = "Gated Community / Villa", SupportsBeds = false, SupportsMaintenanceCharges = true, Enabled = true },
                new PropertyType { Code = "COLIVING", Name = "Co-Living Space", SupportsBeds = true, SupportsMaintenanceCharges = false, Enabled = true },
                new PropertyType { Code = "COMMERCIAL", Name = "Commercial / Retail", SupportsBeds = false, SupportsMaintenanceCharges = true, Enabled = true },
                new PropertyType { Code = "OFFICE", Name = "Office / Coworking", SupportsBeds = false, SupportsMaintenanceCharges = true, Enabled = true }
            );
            await db.SaveChangesAsync();
        }

        // 3. Seed 3 Demo Accounts
        var demoPasswordHash = BCrypt.Net.BCrypt.HashPassword("Demo@123");

        var demoUsers = new[]
        {
            new User
            {
                Id = "usr-admin-001",
                FullName = "Arjun Mehta",
                Email = "admin@propmaster.demo",
                Phone = "+91 98450 11001",
                PasswordHash = demoPasswordHash,
                Role = "SUPER_ADMIN",
                AvatarInitials = "AM",
                Status = "Active",
                Designation = "Platform Super Admin",
                Address = "Indiranagar, Bengaluru",
                JoinedDate = DateTime.UtcNow.Date,
                CreatedAt = DateTime.UtcNow
            },
            new User
            {
                Id = "usr-mgr-001",
                FullName = "Rohan Kulkarni",
                Email = "manager@propmaster.demo",
                Phone = "+91 98450 22002",
                PasswordHash = demoPasswordHash,
                Role = "MANAGER",
                AvatarInitials = "RK",
                Status = "Active",
                Designation = "Operations Manager",
                Address = "Koramangala, Bengaluru",
                JoinedDate = DateTime.UtcNow.Date,
                CreatedAt = DateTime.UtcNow
            },
            new User
            {
                Id = "usr-cust-001",
                FullName = "Priya Nair",
                Email = "customer@propmaster.demo",
                Phone = "+91 98450 33003",
                PasswordHash = demoPasswordHash,
                Role = "CUSTOMER",
                AvatarInitials = "PN",
                Status = "Active",
                Designation = "Resident",
                Address = "HSR Layout, Bengaluru",
                JoinedDate = DateTime.UtcNow.Date,
                CreatedAt = DateTime.UtcNow
            }
        };

        foreach (var demoUser in demoUsers)
        {
            var exists = await db.Users.AnyAsync(u => u.Email == demoUser.Email);
            if (!exists)
            {
                db.Users.Add(demoUser);
            }
        }
        await db.SaveChangesAsync();

        // 4. Seed Default RolePermissions for MANAGER and CUSTOMER
        var managerRoutes = new[]
        {
            "/manager/dashboard",
            "/manager/properties",
            "/manager/buildings",
            "/manager/floors",
            "/manager/rooms",
            "/manager/beds",
            "/manager/customers",
            "/manager/onboarding",
            "/manager/bookings",
            "/manager/rent",
            "/manager/electricity",
            "/manager/payments",
            "/manager/maintenance",
            "/manager/complaints",
            "/manager/visitors",
            "/manager/announcements",
            "/manager/notifications",
            "/manager/reports",
            "/manager/profile"
        };

        var customerRoutes = new[]
        {
            "/customer/dashboard",
            "/customer/property",
            "/customer/room",
            "/customer/rent",
            "/customer/electricity",
            "/customer/pay-rent",
            "/customer/payments",
            "/customer/maintenance",
            "/customer/complaints",
            "/customer/visitors",
            "/customer/announcements",
            "/customer/notifications",
            "/customer/documents",
            "/customer/profile"
        };

        var existingPermissions = await db.RolePermissions
            .Select(rp => new { rp.RoleName, rp.RoutePath })
            .ToListAsync();

        var existingSet = existingPermissions
            .Select(x => $"{x.RoleName}:{x.RoutePath}")
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        foreach (var route in managerRoutes)
        {
            if (!existingSet.Contains($"MANAGER:{route}"))
            {
                db.RolePermissions.Add(new RolePermission
                {
                    RoleName = "MANAGER",
                    RoutePath = route,
                    IsEnabled = true,
                    UpdatedAt = DateTime.UtcNow
                });
            }
        }

        foreach (var route in customerRoutes)
        {
            if (!existingSet.Contains($"CUSTOMER:{route}"))
            {
                db.RolePermissions.Add(new RolePermission
                {
                    RoleName = "CUSTOMER",
                    RoutePath = route,
                    IsEnabled = true,
                    UpdatedAt = DateTime.UtcNow
                });
            }
        }

        await db.SaveChangesAsync();

        // 5. Seed SubscriptionPlans if empty
        if (!await db.SubscriptionPlans.AnyAsync())
        {
            db.SubscriptionPlans.AddRange(
                new SubscriptionPlan
                {
                    Id = "PLAN-STARTER",
                    Name = "Starter",
                    Code = "STR-M",
                    PriceMonthly = 2499m,
                    PriceYearly = 24990m,
                    MaxProperties = 2,
                    MaxUnits = 75,
                    MaxManagers = 2,
                    IsPopular = false,
                    Status = "Active"
                },
                new SubscriptionPlan
                {
                    Id = "PLAN-GROWTH",
                    Name = "Growth Pro",
                    Code = "GRW-M",
                    PriceMonthly = 6999m,
                    PriceYearly = 69990m,
                    MaxProperties = 10,
                    MaxUnits = 500,
                    MaxManagers = 10,
                    IsPopular = true,
                    Status = "Active"
                },
                new SubscriptionPlan
                {
                    Id = "PLAN-ENTERPRISE",
                    Name = "Enterprise Scale",
                    Code = "ENT-M",
                    PriceMonthly = 18999m,
                    PriceYearly = 189990m,
                    MaxProperties = 100,
                    MaxUnits = 10000,
                    MaxManagers = 50,
                    IsPopular = false,
                    Status = "Active"
                }
            );
            await db.SaveChangesAsync();
        }

        // 6. Seed Properties if empty
        if (!await db.Properties.AnyAsync())
        {
            db.Properties.AddRange(
                new Property
                {
                    Id = "PROP-001",
                    Name = "UrbanNest Luxury PG",
                    PropertyType = "PG",
                    OwnerName = "Suresh Menon",
                    ContactNumber = "+91 98451 20304",
                    Email = "owner@urbannestpg.in",
                    Address = "42, 80 Feet Road, Koramangala 4th Block",
                    City = "Bengaluru",
                    State = "Karnataka",
                    PinCode = "560034",
                    TotalBuildings = 2,
                    TotalFloors = 4,
                    TotalUnits = 16,
                    Status = "Active",
                    MonthlyRevenueTarget = 420000m,
                    CreatedAt = new DateTime(2024, 2, 12)
                },
                new Property
                {
                    Id = "PROP-002",
                    Name = "Skyline Grand Residences",
                    PropertyType = "GATED_COMMUNITY",
                    OwnerName = "Skyline Infra Developers Pvt Ltd",
                    ContactNumber = "+91 98200 77812",
                    Email = "estate@skylinegrand.in",
                    Address = "Plot 18, Whitefield Main Road",
                    City = "Bengaluru",
                    State = "Karnataka",
                    PinCode = "560066",
                    TotalBuildings = 3,
                    TotalFloors = 12,
                    TotalUnits = 48,
                    Status = "Active",
                    MonthlyRevenueTarget = 1680000m,
                    CreatedAt = new DateTime(2024, 4, 8)
                },
                new Property
                {
                    Id = "PROP-003",
                    Name = "Scholars Hub Hostel",
                    PropertyType = "HOSTEL",
                    OwnerName = "Dr. Rameshwar Iyer",
                    ContactNumber = "+91 98802 33411",
                    Email = "warden@scholarshub.edu.in",
                    Address = "14, University Link Road, Kothrud",
                    City = "Pune",
                    State = "Maharashtra",
                    PinCode = "411038",
                    TotalBuildings = 1,
                    TotalFloors = 3,
                    TotalUnits = 24,
                    Status = "Active",
                    MonthlyRevenueTarget = 310000m,
                    CreatedAt = new DateTime(2024, 6, 21)
                },
                new Property
                {
                    Id = "PROP-004",
                    Name = "Emerald Crest Apartments",
                    PropertyType = "APARTMENT",
                    OwnerName = "Kavitha Nair",
                    ContactNumber = "+91 98490 66123",
                    Email = "admin@emeraldcrest.in",
                    Address = "Road No. 12, Banjara Hills",
                    City = "Hyderabad",
                    State = "Telangana",
                    PinCode = "500034",
                    TotalBuildings = 1,
                    TotalFloors = 6,
                    TotalUnits = 24,
                    Status = "Active",
                    MonthlyRevenueTarget = 840000m,
                    CreatedAt = new DateTime(2024, 9, 14)
                },
                new Property
                {
                    Id = "PROP-005",
                    Name = "Apex Tech Park Tower A",
                    PropertyType = "COMMERCIAL",
                    OwnerName = "Apex Commercial Realty LLP",
                    ContactNumber = "+91 98111 90452",
                    Email = "leasing@apextechpark.in",
                    Address = "Cyber City Phase II, DLF Sector 24",
                    City = "Gurugram",
                    State = "Haryana",
                    PinCode = "122002",
                    TotalBuildings = 1,
                    TotalFloors = 8,
                    TotalUnits = 16,
                    Status = "Active",
                    MonthlyRevenueTarget = 2450000m,
                    CreatedAt = new DateTime(2025, 1, 5)
                },
                new Property
                {
                    Id = "PROP-006",
                    Name = "Nomad Collective Co-Living",
                    PropertyType = "COLIVING",
                    OwnerName = "Nikhil Malhotra",
                    ContactNumber = "+91 99001 55221",
                    Email = "hello@nomadcoliving.in",
                    Address = "100 Feet Road, Indiranagar",
                    City = "Bengaluru",
                    State = "Karnataka",
                    PinCode = "560038",
                    TotalBuildings = 1,
                    TotalFloors = 5,
                    TotalUnits = 20,
                    Status = "Pending Approval",
                    MonthlyRevenueTarget = 540000m,
                    CreatedAt = new DateTime(2026, 11, 18)
                },
                new Property
                {
                    Id = "PROP-007",
                    Name = "Vanguard Executive Suites",
                    PropertyType = "OFFICE",
                    OwnerName = "Vanguard Workspace Holdings",
                    ContactNumber = "+91 98204 71234",
                    Email = "ops@vanguardsuites.in",
                    Address = "Bandra Kurla Complex, G Block",
                    City = "Mumbai",
                    State = "Maharashtra",
                    PinCode = "400051",
                    TotalBuildings = 1,
                    TotalFloors = 10,
                    TotalUnits = 20,
                    Status = "Pending Approval",
                    MonthlyRevenueTarget = 3100000m,
                    CreatedAt = new DateTime(2026, 11, 21)
                }
            );
            await db.SaveChangesAsync();
        }

        // 7. Seed PropertySubscriptions if empty
        if (!await db.PropertySubscriptions.AnyAsync())
        {
            db.PropertySubscriptions.AddRange(
                new PropertySubscription { Id = "SUB-001", PropertyId = "PROP-001", PlanId = "PLAN-GROWTH", BillingCycle = "Yearly", Amount = 69990m, StartDate = new DateTime(2026, 2, 12), EndDate = new DateTime(2027, 2, 11), AutoRenew = true, Status = "Active" },
                new PropertySubscription { Id = "SUB-002", PropertyId = "PROP-002", PlanId = "PLAN-ENTERPRISE", BillingCycle = "Yearly", Amount = 189990m, StartDate = new DateTime(2026, 4, 8), EndDate = new DateTime(2027, 4, 7), AutoRenew = true, Status = "Active" },
                new PropertySubscription { Id = "SUB-003", PropertyId = "PROP-003", PlanId = "PLAN-STARTER", BillingCycle = "Monthly", Amount = 2499m, StartDate = new DateTime(2026, 11, 1), EndDate = new DateTime(2026, 12, 1), AutoRenew = false, Status = "Expiring Soon" },
                new PropertySubscription { Id = "SUB-004", PropertyId = "PROP-004", PlanId = "PLAN-GROWTH", BillingCycle = "Monthly", Amount = 6999m, StartDate = new DateTime(2026, 11, 5), EndDate = new DateTime(2026, 12, 5), AutoRenew = true, Status = "Expiring Soon" },
                new PropertySubscription { Id = "SUB-005", PropertyId = "PROP-005", PlanId = "PLAN-ENTERPRISE", BillingCycle = "Yearly", Amount = 189990m, StartDate = new DateTime(2026, 1, 5), EndDate = new DateTime(2027, 1, 4), AutoRenew = true, Status = "Active" },
                new PropertySubscription { Id = "SUB-006", PropertyId = "PROP-006", PlanId = "PLAN-GROWTH", BillingCycle = "Monthly", Amount = 6999m, StartDate = new DateTime(2026, 11, 18), EndDate = new DateTime(2026, 12, 18), AutoRenew = true, Status = "Active" }
            );
            await db.SaveChangesAsync();
        }

        // 8. Seed Managers and ManagerProperties if empty
        if (!await db.Managers.AnyAsync())
        {
            db.Managers.AddRange(
                new Manager
                {
                    Id = "MGR-001",
                    UserId = "usr-mgr-001",
                    FullName = "Ananya Deshmukh",
                    Email = "manager@propmaster.demo",
                    Phone = "+91 98201 44556",
                    EmployeeCode = "PM-MGR-101",
                    City = "Bengaluru",
                    Status = "Active",
                    JoinedDate = new DateTime(2024, 3, 15),
                    LastActive = new DateTime(2026, 11, 24, 16, 40, 0, DateTimeKind.Utc)
                },
                new Manager
                {
                    Id = "MGR-002",
                    FullName = "Siddharth Verma",
                    Email = "siddharth.v@propmaster.demo",
                    Phone = "+91 98860 77231",
                    EmployeeCode = "PM-MGR-102",
                    City = "Pune",
                    Status = "Active",
                    JoinedDate = new DateTime(2024, 7, 2),
                    LastActive = new DateTime(2026, 11, 24, 12, 15, 0, DateTimeKind.Utc)
                },
                new Manager
                {
                    Id = "MGR-003",
                    FullName = "Meera Krishnan",
                    Email = "meera.k@propmaster.demo",
                    Phone = "+91 98401 99012",
                    EmployeeCode = "PM-MGR-103",
                    City = "Gurugram",
                    Status = "Active",
                    JoinedDate = new DateTime(2025, 1, 20),
                    LastActive = new DateTime(2026, 11, 23, 19, 5, 0, DateTimeKind.Utc)
                },
                new Manager
                {
                    Id = "MGR-004",
                    FullName = "Rajeshwar Tiwari",
                    Email = "rajeshwar.t@propmaster.demo",
                    Phone = "+91 97112 34120",
                    EmployeeCode = "PM-MGR-104",
                    City = "Mumbai",
                    Status = "Inactive",
                    JoinedDate = new DateTime(2024, 11, 10),
                    LastActive = new DateTime(2026, 10, 12, 10, 30, 0, DateTimeKind.Utc)
                }
            );
            await db.SaveChangesAsync();
        }

        if (!await db.ManagerProperties.AnyAsync())
        {
            db.ManagerProperties.AddRange(
                new ManagerProperty { ManagerId = "MGR-001", PropertyId = "PROP-001" },
                new ManagerProperty { ManagerId = "MGR-001", PropertyId = "PROP-002" },
                new ManagerProperty { ManagerId = "MGR-001", PropertyId = "PROP-005" },
                new ManagerProperty { ManagerId = "MGR-002", PropertyId = "PROP-003" },
                new ManagerProperty { ManagerId = "MGR-002", PropertyId = "PROP-004" },
                new ManagerProperty { ManagerId = "MGR-003", PropertyId = "PROP-005" },
                new ManagerProperty { ManagerId = "MGR-003", PropertyId = "PROP-006" }
            );
            await db.SaveChangesAsync();
        }

        // 9. Seed Buildings, Floors, RoomUnits, Beds if empty
        if (!await db.Buildings.AnyAsync())
        {
            db.Buildings.AddRange(
                new Building { Id = "BLD-001", PropertyId = "PROP-001", Name = "Block A — Executive Wing", Code = "UN-A", TotalFloors = 3, TotalUnits = 9, Status = "Active", CreatedAt = new DateTime(2024, 2, 14) },
                new Building { Id = "BLD-002", PropertyId = "PROP-001", Name = "Block B — Garden Wing", Code = "UN-B", TotalFloors = 2, TotalUnits = 7, Status = "Active", CreatedAt = new DateTime(2024, 2, 15) },
                new Building { Id = "BLD-003", PropertyId = "PROP-002", Name = "Tower Sapphire", Code = "SG-S", TotalFloors = 8, TotalUnits = 24, Status = "Active", CreatedAt = new DateTime(2024, 4, 10) },
                new Building { Id = "BLD-004", PropertyId = "PROP-002", Name = "Tower Emerald", Code = "SG-E", TotalFloors = 8, TotalUnits = 24, Status = "Active", CreatedAt = new DateTime(2024, 4, 12) },
                new Building { Id = "BLD-005", PropertyId = "PROP-005", Name = "Apex Commercial Tower A", Code = "AT-A", TotalFloors = 8, TotalUnits = 16, Status = "Active", CreatedAt = new DateTime(2025, 1, 6) },
                new Building { Id = "BLD-006", PropertyId = "PROP-003", Name = "Hostel North Block", Code = "SH-N", TotalFloors = 3, TotalUnits = 12, Status = "Active", CreatedAt = new DateTime(2024, 6, 22) }
            );
            await db.SaveChangesAsync();
        }

        if (!await db.Floors.AnyAsync())
        {
            db.Floors.AddRange(
                new Floor { Id = "FLR-001", PropertyId = "PROP-001", BuildingId = "BLD-001", FloorNumber = 1, Name = "1st Floor", TotalUnits = 3, Status = "Active" },
                new Floor { Id = "FLR-002", PropertyId = "PROP-001", BuildingId = "BLD-001", FloorNumber = 2, Name = "2nd Floor", TotalUnits = 3, Status = "Active" },
                new Floor { Id = "FLR-003", PropertyId = "PROP-001", BuildingId = "BLD-002", FloorNumber = 1, Name = "1st Floor", TotalUnits = 3, Status = "Active" },
                new Floor { Id = "FLR-004", PropertyId = "PROP-002", BuildingId = "BLD-003", FloorNumber = 4, Name = "4th Floor", TotalUnits = 4, Status = "Active" },
                new Floor { Id = "FLR-005", PropertyId = "PROP-002", BuildingId = "BLD-003", FloorNumber = 5, Name = "5th Floor", TotalUnits = 4, Status = "Active" },
                new Floor { Id = "FLR-006", PropertyId = "PROP-005", BuildingId = "BLD-005", FloorNumber = 3, Name = "3rd Floor", TotalUnits = 2, Status = "Active" },
                new Floor { Id = "FLR-007", PropertyId = "PROP-005", BuildingId = "BLD-005", FloorNumber = 4, Name = "4th Floor", TotalUnits = 2, Status = "Active" }
            );
            await db.SaveChangesAsync();
        }

        if (!await db.RoomUnits.AnyAsync())
        {
            db.RoomUnits.AddRange(
                new RoomUnit { Id = "UNIT-101", PropertyId = "PROP-001", BuildingId = "BLD-001", FloorId = "FLR-001", UnitNumber = "Room 101", MeterNumber = "MTR-101", Category = "2-Sharing AC", AreaSqFt = 260, MonthlyRent = 14500m, DepositAmount = 29000m, Status = "Occupied" },
                new RoomUnit { Id = "UNIT-102", PropertyId = "PROP-001", BuildingId = "BLD-001", FloorId = "FLR-001", UnitNumber = "Room 102", MeterNumber = "MTR-102", Category = "3-Sharing AC", AreaSqFt = 320, MonthlyRent = 11000m, DepositAmount = 22000m, Status = "Partially Occupied" },
                new RoomUnit { Id = "UNIT-201", PropertyId = "PROP-001", BuildingId = "BLD-001", FloorId = "FLR-002", UnitNumber = "Room 201", MeterNumber = "MTR-201", Category = "Single Executive AC", AreaSqFt = 210, MonthlyRent = 21000m, DepositAmount = 42000m, Status = "Available" },
                new RoomUnit { Id = "UNIT-401", PropertyId = "PROP-002", BuildingId = "BLD-003", FloorId = "FLR-004", UnitNumber = "Flat S-401", MeterNumber = "MTR-S401", Category = "3 BHK Luxury", AreaSqFt = 1680, MonthlyRent = 48000m, DepositAmount = 192000m, MaintenanceCharge = 4500m, Status = "Occupied", LeaseStartDate = new DateTime(2025, 4, 1), LeaseEndDate = new DateTime(2027, 3, 31) },
                new RoomUnit { Id = "UNIT-402", PropertyId = "PROP-002", BuildingId = "BLD-003", FloorId = "FLR-004", UnitNumber = "Flat S-402", Category = "2 BHK Premium", AreaSqFt = 1240, MonthlyRent = 36000m, DepositAmount = 144000m, MaintenanceCharge = 3500m, Status = "Available" },
                new RoomUnit { Id = "UNIT-501", PropertyId = "PROP-002", BuildingId = "BLD-003", FloorId = "FLR-005", UnitNumber = "Flat S-501", Category = "3 BHK Luxury", AreaSqFt = 1710, MonthlyRent = 50000m, DepositAmount = 200000m, MaintenanceCharge = 4500m, Status = "Maintenance" },
                new RoomUnit { Id = "UNIT-C301", PropertyId = "PROP-005", BuildingId = "BLD-005", FloorId = "FLR-006", UnitNumber = "Suite 301", Category = "Corporate Office (40 Seats)", AreaSqFt = 3200, MonthlyRent = 225000m, DepositAmount = 900000m, MaintenanceCharge = 18000m, Status = "Occupied", LeaseStartDate = new DateTime(2025, 2, 1), LeaseEndDate = new DateTime(2028, 1, 31) },
                new RoomUnit { Id = "UNIT-C401", PropertyId = "PROP-005", BuildingId = "BLD-005", FloorId = "FLR-007", UnitNumber = "Suite 401", Category = "Corporate Office (25 Seats)", AreaSqFt = 2100, MonthlyRent = 155000m, DepositAmount = 620000m, MaintenanceCharge = 12000m, Status = "Available" }
            );
            await db.SaveChangesAsync();
        }

        if (!await db.Beds.AnyAsync())
        {
            db.Beds.AddRange(
                new Bed { Id = "BED-101-1", UnitId = "UNIT-101", BedNumber = "Bed B1", Status = "Occupied", MonthlyRent = 14500m },
                new Bed { Id = "BED-101-2", UnitId = "UNIT-101", BedNumber = "Bed B2", Status = "Occupied", MonthlyRent = 14500m },
                new Bed { Id = "BED-102-1", UnitId = "UNIT-102", BedNumber = "Bed B1", Status = "Occupied", MonthlyRent = 11000m },
                new Bed { Id = "BED-102-2", UnitId = "UNIT-102", BedNumber = "Bed B2", Status = "Available", MonthlyRent = 11000m },
                new Bed { Id = "BED-102-3", UnitId = "UNIT-102", BedNumber = "Bed B3", Status = "Available", MonthlyRent = 11000m },
                new Bed { Id = "BED-201-1", UnitId = "UNIT-201", BedNumber = "Bed B1", Status = "Available", MonthlyRent = 21000m }
            );
            await db.SaveChangesAsync();
        }

        // 10. Seed Customers if empty
        if (!await db.Customers.AnyAsync())
        {
            db.Customers.AddRange(
                new Customer
                {
                    Id = "CUST-001",
                    UserId = "usr-cust-001",
                    FullName = "Rohan Kulkarni",
                    Phone = "+91 97402 88990",
                    Email = "customer@propmaster.demo",
                    Address = "Baner Road, Pune, Maharashtra (Permanent)",
                    IdDocumentType = "Aadhaar",
                    IdDocumentNumber = "XXXX-XXXX-4821",
                    PropertyId = "PROP-001",
                    BuildingId = "BLD-001",
                    FloorId = "FLR-001",
                    UnitId = "UNIT-101",
                    BedId = "BED-101-1",
                    MoveInDate = new DateTime(2025, 6, 1),
                    AgreementStartDate = new DateTime(2025, 6, 1),
                    AgreementEndDate = new DateTime(2026, 12, 31),
                    Deposit = 29000m,
                    MonthlyRent = 14500m,
                    OutstandingBalance = 14500m,
                    NextDueDate = new DateTime(2026, 12, 5),
                    Status = "Active",
                    ResidentType = "PG Occupant"
                },
                new Customer
                {
                    Id = "CUST-002",
                    FullName = "Aditya Sharma",
                    Phone = "+91 99104 55621",
                    Email = "aditya.sharma@example.demo",
                    Address = "Jaipur, Rajasthan",
                    IdDocumentType = "PAN",
                    IdDocumentNumber = "ABCPS4912K",
                    PropertyId = "PROP-001",
                    BuildingId = "BLD-001",
                    FloorId = "FLR-001",
                    UnitId = "UNIT-101",
                    BedId = "BED-101-2",
                    MoveInDate = new DateTime(2025, 8, 15),
                    AgreementStartDate = new DateTime(2025, 8, 15),
                    AgreementEndDate = new DateTime(2027, 2, 14),
                    Deposit = 29000m,
                    MonthlyRent = 14500m,
                    OutstandingBalance = 0m,
                    NextDueDate = new DateTime(2026, 12, 5),
                    Status = "Active",
                    ResidentType = "PG Occupant"
                },
                new Customer
                {
                    Id = "CUST-003",
                    FullName = "Sneha Patel",
                    Phone = "+91 98791 22309",
                    Email = "sneha.patel@example.demo",
                    Address = "Ahmedabad, Gujarat",
                    IdDocumentType = "Aadhaar",
                    IdDocumentNumber = "XXXX-XXXX-7740",
                    PropertyId = "PROP-001",
                    BuildingId = "BLD-001",
                    FloorId = "FLR-001",
                    UnitId = "UNIT-102",
                    BedId = "BED-102-1",
                    MoveInDate = new DateTime(2026, 1, 10),
                    AgreementStartDate = new DateTime(2026, 1, 10),
                    AgreementEndDate = new DateTime(2027, 1, 9),
                    Deposit = 22000m,
                    MonthlyRent = 11000m,
                    OutstandingBalance = 11000m,
                    NextDueDate = new DateTime(2026, 11, 30),
                    Status = "Active",
                    ResidentType = "PG Occupant"
                },
                new Customer
                {
                    Id = "CUST-004",
                    FullName = "Priya & Karthik Nair",
                    Phone = "+91 98455 33218",
                    Email = "priya.nair@example.demo",
                    Address = "Kochi, Kerala",
                    IdDocumentType = "Passport",
                    IdDocumentNumber = "Z4418902",
                    PropertyId = "PROP-002",
                    BuildingId = "BLD-003",
                    FloorId = "FLR-004",
                    UnitId = "UNIT-401",
                    MoveInDate = new DateTime(2025, 4, 1),
                    AgreementStartDate = new DateTime(2025, 4, 1),
                    AgreementEndDate = new DateTime(2027, 3, 31),
                    Deposit = 192000m,
                    MonthlyRent = 52500m,
                    OutstandingBalance = 0m,
                    NextDueDate = new DateTime(2026, 12, 5),
                    Status = "Active",
                    ResidentType = "Tenant"
                },
                new Customer
                {
                    Id = "CUST-005",
                    FullName = "FinEdge Analytics Pvt Ltd",
                    Phone = "+91 124 4458900",
                    Email = "finance@finedge.demo",
                    Address = "DLF Cyber City, Gurugram",
                    IdDocumentType = "Company GST",
                    IdDocumentNumber = "06AABCF9021D1Z5",
                    PropertyId = "PROP-005",
                    BuildingId = "BLD-005",
                    FloorId = "FLR-006",
                    UnitId = "UNIT-C301",
                    MoveInDate = new DateTime(2025, 2, 1),
                    AgreementStartDate = new DateTime(2025, 2, 1),
                    AgreementEndDate = new DateTime(2028, 1, 31),
                    Deposit = 900000m,
                    MonthlyRent = 243000m,
                    OutstandingBalance = 243000m,
                    NextDueDate = new DateTime(2026, 11, 28),
                    Status = "Active",
                    ResidentType = "Business Tenant"
                }
            );
            await db.SaveChangesAsync();
        }

        // 11. Seed RentInvoices if empty
        if (!await db.RentInvoices.AnyAsync())
        {
            db.RentInvoices.AddRange(
                new RentInvoice { Id = "INV-2026-1101", InvoiceNumber = "INV-2026-1101", CustomerId = "CUST-001", PropertyId = "PROP-001", UnitId = "UNIT-101", BillingMonth = "November 2026", RentAmount = 14500m, MaintenanceAmount = 0m, LateFee = 0m, TotalAmount = 14500m, PaidAmount = 0m, DueDate = new DateTime(2026, 12, 5), Status = "Pending", CreatedAt = new DateTime(2026, 11, 20) },
                new RentInvoice { Id = "INV-2026-1001", InvoiceNumber = "INV-2026-1001", CustomerId = "CUST-001", PropertyId = "PROP-001", UnitId = "UNIT-101", BillingMonth = "October 2026", RentAmount = 14500m, MaintenanceAmount = 0m, LateFee = 0m, TotalAmount = 14500m, PaidAmount = 14500m, DueDate = new DateTime(2026, 10, 5), Status = "Paid", CreatedAt = new DateTime(2026, 10, 1) },
                new RentInvoice { Id = "INV-2026-1102", InvoiceNumber = "INV-2026-1102", CustomerId = "CUST-002", PropertyId = "PROP-001", UnitId = "UNIT-101", BillingMonth = "November 2026", RentAmount = 14500m, MaintenanceAmount = 0m, LateFee = 0m, TotalAmount = 14500m, PaidAmount = 14500m, DueDate = new DateTime(2026, 11, 5), Status = "Paid", CreatedAt = new DateTime(2026, 11, 1) },
                new RentInvoice { Id = "INV-2026-1103", InvoiceNumber = "INV-2026-1103", CustomerId = "CUST-003", PropertyId = "PROP-001", UnitId = "UNIT-102", BillingMonth = "November 2026", RentAmount = 11000m, MaintenanceAmount = 0m, LateFee = 0m, TotalAmount = 11000m, PaidAmount = 0m, DueDate = new DateTime(2026, 11, 20), Status = "Overdue", CreatedAt = new DateTime(2026, 11, 1) },
                new RentInvoice { Id = "INV-2026-1104", InvoiceNumber = "INV-2026-1104", CustomerId = "CUST-004", PropertyId = "PROP-002", UnitId = "UNIT-401", BillingMonth = "November 2026", RentAmount = 48000m, MaintenanceAmount = 4500m, LateFee = 0m, TotalAmount = 52500m, PaidAmount = 52500m, DueDate = new DateTime(2026, 11, 5), Status = "Paid", CreatedAt = new DateTime(2026, 11, 1) },
                new RentInvoice { Id = "INV-2026-1105", InvoiceNumber = "INV-2026-1105", CustomerId = "CUST-005", PropertyId = "PROP-005", UnitId = "UNIT-C301", BillingMonth = "November 2026", RentAmount = 225000m, MaintenanceAmount = 18000m, LateFee = 0m, TotalAmount = 243000m, PaidAmount = 0m, DueDate = new DateTime(2026, 11, 28), Status = "Pending", CreatedAt = new DateTime(2026, 11, 1) }
            );
            await db.SaveChangesAsync();
        }

        // 12. Seed ElectricityBills if empty
        if (!await db.ElectricityBills.AnyAsync())
        {
            db.ElectricityBills.AddRange(
                new ElectricityBill { Id = "ELC-2026-1101", BillNumber = "ELC-2026-1101", PropertyId = "PROP-001", UnitId = "UNIT-101", MeterNumber = "MTR-101", BillingMonth = "November 2026", PreviousReading = 1420, CurrentReading = 1585, UnitsConsumed = 165, RatePerUnit = 8m, FixedCharge = 150m, LoadLimit = 300, TotalAmount = 1470m, Status = "Pending", DueDate = new DateTime(2026, 12, 5), RecordedAt = new DateTime(2026, 11, 25), Notes = "AC + Room sub-meter reading" },
                new ElectricityBill { Id = "ELC-2026-1001", BillNumber = "ELC-2026-1001", PropertyId = "PROP-001", UnitId = "UNIT-101", MeterNumber = "MTR-101", BillingMonth = "October 2026", PreviousReading = 1280, CurrentReading = 1420, UnitsConsumed = 140, RatePerUnit = 8m, FixedCharge = 150m, LoadLimit = 300, TotalAmount = 1270m, Status = "Paid", DueDate = new DateTime(2026, 11, 5), RecordedAt = new DateTime(2026, 10, 28), PaidAt = new DateTime(2026, 11, 2, 11, 20, 0, DateTimeKind.Utc) },
                new ElectricityBill { Id = "ELC-2026-1102", BillNumber = "ELC-2026-1102", PropertyId = "PROP-001", UnitId = "UNIT-102", MeterNumber = "MTR-102", BillingMonth = "November 2026", PreviousReading = 960, CurrentReading = 1140, UnitsConsumed = 180, RatePerUnit = 8m, FixedCharge = 150m, LoadLimit = 300, TotalAmount = 1590m, Status = "Overdue", DueDate = new DateTime(2026, 11, 20), RecordedAt = new DateTime(2026, 11, 10), Notes = "3-sharing room meter" },
                new ElectricityBill { Id = "ELC-2026-1103", BillNumber = "ELC-2026-1103", PropertyId = "PROP-001", UnitId = "UNIT-201", MeterNumber = "MTR-201", BillingMonth = "November 2026", PreviousReading = 510, CurrentReading = 545, UnitsConsumed = 35, RatePerUnit = 8m, FixedCharge = 150m, LoadLimit = 300, TotalAmount = 430m, Status = "Paid", DueDate = new DateTime(2026, 12, 5), RecordedAt = new DateTime(2026, 11, 25), PaidAt = new DateTime(2026, 11, 26, 9, 15, 0, DateTimeKind.Utc), Notes = "Standby / minimal usage" },
                new ElectricityBill { Id = "ELC-2026-1104", BillNumber = "ELC-2026-1104", PropertyId = "PROP-002", UnitId = "UNIT-401", MeterNumber = "MTR-S401", BillingMonth = "November 2026", PreviousReading = 3210, CurrentReading = 3560, UnitsConsumed = 350, RatePerUnit = 8m, FixedCharge = 250m, LoadLimit = 300, TotalAmount = 3050m, Status = "Pending", DueDate = new DateTime(2026, 12, 5), RecordedAt = new DateTime(2026, 11, 26), Notes = "3 BHK main digital meter" }
            );
            await db.SaveChangesAsync();
        }

        // 13. Seed PaymentTransactions if empty
        if (!await db.PaymentTransactions.AnyAsync())
        {
            db.PaymentTransactions.AddRange(
                new PaymentTransaction { Id = "TXN-9001", TransactionRef = "DEMO-UPI-884120", ReceiptNumber = "RCPT-2026-0912", TxnType = "Rent", PropertyId = "PROP-001", CustomerId = "CUST-001", InvoiceId = "INV-2026-1001", PayerName = "Rohan Kulkarni", Amount = 14500m, Method = "UPI (Demo)", Status = "Paid", PaidAt = new DateTime(2026, 10, 3, 10, 15, 0, DateTimeKind.Utc), Notes = "October 2026 PG Rent" },
                new PaymentTransaction { Id = "TXN-9002", TransactionRef = "DEMO-UPI-895412", ReceiptNumber = "RCPT-2026-1044", TxnType = "Rent", PropertyId = "PROP-001", CustomerId = "CUST-002", InvoiceId = "INV-2026-1102", PayerName = "Aditya Sharma", Amount = 14500m, Method = "UPI (Demo)", Status = "Paid", PaidAt = new DateTime(2026, 11, 4, 14, 22, 0, DateTimeKind.Utc), Notes = "November 2026 PG Rent" },
                new PaymentTransaction { Id = "TXN-9003", TransactionRef = "DEMO-NEFT-771203", ReceiptNumber = "RCPT-2026-1051", TxnType = "Rent", PropertyId = "PROP-002", CustomerId = "CUST-004", InvoiceId = "INV-2026-1104", PayerName = "Priya & Karthik Nair", Amount = 52500m, Method = "Net Banking (Demo)", Status = "Paid", PaidAt = new DateTime(2026, 11, 5, 9, 10, 0, DateTimeKind.Utc), Notes = "November 2026 Flat Rent + CAM" },
                new PaymentTransaction { Id = "TXN-9004", TransactionRef = "DEMO-SUB-550192", ReceiptNumber = "RCPT-2026-1088", TxnType = "Subscription", PropertyId = "PROP-002", PayerName = "Skyline Infra Developers Pvt Ltd", Amount = 189990m, Method = "Credit/Debit Card (Demo)", Status = "Paid", PaidAt = new DateTime(2026, 11, 12, 11, 45, 0, DateTimeKind.Utc), Notes = "Enterprise Scale Annual Renewal" },
                new PaymentTransaction { Id = "TXN-9005", TransactionRef = "DEMO-SUB-550219", ReceiptNumber = "RCPT-2026-1102", TxnType = "Subscription", PropertyId = "PROP-001", PayerName = "Suresh Menon", Amount = 69990m, Method = "Bank Transfer (Demo)", Status = "Paid", PaidAt = new DateTime(2026, 11, 15, 16, 30, 0, DateTimeKind.Utc), Notes = "Growth Pro Annual Plan" },
                new PaymentTransaction { Id = "TXN-9006", TransactionRef = "DEMO-UPI-840129", ReceiptNumber = "RCPT-2026-0819", TxnType = "Rent", PropertyId = "PROP-001", CustomerId = "CUST-001", PayerName = "Rohan Kulkarni", Amount = 14500m, Method = "UPI (Demo)", Status = "Paid", PaidAt = new DateTime(2026, 9, 2, 11, 5, 0, DateTimeKind.Utc), Notes = "September 2026 PG Rent" }
            );
            await db.SaveChangesAsync();
        }

        // 14. Seed MaintenanceRequests if empty
        if (!await db.MaintenanceRequests.AnyAsync())
        {
            db.MaintenanceRequests.AddRange(
                new MaintenanceRequest { Id = "MNT-001", TicketNumber = "MNT-2026-301", PropertyId = "PROP-001", UnitId = "UNIT-101", CustomerId = "CUST-001", Title = "AC cooling efficiency low in Room 101", Category = "HVAC / AC", Description = "The split AC unit takes over 45 minutes to cool and makes a mild rattling sound.", Priority = "High", Status = "In Progress", AssignedTechnician = "Manoj Electricals (Demo Tech)", EstimatedCost = 1200m, ResolutionNotes = "Filter cleaned; gas top-up scheduled for tomorrow morning.", CreatedAt = new DateTime(2026, 11, 21, 9, 30, 0, DateTimeKind.Utc), UpdatedAt = new DateTime(2026, 11, 23, 14, 0, 0, DateTimeKind.Utc) },
                new MaintenanceRequest { Id = "MNT-002", TicketNumber = "MNT-2026-302", PropertyId = "PROP-002", UnitId = "UNIT-401", CustomerId = "CUST-004", Title = "Kitchen sink faucet minor leak", Category = "Plumbing", Description = "Slow drip from the mixer tap under the main kitchen sink.", Priority = "Medium", Status = "Assigned", AssignedTechnician = "Ravi Plumbing Services (Demo Tech)", EstimatedCost = 650m, CreatedAt = new DateTime(2026, 11, 22, 15, 10, 0, DateTimeKind.Utc), UpdatedAt = new DateTime(2026, 11, 23, 10, 15, 0, DateTimeKind.Utc) },
                new MaintenanceRequest { Id = "MNT-003", TicketNumber = "MNT-2026-303", PropertyId = "PROP-005", UnitId = "UNIT-C301", CustomerId = "CUST-005", Title = "Conference room projector HDMI port loose", Category = "Electrical", Description = "Wall-mounted HDMI junction in Conference Room 1 loses signal intermittently.", Priority = "Urgent", Status = "Open", CreatedAt = new DateTime(2026, 11, 24, 11, 20, 0, DateTimeKind.Utc), UpdatedAt = new DateTime(2026, 11, 24, 11, 20, 0, DateTimeKind.Utc) }
            );
            await db.SaveChangesAsync();
        }

        // 15. Seed Complaints if empty
        if (!await db.Complaints.AnyAsync())
        {
            db.Complaints.AddRange(
                new Complaint { Id = "CMP-001", ComplaintNumber = "CMP-2026-104", PropertyId = "PROP-001", UnitId = "UNIT-101", CustomerId = "CUST-001", Subject = "Wi-Fi speed drop on 1st Floor during evening hours", Category = "Amenities", Description = "Between 8 PM and 11 PM, Wi-Fi bandwidth drops below 5 Mbps on Block A 1st Floor.", Priority = "High", Status = "In Progress", CreatedAt = new DateTime(2026, 11, 20, 21, 15, 0, DateTimeKind.Utc), UpdatedAt = new DateTime(2026, 11, 22, 11, 0, 0, DateTimeKind.Utc) },
                new Complaint { Id = "CMP-002", ComplaintNumber = "CMP-2026-105", PropertyId = "PROP-002", UnitId = "UNIT-401", CustomerId = "CUST-004", Subject = "Visitor parking slot unauthorized occupation", Category = "Security", Description = "Non-resident vehicles are frequently parked in Tower Sapphire visitor bay #4.", Priority = "Medium", Status = "Open", CreatedAt = new DateTime(2026, 11, 23, 18, 30, 0, DateTimeKind.Utc), UpdatedAt = new DateTime(2026, 11, 23, 18, 30, 0, DateTimeKind.Utc) }
            );
            await db.SaveChangesAsync();
        }

        // 16. Seed AuditLogs if empty
        if (!await db.AuditLogs.AnyAsync())
        {
            db.AuditLogs.AddRange(
                new AuditLog { Id = "AUD-001", ActorName = "Vikramaditya Rao", ActorRole = "SUPER_ADMIN", Action = "Approved Property", Module = "Properties", Target = "Apex Tech Park Tower A", IpAddress = "103.42.19.88", CreatedAt = new DateTime(2026, 11, 22, 14, 12, 0, DateTimeKind.Utc) },
                new AuditLog { Id = "AUD-002", ActorName = "Ananya Deshmukh", ActorRole = "MANAGER", Action = "Updated Complaint Status", Module = "Complaints", Target = "CMP-2026-104 -> In Progress", IpAddress = "103.42.19.104", CreatedAt = new DateTime(2026, 11, 22, 11, 0, 0, DateTimeKind.Utc) },
                new AuditLog { Id = "AUD-003", ActorName = "Rohan Kulkarni", ActorRole = "CUSTOMER", Action = "Submitted Maintenance Request", Module = "Maintenance", Target = "MNT-2026-301 (Room 101)", IpAddress = "49.205.112.14", CreatedAt = new DateTime(2026, 11, 21, 9, 30, 0, DateTimeKind.Utc) },
                new AuditLog { Id = "AUD-004", ActorName = "Vikramaditya Rao", ActorRole = "SUPER_ADMIN", Action = "Assigned Manager", Module = "Managers", Target = "Ananya Deshmukh -> Apex Tech Park", IpAddress = "103.42.19.88", CreatedAt = new DateTime(2026, 11, 19, 16, 45, 0, DateTimeKind.Utc) }
            );
            await db.SaveChangesAsync();
        }
    }
}
