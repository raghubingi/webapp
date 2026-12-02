-- ============================================================
-- PropMaster SaaS - SQL Server Database Schema & Initial Seed
-- Compatible with SQL Server 2022 / 2025
-- ============================================================

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'PropMasterDb')
BEGIN
    CREATE DATABASE PropMasterDb;
END
GO

USE PropMasterDb;
GO

-- 1. System Settings
IF OBJECT_ID('dbo.SystemSettings', 'U') IS NULL
CREATE TABLE dbo.SystemSettings (
    Id INT PRIMARY KEY DEFAULT 1,
    PlatformName NVARCHAR(120) NOT NULL DEFAULT 'PropMaster SaaS',
    SupportEmail NVARCHAR(150) NOT NULL,
    SupportPhone NVARCHAR(40) NOT NULL,
    DefaultCurrency NVARCHAR(10) NOT NULL DEFAULT 'INR',
    TaxRatePercent DECIMAL(5,2) NOT NULL DEFAULT 18.00,
    LateFeePerDay DECIMAL(10,2) NOT NULL DEFAULT 150.00,
    ElectricityRatePerUnit DECIMAL(10,2) NOT NULL DEFAULT 8.00,
    ElectricityLoadLimit INT NOT NULL DEFAULT 300,
    AutoApproveProperties BIT NOT NULL DEFAULT 0,
    MaintenanceMode BIT NOT NULL DEFAULT 0,
    EmailNotificationsEnabled BIT NOT NULL DEFAULT 1,
    SmsNotificationsEnabled BIT NOT NULL DEFAULT 1,
    FcmPushEnabled BIT NOT NULL DEFAULT 1,
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 2. Users & Authentication
IF OBJECT_ID('dbo.Users', 'U') IS NULL
CREATE TABLE dbo.Users (
    Id NVARCHAR(40) PRIMARY KEY,
    FullName NVARCHAR(150) NOT NULL,
    Email NVARCHAR(180) NOT NULL UNIQUE,
    Phone NVARCHAR(30) NOT NULL,
    PasswordHash NVARCHAR(255) NOT NULL,
    Role NVARCHAR(20) NOT NULL CHECK (Role IN ('SUPER_ADMIN', 'MANAGER', 'CUSTOMER')),
    AvatarInitials NVARCHAR(10) NOT NULL,
    Status NVARCHAR(20) NOT NULL DEFAULT 'Active',
    Designation NVARCHAR(100) NULL,
    Address NVARCHAR(300) NULL,
    JoinedDate DATE NOT NULL DEFAULT CAST(GETDATE() AS DATE),
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 3. Role Feature & Menu Permissions (Controlled by Super Admin)
IF OBJECT_ID('dbo.RolePermissions', 'U') IS NULL
CREATE TABLE dbo.RolePermissions (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    RoleName NVARCHAR(20) NOT NULL CHECK (RoleName IN ('MANAGER', 'CUSTOMER')),
    RoutePath NVARCHAR(120) NOT NULL,
    IsEnabled BIT NOT NULL DEFAULT 1,
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_RolePermissions UNIQUE (RoleName, RoutePath)
);
GO

-- 4. Property Types
IF OBJECT_ID('dbo.PropertyTypes', 'U') IS NULL
CREATE TABLE dbo.PropertyTypes (
    Code NVARCHAR(40) PRIMARY KEY,
    Name NVARCHAR(100) NOT NULL,
    Description NVARCHAR(400) NULL,
    Enabled BIT NOT NULL DEFAULT 1,
    SupportsBeds BIT NOT NULL DEFAULT 0,
    SupportsMaintenanceCharges BIT NOT NULL DEFAULT 0
);
GO

-- 5. Subscription Plans
IF OBJECT_ID('dbo.SubscriptionPlans', 'U') IS NULL
CREATE TABLE dbo.SubscriptionPlans (
    Id NVARCHAR(40) PRIMARY KEY,
    Name NVARCHAR(100) NOT NULL,
    Code NVARCHAR(30) NOT NULL UNIQUE,
    PriceMonthly DECIMAL(12,2) NOT NULL,
    PriceYearly DECIMAL(12,2) NOT NULL,
    MaxProperties INT NOT NULL,
    MaxUnits INT NOT NULL,
    MaxManagers INT NOT NULL,
    IsPopular BIT NOT NULL DEFAULT 0,
    Status NVARCHAR(20) NOT NULL DEFAULT 'Active'
);
GO

-- 6. Properties
IF OBJECT_ID('dbo.Properties', 'U') IS NULL
CREATE TABLE dbo.Properties (
    Id NVARCHAR(40) PRIMARY KEY,
    Name NVARCHAR(160) NOT NULL,
    PropertyType NVARCHAR(40) NOT NULL REFERENCES dbo.PropertyTypes(Code),
    OwnerName NVARCHAR(150) NOT NULL,
    ContactNumber NVARCHAR(30) NOT NULL,
    Email NVARCHAR(180) NOT NULL,
    Address NVARCHAR(300) NOT NULL,
    City NVARCHAR(100) NOT NULL,
    State NVARCHAR(100) NOT NULL,
    PinCode NVARCHAR(20) NOT NULL,
    TotalBuildings INT NOT NULL DEFAULT 1,
    TotalFloors INT NOT NULL DEFAULT 1,
    TotalUnits INT NOT NULL DEFAULT 0,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Active',
    MonthlyRevenueTarget DECIMAL(14,2) NOT NULL DEFAULT 0,
    CreatedAt DATE NOT NULL DEFAULT CAST(GETDATE() AS DATE)
);
GO

-- 7. Property Subscriptions
IF OBJECT_ID('dbo.PropertySubscriptions', 'U') IS NULL
CREATE TABLE dbo.PropertySubscriptions (
    Id NVARCHAR(40) PRIMARY KEY,
    PropertyId NVARCHAR(40) NOT NULL REFERENCES dbo.Properties(Id) ON DELETE CASCADE,
    PlanId NVARCHAR(40) NOT NULL REFERENCES dbo.SubscriptionPlans(Id),
    BillingCycle NVARCHAR(20) NOT NULL CHECK (BillingCycle IN ('Monthly', 'Yearly')),
    Amount DECIMAL(12,2) NOT NULL,
    StartDate DATE NOT NULL,
    EndDate DATE NOT NULL,
    AutoRenew BIT NOT NULL DEFAULT 1,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Active'
);
GO

-- 8. Managers & Property Assignments
IF OBJECT_ID('dbo.Managers', 'U') IS NULL
CREATE TABLE dbo.Managers (
    Id NVARCHAR(40) PRIMARY KEY,
    UserId NVARCHAR(40) NULL REFERENCES dbo.Users(Id),
    FullName NVARCHAR(150) NOT NULL,
    Email NVARCHAR(180) NOT NULL UNIQUE,
    Phone NVARCHAR(30) NOT NULL,
    EmployeeCode NVARCHAR(40) NOT NULL UNIQUE,
    City NVARCHAR(100) NOT NULL,
    Status NVARCHAR(20) NOT NULL DEFAULT 'Active',
    JoinedDate DATE NOT NULL DEFAULT CAST(GETDATE() AS DATE),
    LastActive DATETIME2 NULL
);
GO

IF OBJECT_ID('dbo.ManagerProperties', 'U') IS NULL
CREATE TABLE dbo.ManagerProperties (
    ManagerId NVARCHAR(40) NOT NULL REFERENCES dbo.Managers(Id) ON DELETE CASCADE,
    PropertyId NVARCHAR(40) NOT NULL REFERENCES dbo.Properties(Id) ON DELETE CASCADE,
    PRIMARY KEY (ManagerId, PropertyId)
);
GO

-- 9. Buildings, Floors, RoomUnits (with MeterNumber & LoadLimit), Beds
IF OBJECT_ID('dbo.Buildings', 'U') IS NULL
CREATE TABLE dbo.Buildings (
    Id NVARCHAR(40) PRIMARY KEY,
    PropertyId NVARCHAR(40) NOT NULL REFERENCES dbo.Properties(Id) ON DELETE CASCADE,
    Name NVARCHAR(120) NOT NULL,
    Code NVARCHAR(30) NOT NULL,
    TotalFloors INT NOT NULL DEFAULT 1,
    TotalUnits INT NOT NULL DEFAULT 0,
    Status NVARCHAR(20) NOT NULL DEFAULT 'Active',
    CreatedAt DATE NOT NULL DEFAULT CAST(GETDATE() AS DATE)
);
GO

IF OBJECT_ID('dbo.Floors', 'U') IS NULL
CREATE TABLE dbo.Floors (
    Id NVARCHAR(40) PRIMARY KEY,
    PropertyId NVARCHAR(40) NOT NULL REFERENCES dbo.Properties(Id),
    BuildingId NVARCHAR(40) NOT NULL REFERENCES dbo.Buildings(Id) ON DELETE CASCADE,
    FloorNumber INT NOT NULL,
    Name NVARCHAR(80) NOT NULL,
    TotalUnits INT NOT NULL DEFAULT 0,
    Status NVARCHAR(20) NOT NULL DEFAULT 'Active'
);
GO

IF OBJECT_ID('dbo.RoomUnits', 'U') IS NULL
CREATE TABLE dbo.RoomUnits (
    Id NVARCHAR(40) PRIMARY KEY,
    PropertyId NVARCHAR(40) NOT NULL REFERENCES dbo.Properties(Id),
    BuildingId NVARCHAR(40) NOT NULL REFERENCES dbo.Buildings(Id),
    FloorId NVARCHAR(40) NOT NULL REFERENCES dbo.Floors(Id) ON DELETE CASCADE,
    UnitNumber NVARCHAR(60) NOT NULL,
    MeterNumber NVARCHAR(60) NULL,
    LoadLimit INT NULL,
    Category NVARCHAR(80) NOT NULL,
    AreaSqFt INT NOT NULL DEFAULT 200,
    MonthlyRent DECIMAL(12,2) NOT NULL,
    DepositAmount DECIMAL(12,2) NOT NULL DEFAULT 0,
    MaintenanceCharge DECIMAL(12,2) NULL DEFAULT 0,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Available',
    LeaseStartDate DATE NULL,
    LeaseEndDate DATE NULL
);
GO

IF OBJECT_ID('dbo.Beds', 'U') IS NULL
CREATE TABLE dbo.Beds (
    Id NVARCHAR(40) PRIMARY KEY,
    UnitId NVARCHAR(40) NOT NULL REFERENCES dbo.RoomUnits(Id) ON DELETE CASCADE,
    BedNumber NVARCHAR(40) NOT NULL,
    Status NVARCHAR(20) NOT NULL DEFAULT 'Available',
    MonthlyRent DECIMAL(12,2) NOT NULL
);
GO

-- 10. Customers / Residents
IF OBJECT_ID('dbo.Customers', 'U') IS NULL
CREATE TABLE dbo.Customers (
    Id NVARCHAR(40) PRIMARY KEY,
    UserId NVARCHAR(40) NULL REFERENCES dbo.Users(Id),
    FullName NVARCHAR(150) NOT NULL,
    Phone NVARCHAR(30) NOT NULL,
    Email NVARCHAR(180) NOT NULL,
    Address NVARCHAR(300) NOT NULL,
    IdDocumentType NVARCHAR(40) NOT NULL,
    IdDocumentNumber NVARCHAR(80) NOT NULL,
    PropertyId NVARCHAR(40) NOT NULL REFERENCES dbo.Properties(Id),
    BuildingId NVARCHAR(40) NOT NULL REFERENCES dbo.Buildings(Id),
    FloorId NVARCHAR(40) NOT NULL REFERENCES dbo.Floors(Id),
    UnitId NVARCHAR(40) NOT NULL REFERENCES dbo.RoomUnits(Id),
    BedId NVARCHAR(40) NULL REFERENCES dbo.Beds(Id),
    MoveInDate DATE NOT NULL,
    MoveOutDate DATE NULL,
    AgreementStartDate DATE NOT NULL,
    AgreementEndDate DATE NOT NULL,
    Deposit DECIMAL(12,2) NOT NULL DEFAULT 0,
    MonthlyRent DECIMAL(12,2) NOT NULL,
    OutstandingBalance DECIMAL(12,2) NOT NULL DEFAULT 0,
    NextDueDate DATE NOT NULL,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Active',
    ResidentType NVARCHAR(40) NOT NULL DEFAULT 'Tenant'
);
GO

-- 11. Bookings
IF OBJECT_ID('dbo.Bookings', 'U') IS NULL
CREATE TABLE dbo.Bookings (
    Id NVARCHAR(40) PRIMARY KEY,
    BookingNumber NVARCHAR(50) NOT NULL UNIQUE,
    CustomerName NVARCHAR(150) NOT NULL,
    CustomerPhone NVARCHAR(30) NOT NULL,
    CustomerEmail NVARCHAR(180) NOT NULL,
    CustomerId NVARCHAR(40) NULL REFERENCES dbo.Customers(Id),
    PropertyId NVARCHAR(40) NOT NULL REFERENCES dbo.Properties(Id),
    BuildingId NVARCHAR(40) NOT NULL REFERENCES dbo.Buildings(Id),
    UnitId NVARCHAR(40) NOT NULL REFERENCES dbo.RoomUnits(Id),
    BedId NVARCHAR(40) NULL REFERENCES dbo.Beds(Id),
    CheckInDate DATE NOT NULL,
    MonthlyRent DECIMAL(12,2) NOT NULL,
    TokenAmount DECIMAL(12,2) NOT NULL DEFAULT 0,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Pending',
    Notes NVARCHAR(400) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 12. Rent Invoices
IF OBJECT_ID('dbo.RentInvoices', 'U') IS NULL
CREATE TABLE dbo.RentInvoices (
    Id NVARCHAR(40) PRIMARY KEY,
    InvoiceNumber NVARCHAR(50) NOT NULL UNIQUE,
    CustomerId NVARCHAR(40) NOT NULL REFERENCES dbo.Customers(Id),
    PropertyId NVARCHAR(40) NOT NULL REFERENCES dbo.Properties(Id),
    UnitId NVARCHAR(40) NOT NULL REFERENCES dbo.RoomUnits(Id),
    BillingMonth NVARCHAR(40) NOT NULL,
    RentAmount DECIMAL(12,2) NOT NULL,
    MaintenanceAmount DECIMAL(12,2) NOT NULL DEFAULT 0,
    LateFee DECIMAL(12,2) NOT NULL DEFAULT 0,
    TotalAmount DECIMAL(12,2) NOT NULL,
    PaidAmount DECIMAL(12,2) NOT NULL DEFAULT 0,
    DueDate DATE NOT NULL,
    Status NVARCHAR(20) NOT NULL DEFAULT 'Pending',
    CreatedAt DATE NOT NULL DEFAULT CAST(GETDATE() AS DATE)
);
GO

-- 13. Electricity Bills (Room Meter Readings & Load Tracking)
IF OBJECT_ID('dbo.ElectricityBills', 'U') IS NULL
CREATE TABLE dbo.ElectricityBills (
    Id NVARCHAR(40) PRIMARY KEY,
    BillNumber NVARCHAR(50) NOT NULL UNIQUE,
    PropertyId NVARCHAR(40) NOT NULL REFERENCES dbo.Properties(Id),
    UnitId NVARCHAR(40) NOT NULL REFERENCES dbo.RoomUnits(Id),
    MeterNumber NVARCHAR(60) NULL,
    BillingMonth NVARCHAR(40) NOT NULL,
    PreviousReading INT NOT NULL,
    CurrentReading INT NOT NULL,
    UnitsConsumed INT NOT NULL,
    RatePerUnit DECIMAL(10,2) NOT NULL,
    FixedCharge DECIMAL(10,2) NOT NULL DEFAULT 150,
    LoadLimit INT NULL,
    TotalAmount DECIMAL(12,2) NOT NULL,
    Status NVARCHAR(20) NOT NULL DEFAULT 'Pending',
    DueDate DATE NOT NULL,
    RecordedAt DATE NOT NULL DEFAULT CAST(GETDATE() AS DATE),
    PaidAt DATETIME2 NULL,
    Notes NVARCHAR(300) NULL
);
GO

-- 14. Payment Transactions
IF OBJECT_ID('dbo.PaymentTransactions', 'U') IS NULL
CREATE TABLE dbo.PaymentTransactions (
    Id NVARCHAR(40) PRIMARY KEY,
    TransactionRef NVARCHAR(80) NOT NULL UNIQUE,
    ReceiptNumber NVARCHAR(60) NOT NULL UNIQUE,
    TxnType NVARCHAR(30) NOT NULL CHECK (TxnType IN ('Rent', 'Deposit', 'Subscription', 'Maintenance', 'Electricity')),
    PropertyId NVARCHAR(40) NOT NULL REFERENCES dbo.Properties(Id),
    CustomerId NVARCHAR(40) NULL REFERENCES dbo.Customers(Id),
    InvoiceId NVARCHAR(40) NULL REFERENCES dbo.RentInvoices(Id),
    ElectricityBillId NVARCHAR(40) NULL REFERENCES dbo.ElectricityBills(Id),
    PayerName NVARCHAR(150) NOT NULL,
    Amount DECIMAL(12,2) NOT NULL,
    Method NVARCHAR(60) NOT NULL,
    Status NVARCHAR(20) NOT NULL DEFAULT 'Paid',
    PaidAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    Notes NVARCHAR(300) NULL
);
GO

-- 15. Maintenance, Complaints, Visitors, Announcements, Notifications, AuditLogs
IF OBJECT_ID('dbo.MaintenanceRequests', 'U') IS NULL
CREATE TABLE dbo.MaintenanceRequests (
    Id NVARCHAR(40) PRIMARY KEY,
    TicketNumber NVARCHAR(50) NOT NULL UNIQUE,
    PropertyId NVARCHAR(40) NOT NULL REFERENCES dbo.Properties(Id),
    UnitId NVARCHAR(40) NOT NULL REFERENCES dbo.RoomUnits(Id),
    CustomerId NVARCHAR(40) NOT NULL REFERENCES dbo.Customers(Id),
    Title NVARCHAR(180) NOT NULL,
    Category NVARCHAR(60) NOT NULL,
    Description NVARCHAR(MAX) NOT NULL,
    Priority NVARCHAR(20) NOT NULL DEFAULT 'Medium',
    Status NVARCHAR(30) NOT NULL DEFAULT 'Open',
    AssignedTechnician NVARCHAR(120) NULL,
    EstimatedCost DECIMAL(12,2) NULL,
    ResolutionNotes NVARCHAR(500) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

IF OBJECT_ID('dbo.Complaints', 'U') IS NULL
CREATE TABLE dbo.Complaints (
    Id NVARCHAR(40) PRIMARY KEY,
    ComplaintNumber NVARCHAR(50) NOT NULL UNIQUE,
    PropertyId NVARCHAR(40) NOT NULL REFERENCES dbo.Properties(Id),
    UnitId NVARCHAR(40) NULL REFERENCES dbo.RoomUnits(Id),
    CustomerId NVARCHAR(40) NOT NULL REFERENCES dbo.Customers(Id),
    Subject NVARCHAR(180) NOT NULL,
    Category NVARCHAR(60) NOT NULL,
    Description NVARCHAR(MAX) NOT NULL,
    Priority NVARCHAR(20) NOT NULL DEFAULT 'Medium',
    Status NVARCHAR(30) NOT NULL DEFAULT 'Open',
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

IF OBJECT_ID('dbo.Visitors', 'U') IS NULL
CREATE TABLE dbo.Visitors (
    Id NVARCHAR(40) PRIMARY KEY,
    PropertyId NVARCHAR(40) NOT NULL REFERENCES dbo.Properties(Id),
    CustomerId NVARCHAR(40) NULL REFERENCES dbo.Customers(Id),
    UnitId NVARCHAR(40) NULL REFERENCES dbo.RoomUnits(Id),
    VisitorName NVARCHAR(150) NOT NULL,
    Phone NVARCHAR(30) NOT NULL,
    Purpose NVARCHAR(200) NOT NULL,
    VehicleNumber NVARCHAR(40) NULL,
    ExpectedDate DATE NOT NULL,
    CheckInTime DATETIME2 NULL,
    CheckOutTime DATETIME2 NULL,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Expected',
    PassCode NVARCHAR(20) NOT NULL
);
GO

IF OBJECT_ID('dbo.Announcements', 'U') IS NULL
CREATE TABLE dbo.Announcements (
    Id NVARCHAR(40) PRIMARY KEY,
    PropertyId NVARCHAR(40) NOT NULL, -- 'ALL' or PropertyId
    Title NVARCHAR(180) NOT NULL,
    Content NVARCHAR(MAX) NOT NULL,
    Category NVARCHAR(40) NOT NULL DEFAULT 'General',
    AuthorName NVARCHAR(120) NOT NULL,
    AuthorRole NVARCHAR(20) NOT NULL,
    Status NVARCHAR(20) NOT NULL DEFAULT 'Published',
    Pinned BIT NOT NULL DEFAULT 0,
    PublishedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

IF OBJECT_ID('dbo.AuditLogs', 'U') IS NULL
CREATE TABLE dbo.AuditLogs (
    Id NVARCHAR(40) PRIMARY KEY,
    ActorName NVARCHAR(120) NOT NULL,
    ActorRole NVARCHAR(20) NOT NULL,
    Action NVARCHAR(180) NOT NULL,
    Module NVARCHAR(80) NOT NULL,
    Target NVARCHAR(200) NOT NULL,
    IpAddress NVARCHAR(50) NOT NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- ============================================================
-- Seed Default Settings & Property Types
-- ============================================================
IF NOT EXISTS (SELECT 1 FROM dbo.SystemSettings WHERE Id = 1)
INSERT INTO dbo.SystemSettings (Id, PlatformName, SupportEmail, SupportPhone, ElectricityRatePerUnit, ElectricityLoadLimit)
VALUES (1, 'PropMaster SaaS', 'support@propmaster.demo', '+91 80 4568 9000', 8.00, 300);
GO

IF NOT EXISTS (SELECT 1 FROM dbo.PropertyTypes WHERE Code = 'PG')
INSERT INTO dbo.PropertyTypes (Code, Name, SupportsBeds, SupportsMaintenanceCharges) VALUES
('PG', 'Paying Guest (PG)', 1, 0),
('HOSTEL', 'Student / Working Hostel', 1, 0),
('APARTMENT', 'Apartment / Residential Flat', 0, 1),
('GATED_COMMUNITY', 'Gated Community / Villa', 0, 1),
('COLIVING', 'Co-Living Space', 1, 0),
('COMMERCIAL', 'Commercial / Retail', 0, 1),
('OFFICE', 'Office / Coworking', 0, 1);
GO
