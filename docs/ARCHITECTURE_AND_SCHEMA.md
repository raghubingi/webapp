# PropMaster SaaS — Complete Architecture, Folder Structure, Flow & Backend SQL Server Schema

This document provides the complete end-to-end technical blueprint for **PropMaster SaaS**:
1. Frontend Modular Folder Structure (Phase 1 — Implemented)
2. Cross-Role Application & Data Flow
3. Backend `.NET 8 Web API` Clean Architecture Folder Structure (Phase 2 Blueprint)
4. Complete `SQL Server` Relational Database Schema (DDL + ERD)
5. REST API Endpoint Contract & Migration Guide

---

## 1. Frontend Folder Structure (`d:\WEBAPP\src`)

```text
src/
├── components/
│   ├── cards/
│   │   └── StatCard.tsx               # Animated KPI StatCard & SectionCard
│   ├── common/
│   │   ├── AnimatedPage.tsx           # Framer Motion page transition wrapper
│   │   ├── Button.tsx                 # Unified design system Button variants
│   │   ├── Input.tsx                  # Input, Select, Textarea, FormField
│   │   ├── PageHeader.tsx             # Breadcrumbs, Page Title, Primary Actions
│   │   ├── SharedRolePages.tsx        # Notifications & Profile Settings (shared)
│   │   └── StatusBadge.tsx            # Semantic StatusBadge & PropertyTypeBadge
│   ├── layout/
│   │   ├── AppShell.tsx               # Unified SaaS Sidebar + Topbar + Role Switcher
│   │   └── navConfig.ts               # Role-specific menu definitions
│   ├── modals/
│   │   ├── Modal.tsx                  # Animated Modal & ConfirmDialog
│   │   └── ReceiptModal.tsx           # Printable/Downloadable Demo Receipt
│   └── tables/
│       └── DataTable.tsx              # Search, Sort, Filter, Pagination DataTable
├── features/
│   └── authentication/
│       └── AuthPages.tsx              # Login, Register, Forgot/Reset, Demo Roles, 403, Session Expired
├── layouts/
│   ├── PublicLayout/index.tsx         # Marketing Website Shell
│   ├── AdminLayout/index.tsx          # Super Admin Shell (wraps AppShell)
│   ├── ManagerLayout/index.tsx        # Manager Shell (wraps AppShell)
│   └── CustomerLayout/index.tsx       # Customer Shell (wraps AppShell)
├── pages/
│   ├── public/
│   │   ├── LandingPage.tsx            # Full SaaS Landing Page
│   │   └── PublicPages.tsx            # About, Features, Property Types, Pricing, Contact
│   ├── super-admin/
│   │   ├── AdminDashboard.tsx
│   │   ├── AdminPropertiesPage.tsx    # CRUD + Approve/Reject/Suspend + 7-Tab Details
│   │   ├── AdminPropertyTypesPage.tsx
│   │   ├── AdminManagersPage.tsx      # CRUD + Bidirectional Property Assignment
│   │   ├── AdminCustomersPage.tsx
│   │   ├── AdminSubscriptionsPage.tsx # Plans + Active/Expiring Subscriptions
│   │   ├── AdminFinancePage.tsx       # Payments, Transactions, Demo Refunds
│   │   └── AdminOperationsPage.tsx    # Complaints, 6-Tab Reports, Audit Logs, Settings
│   ├── manager/
│   │   ├── ManagerDashboard.tsx
│   │   ├── ManagerStructurePages.tsx  # Properties, Buildings, Floors, Rooms/Flats, Beds
│   │   ├── ManagerTenantsPages.tsx    # Customers, Tenant Onboarding, Bookings
│   │   ├── ManagerFinancePages.tsx    # Rent Management, Payment Collection
│   │   └── ManagerOperationsPages.tsx # Maintenance, Complaints, Visitors, Announcements, Reports
│   └── customer/
│       ├── CustomerDashboard.tsx
│       ├── CustomerPropertyPages.tsx  # My Property, My Room/Flat, My Documents
│       ├── CustomerBillingPages.tsx   # Rent Details, Simulated Pay Rent, History
│       └── CustomerSupportPages.tsx   # Maintenance, Complaints, Visitors, Announcements
├── routes/
│   ├── AppRouter.tsx                  # Complete RBAC route tree
│   └── ProtectedRoute.tsx             # Role guard (redirects unauthorized access to /access-denied)
├── services/
│   ├── api/interfaces.ts              # Typed service contracts for Phase 2 .NET Web API
│   └── mock/seedData.ts               # Interconnected 7-property-type seed dataset
├── store/
│   ├── useAuthStore.ts                # Simulated Auth & RBAC session (localStorage)
│   ├── useAppStore.ts                 # Domain state & cross-role sync (localStorage)
│   └── useThemeStore.ts               # Light/Dark mode persistence
├── styles/globals.css                 # Design system CSS variables & Tailwind layers
├── types/index.ts                     # Strict TypeScript domain interfaces
└── utils/
    ├── cn.ts
    ├── formatters.ts                  # INR currency, dates, IDs, CSV export
    └── propertyTypeConfig.ts          # Dynamic 7-vertical Property Type Rules Engine
```

---

## 2. End-to-End Application & Cross-Role Flow

```mermaid
flowchart LR
    subgraph Client["React + TypeScript SPA (Unified Design System)"]
        PUB["Public Site & Auth"]
        SA["Super Admin Portal"]
        MGR["Manager Portal (Assigned Props)"]
        CUST["Customer Portal (Own Unit)"]
    end

    subgraph State["Phase 1: Zustand + localStorage | Phase 2: .NET 8 Web API"]
        STORE["AppStore / API Client"]
    end

    subgraph Events["Real-Time Cross-Role Synchronization"]
        E1["Customer pays rent → Balance drops + Receipt generated + Manager/Admin revenue updates"]
        E2["Customer raises Complaint/Maintenance → Manager & Admin alerted immediately"]
        E3["Manager updates Ticket/Complaint → Customer sees live status + Notification"]
        E4["Manager onboards Tenant → Room/Bed occupancy updates automatically"]
        E5["Super Admin approves Property / assigns Manager → Manager portal reflects immediately"]
    end

    PUB --> STORE
    SA <--> STORE
    MGR <--> STORE
    CUST <--> STORE
    STORE --- Events
```

---

## 3. Phase 2 Backend Architecture (`.NET 8 Web API` Clean Architecture)

```text
PropMaster.Backend/
├── PropMaster.Domain/
│   ├── Entities/                      # Property, Building, Floor, Unit, Bed, User, Tenant, Invoice, Payment...
│   ├── Enums/                         # UserRole, PropertyTypeCode, OccupancyStatus, PaymentStatus...
│   └── Common/BaseEntity.cs           # Id, CreatedAt, UpdatedAt, IsDeleted
├── PropMaster.Application/
│   ├── Interfaces/                    # IPropertyService, IUnitService, IBillingService, IPaymentGateway
│   ├── DTOs/                          # Request/Response records matching src/types/index.ts
│   ├── Validators/                    # FluentValidation rules
│   └── Services/                      # Business logic & cross-role notification triggers
├── PropMaster.Infrastructure/
│   ├── Persistence/
│   │   ├── AppDbContext.cs            # EF Core DbContext (SQL Server)
│   │   ├── Configurations/            # Fluent API entity configs & indexes
│   │   └── Migrations/                # EF Core SQL migrations
│   ├── Identity/                      # JWT Access + Refresh Token Service, PasswordHasher
│   ├── Notifications/                 # Firebase Cloud Messaging (FCM) & SMTP Email
│   ├── Payments/                      # Razorpay / Stripe Gateway Adapter
│   └── Storage/                       # Azure Blob Storage / AWS S3 for KYC & Agreements
└── PropMaster.API/
    ├── Controllers/                   # Auth, Properties, Units, Tenants, Billing, Tickets, Admin
    ├── Middleware/                    # Global Exception Handling, Tenant/Role Scope Filter, Audit Logger
    └── Program.cs                     # DI, JWT Bearer Auth, RBAC Policies, Swagger, CORS
```

---

## 4. Complete SQL Server Database Schema (ERD + DDL)

```mermaid
erDiagram
    Users ||--o{ ManagerPropertyAssignments : "assigned"
    Properties ||--o{ ManagerPropertyAssignments : "managed_by"
    PropertyTypes ||--o{ Properties : "categorizes"
    Properties ||--o{ Buildings : "contains"
    Buildings ||--o{ Floors : "contains"
    Floors ||--o{ RoomUnits : "contains"
    RoomUnits ||--o{ Beds : "has_beds_for_PG_Hostel"
    SubscriptionPlans ||--o{ PropertySubscriptions : "defines"
    Properties ||--o{ PropertySubscriptions : "subscribes"
    Properties ||--o{ Customers : "houses"
    RoomUnits ||--o{ Customers : "allocated_to"
    Customers ||--o{ RentInvoices : "billed"
    RentInvoices ||--o{ PaymentTransactions : "settled_by"
    Customers ||--o{ MaintenanceRequests : "raises"
    Customers ||--o{ Complaints : "submits"
    Properties ||--o{ Visitors : "logs"
    Properties ||--o{ Announcements : "publishes"
```

### SQL Server DDL Blueprint (`schema.sql`)

```sql
-- 1. Roles & Users (RBAC)
CREATE TABLE Users (
    Id              UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    FullName        NVARCHAR(150) NOT NULL,
    Email           NVARCHAR(200) NOT NULL UNIQUE,
    Phone           NVARCHAR(30)  NOT NULL,
    PasswordHash    NVARCHAR(500) NOT NULL,
    Role            NVARCHAR(30)  NOT NULL CHECK (Role IN ('SUPER_ADMIN', 'MANAGER', 'CUSTOMER')),
    Status          NVARCHAR(20)  NOT NULL DEFAULT 'Active',
    CreatedAt       DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

-- 2. Dynamic Property Types
CREATE TABLE PropertyTypes (
    Code                       NVARCHAR(30) PRIMARY KEY,
    Name                       NVARCHAR(100) NOT NULL,
    SupportsBeds               BIT NOT NULL DEFAULT 0,
    SupportsLeaseDetails       BIT NOT NULL DEFAULT 0,
    SupportsMaintenanceCharges BIT NOT NULL DEFAULT 0,
    SupportsSharedFacilities   BIT NOT NULL DEFAULT 0,
    IsEnabled                  BIT NOT NULL DEFAULT 1
);

-- 3. Properties
CREATE TABLE Properties (
    Id                   UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    Name                 NVARCHAR(200) NOT NULL,
    PropertyTypeCode     NVARCHAR(30)  NOT NULL FOREIGN KEY REFERENCES PropertyTypes(Code),
    OwnerName            NVARCHAR(150) NOT NULL,
    ContactNumber        NVARCHAR(30)  NOT NULL,
    Email                NVARCHAR(200) NOT NULL,
    Address              NVARCHAR(400) NOT NULL,
    City                 NVARCHAR(100) NOT NULL,
    State                NVARCHAR(100) NOT NULL,
    PinCode              NVARCHAR(20)  NOT NULL,
    Status               NVARCHAR(30)  NOT NULL DEFAULT 'Pending Approval',
    MonthlyRevenueTarget DECIMAL(18,2) NOT NULL DEFAULT 0,
    CreatedAt            DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

-- 4. Manager <-> Property Mapping (Many-to-Many)
CREATE TABLE ManagerPropertyAssignments (
    ManagerUserId UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Users(Id),
    PropertyId    UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Properties(Id),
    AssignedAt    DATETIME2        NOT NULL DEFAULT SYSUTCDATETIME(),
    PRIMARY KEY (ManagerUserId, PropertyId)
);

-- 5. Buildings, Floors, Units, Beds
CREATE TABLE Buildings (
    Id          UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    PropertyId  UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Properties(Id),
    Name        NVARCHAR(150) NOT NULL,
    Code        NVARCHAR(30)  NOT NULL,
    TotalFloors INT           NOT NULL DEFAULT 1,
    Status      NVARCHAR(20)  NOT NULL DEFAULT 'Active'
);

CREATE TABLE Floors (
    Id          UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    BuildingId  UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Buildings(Id),
    FloorNumber INT           NOT NULL,
    Name        NVARCHAR(80)  NOT NULL,
    Status      NVARCHAR(20)  NOT NULL DEFAULT 'Active'
);

CREATE TABLE RoomUnits (
    Id                UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    PropertyId        UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Properties(Id),
    BuildingId        UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Buildings(Id),
    FloorId           UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Floors(Id),
    UnitNumber        NVARCHAR(50)  NOT NULL,
    Category          NVARCHAR(100) NOT NULL,
    AreaSqFt          INT           NOT NULL DEFAULT 0,
    MonthlyRent       DECIMAL(18,2) NOT NULL,
    DepositAmount     DECIMAL(18,2) NOT NULL DEFAULT 0,
    MaintenanceCharge DECIMAL(18,2) NULL,
    OccupancyStatus   NVARCHAR(30)  NOT NULL DEFAULT 'Available'
);

CREATE TABLE Beds (
    Id          UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    UnitId      UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES RoomUnits(Id),
    BedNumber   NVARCHAR(30)  NOT NULL,
    MonthlyRent DECIMAL(18,2) NOT NULL,
    Status      NVARCHAR(20)  NOT NULL DEFAULT 'Available'
);

-- 6. Customers (Tenants / Residents)
CREATE TABLE Customers (
    Id                 UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    UserId             UNIQUEIDENTIFIER NULL FOREIGN KEY REFERENCES Users(Id),
    PropertyId         UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Properties(Id),
    UnitId             UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES RoomUnits(Id),
    BedId              UNIQUEIDENTIFIER NULL FOREIGN KEY REFERENCES Beds(Id),
    FullName           NVARCHAR(150) NOT NULL,
    Phone              NVARCHAR(30)  NOT NULL,
    Email              NVARCHAR(200) NOT NULL,
    IdDocumentType     NVARCHAR(50)  NOT NULL,
    IdDocumentNumber   NVARCHAR(100) NOT NULL,
    IdDocumentBlobUrl  NVARCHAR(500) NULL,
    MoveInDate         DATE          NOT NULL,
    MoveOutDate        DATE          NULL,
    AgreementStartDate DATE          NOT NULL,
    AgreementEndDate   DATE          NOT NULL,
    Deposit            DECIMAL(18,2) NOT NULL,
    MonthlyRent        DECIMAL(18,2) NOT NULL,
    OutstandingBalance DECIMAL(18,2) NOT NULL DEFAULT 0,
    Status             NVARCHAR(30)  NOT NULL DEFAULT 'Active'
);

-- 7. Subscriptions, Rent Invoices & Payment Transactions
CREATE TABLE SubscriptionPlans (
    Id            UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    Name          NVARCHAR(100) NOT NULL,
    Code          NVARCHAR(30)  NOT NULL UNIQUE,
    PriceMonthly  DECIMAL(18,2) NOT NULL,
    PriceYearly   DECIMAL(18,2) NOT NULL,
    MaxProperties INT           NOT NULL,
    MaxUnits      INT           NOT NULL,
    MaxManagers   INT           NOT NULL,
    Status        NVARCHAR(20)  NOT NULL DEFAULT 'Active'
);

CREATE TABLE PropertySubscriptions (
    Id           UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    PropertyId   UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Properties(Id),
    PlanId       UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES SubscriptionPlans(Id),
    BillingCycle NVARCHAR(20)  NOT NULL,
    Amount       DECIMAL(18,2) NOT NULL,
    StartDate    DATE          NOT NULL,
    EndDate      DATE          NOT NULL,
    AutoRenew    BIT           NOT NULL DEFAULT 1,
    Status       NVARCHAR(30)  NOT NULL
);

CREATE TABLE RentInvoices (
    Id                UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    InvoiceNumber     NVARCHAR(50)  NOT NULL UNIQUE,
    CustomerId        UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Customers(Id),
    PropertyId        UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Properties(Id),
    BillingMonth      NVARCHAR(30)  NOT NULL,
    RentAmount        DECIMAL(18,2) NOT NULL,
    MaintenanceAmount DECIMAL(18,2) NOT NULL DEFAULT 0,
    LateFee           DECIMAL(18,2) NOT NULL DEFAULT 0,
    TotalAmount       DECIMAL(18,2) NOT NULL,
    PaidAmount        DECIMAL(18,2) NOT NULL DEFAULT 0,
    DueDate           DATE          NOT NULL,
    Status            NVARCHAR(20)  NOT NULL DEFAULT 'Pending'
);

CREATE TABLE PaymentTransactions (
    Id             UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TransactionRef NVARCHAR(100) NOT NULL UNIQUE,
    ReceiptNumber  NVARCHAR(60)  NOT NULL UNIQUE,
    PaymentType    NVARCHAR(30)  NOT NULL,
    PropertyId     UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Properties(Id),
    CustomerId     UNIQUEIDENTIFIER NULL FOREIGN KEY REFERENCES Customers(Id),
    InvoiceId      UNIQUEIDENTIFIER NULL FOREIGN KEY REFERENCES RentInvoices(Id),
    Amount         DECIMAL(18,2) NOT NULL,
    PaymentMethod  NVARCHAR(50)  NOT NULL,
    Status         NVARCHAR(20)  NOT NULL,
    PaidAt         DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

-- 8. Maintenance, Complaints, Visitors, Announcements & Audit Logs
CREATE TABLE MaintenanceRequests (
    Id                 UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TicketNumber       NVARCHAR(50)  NOT NULL UNIQUE,
    PropertyId         UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Properties(Id),
    UnitId             UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES RoomUnits(Id),
    CustomerId         UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Customers(Id),
    Title              NVARCHAR(200) NOT NULL,
    Category           NVARCHAR(60)  NOT NULL,
    Description        NVARCHAR(MAX) NOT NULL,
    Priority           NVARCHAR(20)  NOT NULL,
    Status             NVARCHAR(30)  NOT NULL DEFAULT 'Open',
    AssignedTechnician NVARCHAR(150) NULL,
    CreatedAt          DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt          DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE Complaints (
    Id              UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    ComplaintNumber NVARCHAR(50)  NOT NULL UNIQUE,
    PropertyId      UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Properties(Id),
    CustomerId      UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Customers(Id),
    Subject         NVARCHAR(200) NOT NULL,
    Category        NVARCHAR(60)  NOT NULL,
    Description     NVARCHAR(MAX) NOT NULL,
    Priority        NVARCHAR(20)  NOT NULL,
    Status          NVARCHAR(30)  NOT NULL DEFAULT 'Open',
    CreatedAt       DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt       DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE Visitors (
    Id            UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    PropertyId    UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Properties(Id),
    CustomerId    UNIQUEIDENTIFIER NULL FOREIGN KEY REFERENCES Customers(Id),
    VisitorName   NVARCHAR(150) NOT NULL,
    Phone         NVARCHAR(30)  NOT NULL,
    Purpose       NVARCHAR(150) NOT NULL,
    VehicleNumber NVARCHAR(40)  NULL,
    PassCode      NVARCHAR(20)  NOT NULL,
    ExpectedDate  DATE          NOT NULL,
    CheckInTime   DATETIME2     NULL,
    CheckOutTime  DATETIME2     NULL,
    Status        NVARCHAR(20)  NOT NULL
);

CREATE TABLE Announcements (
    Id          UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    PropertyId  UNIQUEIDENTIFIER NULL FOREIGN KEY REFERENCES Properties(Id),
    Title       NVARCHAR(200) NOT NULL,
    Content     NVARCHAR(MAX) NOT NULL,
    Category    NVARCHAR(40)  NOT NULL,
    AuthorId    UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Users(Id),
    Status      NVARCHAR(20)  NOT NULL DEFAULT 'Published',
    PublishedAt DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);

CREATE TABLE AuditLogs (
    Id        UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    ActorId   UNIQUEIDENTIFIER NOT NULL FOREIGN KEY REFERENCES Users(Id),
    ActorRole NVARCHAR(30)  NOT NULL,
    Module    NVARCHAR(60)  NOT NULL,
    Action    NVARCHAR(120) NOT NULL,
    Target    NVARCHAR(250) NOT NULL,
    IpAddress NVARCHAR(50)  NULL,
    Timestamp DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
);
```

---

## 5. REST API Integration Map (`.NET 8 Web API`)

| Module | Endpoint | Roles Allowed |
| :--- | :--- | :--- |
| Auth | `POST /api/v1/auth/login`, `/register`, `/refresh` | Public |
| Properties | `GET/POST/PUT/DELETE /api/v1/properties`, `PATCH /api/v1/properties/{id}/status` | `SUPER_ADMIN`, `MANAGER` (scoped GET) |
| Structure | `GET/POST/PUT /api/v1/buildings`, `/floors`, `/units`, `/beds` | `MANAGER` (assigned properties) |
| Tenants | `GET/POST /api/v1/customers`, `POST /api/v1/customers/{id}/move-out` | `SUPER_ADMIN`, `MANAGER` |
| Billing | `GET /api/v1/invoices`, `POST /api/v1/payments/checkout`, `GET /api/v1/transactions` | All (role-scoped) |
| Maintenance & Complaints | `GET/POST/PATCH /api/v1/maintenance`, `/api/v1/complaints` | All (role-scoped) |
| Visitors & Notices | `GET/POST/PATCH /api/v1/visitors`, `/api/v1/announcements` | `MANAGER`, `CUSTOMER` |
| Admin Governance | `GET/POST /api/v1/plans`, `/subscriptions`, `/audit-logs`, `/settings` | `SUPER_ADMIN` |
