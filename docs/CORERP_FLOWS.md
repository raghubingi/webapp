# CorERP — Complete Start-to-End Operational Flows (Company Admin & All Departments)

**Application URL:** `https://corerp.cortracker360.com/#/login` (Interactive Tour: `#/tour`)

### Demo Logins (Password for all department roles: `ChangeMe@123`)
| Role | Person | Department | Login Email |
| :--- | :--- | :--- | :--- |
| **Company Admin** | Arvind Rao | Management | `arvind@interiondesign.in` |
| **Sales Executive** | Sneha Kapoor | Sales | `sneha@interiondesign.in` |
| **Manager** | Vivek Sharma | Management | `vivek@interiondesign.in` |
| **Project Manager** | Karthik Iyer | Projects | `karthik@interiondesign.in` |
| **Purchase Officer** | Imran Khan | Purchase | `imran@interiondesign.in` |
| **Finance User** | Lakshmi Nair | Finance | `lakshmi@interiondesign.in` |
| **HR User** | Meera Joshi | HR | `meera@interiondesign.in` |
| **Store Keeper** | Ramesh Gupta | Stores | `ramesh@interiondesign.in` |
| **Production Supervisor** | Suresh Babu | Production | `suresh@interiondesign.in` |
| **QC Inspector** | Anita Desai | Quality | `anita@interiondesign.in` |
| **Maintenance Engineer** | Prakash Rao | Maintenance | `prakash@interiondesign.in` |

---

## PART 1: All 9 End-to-End Business Flows (Starting from Company Admin)

### Flow 0: Company Admin One-Time Setup (Starting Point)
**Role:** Company Admin (`arvind@interiondesign.in`)
1. **Create Users & Roles** — `Administration › People & Access › Users` → **Add user** (assign role + department; each user links to an employee record; roles control which menus/buttons they see).
2. **Configure Roles & Approval Rules** —
   - `Administration › People & Access › Roles & Permissions` (tick view/create/edit/approve/post/export per module).
   - `Administration › Workflow › Approval Policies` (who approves discounts, POs, supplier payments > ₹50,000, leave, expenses).
3. **Connect Lead & Communication Channels** —
   - `CRM & Sales › Leads Inbox` (demo mode) or `Administration › Integrations` (live keys for Meta Ads, Google Ads, Exotel/Twilio click-to-call, WhatsApp Cloud API, Email).
   - Auto-rules: round-robin lead assignment, 15-min call task, missed-call callback, idle escalation.
4. **Add Products & Services Catalog** — `Inventory › Products & Services` → **New** (define items you **sell** like modular kitchens/wardrobes/design fee and raw materials you **buy** like plywood, laminates, hinges, with unit, GST, sale & cost price).
5. **Load Project Phase Templates** — `Projects › Setup › Phase Templates` → **Load standard phases for my industry** (9 phases + 4 billing milestones: 10% / 40% / 40% / 10%).

### Flow 1: Lead-to-Sales Order (CRM & Approvals)
**Roles:** Automated Webhook → Sales Executive (`sneha@interiondesign.in`) → Manager (`vivek@interiondesign.in`) → Customer
1. **Lead Capture:** Lead arrives automatically from Meta/Google Ads/WhatsApp/Calls into `CRM & Sales › Leads Inbox` (auto-assigned round-robin to Sales Executive + WhatsApp welcome sent + 15-min call task created).
2. **Call & Qualify:** Sales Executive opens `Home › My Tasks` → `CRM & Sales › Leads › [Lead]` → clicks **Call now** (click-to-call logs recording; answered call closes task & moves lead to **Working**).
3. **Site Visit:** Clicks **Book site visit** (date, time, site address → calendar + reminder).
4. **Convert to Customer & Opportunity:** One-click conversion → `CRM & Sales › Pipeline › Opportunity` → **Create quotation**.
5. **Quotation & Discount Approval:** `CRM & Sales › Quotations` → add lines, discount, GST → **Submit**. If discount exceeds policy (e.g., 12%), status becomes **Pending Approval** and routes to **Manager**.
6. **Manager Approval:** Manager opens `My Workspace › My Approvals` → clicks **Approve** (or Reject with reason; logged in audit trail).
7. **Send to Customer & Acceptance:** Sales Executive clicks **Send on WhatsApp** / Email / PDF → status moves to **Sent**. Customer opens secure link (no login needed) and clicks **Accept**.
8. **Convert to Sales Order:** Sales Executive clicks **Convert to sales order** → confirmed in `CRM & Sales › Sales Orders`. This single Sales Order drives **Projects, Purchases, Production, and Billing**.

### Flow 2: Sales Order → Project Execution & Milestone Billing
**Role:** Project Manager (`karthik@interiondesign.in`)
1. **Create Project:** Opens `CRM & Sales › Sales Orders` → clicks **Create project** (auto-loads the 9 phases & 10/40/40/10 payment milestones; budget = order value).
2. **Track Phases & Timeline:** `Projects › Delivery › Project Workspace` (Kanban board) and `Project Workspace › Gantt` (red bars flag delays).
3. **Start Project:** `Projects › Projects` → **Start project** (`Planning → Active`).
4. **Complete & Bill Milestone:** `Projects › Milestones` → **Mark done** → in `Projects › Projects` click **Bill unbilled time & milestones** → auto-generates a **Draft Invoice** for Finance.

### Flow 3: Purchase-to-Stock Acceptance (Procurement & Stores — Where Stock Is Accepted)
**Roles:** Purchase Officer (`imran@interiondesign.in`) → Manager (if over limit) → Store Keeper (`ramesh@interiondesign.in`)
1. **Create Purchase Order (PO):** `Purchases › Purchase Orders` → select materials → **Submit** (Manager approves if over limit) → **Send on WhatsApp** to supplier.
2. **Receive Goods (Create GRN):** **Store Keeper** opens `Purchases › Purchase Orders` → clicks **Receive goods (create GRN)** → checks received qty vs PO qty.
3. **Post GRN (Stock In):** **Store Keeper** opens `Purchases › Goods Receipts` → clicks **Post receipt (stock in)** → adds stock to Factory Store at average cost + books **GRNI** in Accounts.
4. **Verify Stock Balances:** `Inventory › Stock › Stock Balances` (live stock by warehouse, Stock Ledger, Reorder Levels, Transfers, Counts, Adjustments).

### Flow 4: Factory Production → Quality Control → Site Dispatch
**Roles:** Production Supervisor (`suresh@interiondesign.in`) → QC Inspector (`anita@interiondesign.in`) → Store Keeper (`ramesh@interiondesign.in`)
1. **Work Order Creation:** `Production › Work Orders` (auto-created from Sales Order for BOM items).
2. **Release & Explode BOM:** Click **Release (explode BOM)** → calculates raw material list, reserves stock, and flags shortages before work starts.
3. **Issue Raw Materials (Stock Out):** Click **Issue materials (stock out)** → deducts stock from Factory Store and moves cost to **WIP**.
4. **Record Finished Output:** `Production › Work Orders › Record output` → enters good qty & scrap → finished units enter stock at actual cost + **automatically opens a QC Inspection**.
5. **Quality Control Inspection:** QC Inspector goes to `Quality › Inspections` → **Record result** (Pass / Fail → raises **NCR** & **CAPA**).
6. **Dispatch to Customer Site:** Store Keeper opens `Inventory › Stock › Stock Transfers` → **Factory Warehouse → Site Warehouse** → **Post transfer**.

### Flow 5: Accounts Receivable (Customer Billing & Payment)
**Role:** Finance User (`lakshmi@interiondesign.in`)
1. `Accounts › Receivables › Invoices` → **Post invoice (to ledger)** (auto-posts Customer, Sales, CGST/SGST or IGST).
2. Share via **Print / PDF** or **Send on WhatsApp**.
3. `Accounts › Receivables › Payments Received` → **Post receipt** → `Allocate` → **Allocate to invoice** → Invoice becomes **Paid (balance 0)**.

### Flow 6: Accounts Payable (3-Way Match & Supplier Payment)
**Roles:** Finance User (`lakshmi@interiondesign.in`) → Manager (`vivek@interiondesign.in`)
1. `Purchases › Goods Receipts › Create supplier bill`.
2. `Accounts › Payables › Supplier Bills` → **Three-way match** (`PO = GRN = Supplier Bill`) → **Post bill (to ledger)** (books Input GST; mismatches route to Manager).
3. `Accounts › Payables › Supplier Payments` → Submit for Manager approval (if > ₹50,000) → **Settle payment**.
4. Reports: `Reports › GST Summary`, `Reports › Profit & Loss`, `Reports › Sales Register`.

### Flow 7: HRMS, Self-Service & Payroll
**Roles:** All Employees → Manager (`vivek@interiondesign.in`) → HR User (`meera@interiondesign.in`)
1. `My Workspace › Attendance` (**Punch In / Out**) & `My Workspace › My Leave` (**Submit leave** → Manager approves in `My Approvals`).
2. `HRMS › Payroll › Payroll Runs` → **Run payroll for a month** → **Post to accounts** → employees view payslips under `My Workspace › My Payslips`.

### Flow 8: Equipment Maintenance & After-Sales Service Desk
**Roles:** Maintenance Engineer (`prakash@interiondesign.in`) & Company Admin (`arvind@interiondesign.in`)
1. `Maintenance › Maintenance Orders & Breakdowns` → **Start work (equipment down)** (tracks downtime & issues spares from Inventory) → **Complete (equipment running)**.
2. `Service Desk › Tickets` → assign technician, track SLA, warranty/AMC, close with customer rating.

### Flow 9: Owner / Company Admin Executive Dashboards
- `CRM & Sales › CRM Dashboard`, `Projects › Dashboard`, `Accounts › Dashboard`.

---

## PART 2: Complete Stock / Inventory Flow (From Adding Stock to Final End)

```mermaid
flowchart TD
    A["1. Create Product/Material\n(Inventory › Products & Services)"] --> B{"2. How Stock Enters"}
    B -->|"Way A: Purchase"| C["Purchase Order (PO)\n(Purchase Officer)"]
    C --> D["Receive Goods → Create GRN\n(Store Keeper)"]
    D --> E["Post Receipt (Stock In)\nAdds to Warehouse + Books GRNI"]
    B -->|"Way B: Direct / Opening"| F["Stock Adjustment / Count\n(Store Keeper / Admin)"]
    E --> G["3. Live Stock in Warehouse\n(Inventory › Stock › Stock Balances)"]
    F --> G

    G --> H["Path 1: Factory Production\nWork Order → Explode BOM → Issue Materials (Stock Out)"]
    G --> I["Path 2: Site / Warehouse Transfer\nFactory Store → Site Warehouse (Post Transfer)"]
    G --> J["Path 3: Maintenance Spares\nBreakdown Order → Issue Spare Parts"]
    G --> K["Path 4: Direct Sales Delivery\nSales Order → Delivery → Stock Out"]

    H --> L["Record Finished Output\nFinished Goods Stock In + Auto QC"]
    L --> M["QC Inspection\nPass → Ready | Fail → NCR/CAPA"]
    M --> I

    E --> N["Finance: Create Supplier Bill from GRN\n3-Way Match (PO = GRN = Bill) → Pay Supplier"]
    I --> O["Project Handover / Milestone Billed\nFinance Posts GST Invoice → Customer Pays"]
    K --> O
    G -.->|"Hits Reorder Level"| C
```

---

## PART 3: Master Connected Flow — Meta/Ad Lead → Stock Check (Available vs Not Available) → Delivery & Payment

```mermaid
flowchart TD
    L1["1. Lead Arrives\nMeta (FB/IG) / Google Ads /\nWhatsApp / Phone Call"] --> L2["Leads Inbox (Auto-Automation)\n• Round-robin owner assigned\n• WhatsApp welcome auto-sent\n• 15-min call task created"]
    L2 --> L3["Sales Executive Calls\n(Click-to-Call Exotel/Twilio)\nMissed call → Auto callback\nIdle lead → Auto escalated"]
    L3 --> L4["Book Site Visit → Convert to\nCustomer & Opportunity"]
    L4 --> L5["Create Quotation + GST\n(Discount > limit → Manager Approval)"]
    L5 --> L6["Send Quotation on WhatsApp\nCustomer clicks 'Accept' on link"]
    L6 --> L7["Convert to Sales Order\n(Drives Project + Production + Billing)"]

    L7 --> S1["Production Supervisor Opens Work Order\nClicks 'Release (Explode BOM)'"]
    S1 --> S2{"Is Material / Product\nAvailable in Stock?"}

    S2 -->|"NO: New Item Not in Catalog"| P0["Admin adds item in\nInventory › Products & Services"]
    P0 --> P1
    S2 -->|"NO: Out of Stock / Shortage"| P1["Shortage Flagged Before Work Starts\nPurchase Officer creates PO\n(Manager approves if over limit)"]
    P1 --> P2["PO Sent to Supplier on WhatsApp\nMaterial Arrives at Factory"]
    P2 --> P3["Store Keeper Accepts Stock\nReceive Goods (GRN) → Post Receipt (Stock In)"]
    P3 --> S3

    S2 -->|"YES: Stock Available"| S3["Production Supervisor:\nIssue Materials (Stock Out) → WIP"]
    S3 --> S4["Manufacture & Record Output\n(Finished Goods Stock In + Auto QC)"]
    S4 --> S5["QC Inspector: Pass / Fail\n(Fail → NCR + CAPA)"]
    S5 --> S6["Store Keeper: Stock Transfer\nFactory Store → Customer Site Warehouse"]
    S6 --> S7["Project Milestone Done → Draft Invoice\nFinance Posts GST Invoice → Customer Pays"]
    P3 --> F1["Finance: Create Supplier Bill from GRN\n3-Way Match (PO=GRN=Bill) → Pay Supplier"]
```

### Quick Reference: Who Handles What When Stock Is Missing
| Situation | Who Acts | Exact Screen & Button |
| :--- | :--- | :--- |
| Item not in catalog | **Company Admin** | `Inventory › Products & Services` → **New** |
| Shortage spotted on order | **Production Supervisor** | `Production › Work Orders` → **Release (explode BOM)** |
| Order missing stock | **Purchase Officer** | `Purchases › Purchase Orders` → **Submit** & **Send on WhatsApp** |
| Approve high-value PO / payment | **Manager** | `My Workspace › My Approvals` → **Approve** |
| Accept incoming stock | **Store Keeper** | `Purchase Orders` → **Receive goods (create GRN)** → `Goods Receipts` → **Post receipt (stock in)** |
| Issue stock & finish job | **Production Supervisor** | `Work Orders` → **Issue materials (stock out)** → **Record output** |
| Pass quality check | **QC Inspector** | `Quality › Inspections` → **Record result** |
| Send to customer site | **Store Keeper** | `Inventory › Stock › Stock Transfers` → **Post transfer** |
| Match & pay supplier | **Finance User** | `Supplier Bills` → **Three-way match** → `Supplier Payments` → **Settle payment** |
