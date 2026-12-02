import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  Announcement,
  AppNotification,
  AuditLog,
  Booking,
  Building,
  Complaint,
  ComplaintStatus,
  CustomerRecord,
  ElectricityBill,
  Floor,
  MaintenanceRequest,
  ManagerRecord,
  PaymentTransaction,
  PriorityLevel,
  Property,
  PropertyStatus,
  PropertySubscription,
  PropertyTypeCode,
  PropertyTypeDefinition,
  RentInvoice,
  RoomUnit,
  SubscriptionPlan,
  SystemSettings,
  UserRole,
  VisitorRecord,
  VisitorStatus,
} from '@/types'
import {
  SEED_ANNOUNCEMENTS,
  SEED_AUDIT_LOGS,
  SEED_BOOKINGS,
  SEED_BUILDINGS,
  SEED_COMPLAINTS,
  SEED_CUSTOMERS,
  SEED_ELECTRICITY_BILLS,
  SEED_FLOORS,
  SEED_INVOICES,
  SEED_MAINTENANCE,
  SEED_MANAGERS,
  SEED_NOTIFICATIONS,
  SEED_PROPERTIES,
  SEED_PROPERTY_TYPES,
  SEED_SETTINGS,
  SEED_SUBSCRIPTION_PLANS,
  SEED_SUBSCRIPTIONS,
  SEED_TRANSACTIONS,
  SEED_UNITS,
  SEED_VISITORS,
} from '@/services/mock/seedData'
import {
  DEFAULT_ROLE_PERMISSIONS,
  type ManagedRole,
  type RoleMenuPermissions,
} from '@/components/layout/navConfig'
import { generateId } from '@/utils/formatters'

interface AppState {
  properties: Property[]
  propertyTypes: PropertyTypeDefinition[]
  managers: ManagerRecord[]
  buildings: Building[]
  floors: Floor[]
  units: RoomUnit[]
  customers: CustomerRecord[]
  bookings: Booking[]
  plans: SubscriptionPlan[]
  subscriptions: PropertySubscription[]
  invoices: RentInvoice[]
  electricityBills: ElectricityBill[]
  transactions: PaymentTransaction[]
  maintenance: MaintenanceRequest[]
  complaints: Complaint[]
  visitors: VisitorRecord[]
  announcements: Announcement[]
  notifications: AppNotification[]
  auditLogs: AuditLog[]
  settings: SystemSettings
  rolePermissions: RoleMenuPermissions

  // Audit & Notifications helpers
  addAuditLog: (actorName: string, actorRole: UserRole, action: string, module: string, target: string) => void
  pushNotification: (n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => void
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: (role: UserRole) => void

  // Property CRUD
  addProperty: (payload: Omit<Property, 'id' | 'createdAt' | 'documents'>, actorName?: string) => Property
  updateProperty: (id: string, patch: Partial<Property>, actorName?: string) => void
  updatePropertyStatus: (id: string, status: PropertyStatus, actorName?: string) => void
  deleteProperty: (id: string, actorName?: string) => void
  togglePropertyType: (code: PropertyTypeCode) => void

  // Manager CRUD
  addManager: (payload: Omit<ManagerRecord, 'id' | 'joinedDate' | 'lastActive'>) => ManagerRecord
  updateManager: (id: string, patch: Partial<ManagerRecord>) => void
  assignPropertiesToManager: (managerId: string, propertyIds: string[]) => void

  // Building / Floor / Unit / Bed CRUD
  addBuilding: (payload: Omit<Building, 'id' | 'createdAt'>) => Building
  updateBuilding: (id: string, patch: Partial<Building>) => void
  deleteBuilding: (id: string) => void

  addFloor: (payload: Omit<Floor, 'id'>) => Floor
  updateFloor: (id: string, patch: Partial<Floor>) => void
  deleteFloor: (id: string) => void

  addUnit: (payload: Omit<RoomUnit, 'id'>) => RoomUnit
  updateUnit: (id: string, patch: Partial<RoomUnit>) => void
  deleteUnit: (id: string) => void

  // Customer & Allocation
  addCustomer: (payload: Omit<CustomerRecord, 'id' | 'documents'>) => CustomerRecord
  updateCustomer: (id: string, patch: Partial<CustomerRecord>) => void
  moveOutCustomer: (customerId: string) => void

  // Bookings
  addBooking: (payload: Omit<Booking, 'id' | 'bookingNumber' | 'createdAt'>) => Booking
  updateBookingStatus: (id: string, status: Booking['status']) => void

  // Subscriptions & Plans
  addPlan: (payload: Omit<SubscriptionPlan, 'id'>) => SubscriptionPlan
  updatePlan: (id: string, patch: Partial<SubscriptionPlan>) => void
  renewSubscription: (id: string) => void

  // Payments & Rent Collection (Cross-role synchronized)
  recordPayment: (payload: {
    customerId?: string
    propertyId: string
    invoiceId?: string
    payerName: string
    amount: number
    method: PaymentTransaction['method']
    type: PaymentTransaction['type']
    notes?: string
  }) => PaymentTransaction
  refundTransaction: (id: string) => void
  createRentInvoice: (payload: Omit<RentInvoice, 'id' | 'invoiceNumber' | 'createdAt'>) => RentInvoice

  // Electricity Billing (Cross-role synchronized)
  recordElectricityReading: (payload: {
    propertyId: string
    unitId: string
    meterNumber?: string
    billingMonth: string
    previousReading: number
    currentReading: number
    ratePerUnit?: number
    fixedCharge?: number
    loadLimit?: number
    dueDate: string
    notes?: string
    actorName?: string
    actorRole?: UserRole
  }) => ElectricityBill
  payElectricityBill: (payload: {
    billId: string
    payerName: string
    customerId?: string
    method?: PaymentTransaction['method']
  }) => PaymentTransaction | null

  // Maintenance (Cross-role synchronized)
  createMaintenanceRequest: (payload: Omit<MaintenanceRequest, 'id' | 'ticketNumber' | 'createdAt' | 'updatedAt' | 'status'>) => MaintenanceRequest
  updateMaintenanceRequest: (id: string, patch: Partial<MaintenanceRequest>) => void

  // Complaints (Cross-role synchronized)
  createComplaint: (payload: {
    propertyId: string
    unitId?: string
    customerId: string
    customerName: string
    subject: string
    category: Complaint['category']
    description: string
    priority: PriorityLevel
  }) => Complaint
  updateComplaint: (
    id: string,
    patch: { status?: ComplaintStatus; priority?: PriorityLevel; note?: string; actor: string }
  ) => void

  // Visitors
  addVisitor: (payload: Omit<VisitorRecord, 'id' | 'passCode'>) => VisitorRecord
  updateVisitorStatus: (id: string, status: VisitorStatus) => void

  // Announcements
  addAnnouncement: (payload: Omit<Announcement, 'id' | 'publishedAt'>) => Announcement
  updateAnnouncement: (id: string, patch: Partial<Announcement>) => void
  deleteAnnouncement: (id: string) => void

  // System Settings, Role Permissions & Reset
  updateSettings: (patch: Partial<SystemSettings>) => void
  toggleRolePermission: (role: ManagedRole, routePath: string) => void
  setRoleGroupPermissions: (role: ManagedRole, routePaths: string[], enabled: boolean) => void
  resetRolePermissions: (role?: ManagedRole) => void
  resetDemoData: () => void
}

const initialData = {
  properties: SEED_PROPERTIES,
  propertyTypes: SEED_PROPERTY_TYPES,
  managers: SEED_MANAGERS,
  buildings: SEED_BUILDINGS,
  floors: SEED_FLOORS,
  units: SEED_UNITS,
  customers: SEED_CUSTOMERS,
  bookings: SEED_BOOKINGS,
  plans: SEED_SUBSCRIPTION_PLANS,
  subscriptions: SEED_SUBSCRIPTIONS,
  invoices: SEED_INVOICES,
  electricityBills: SEED_ELECTRICITY_BILLS,
  transactions: SEED_TRANSACTIONS,
  maintenance: SEED_MAINTENANCE,
  complaints: SEED_COMPLAINTS,
  visitors: SEED_VISITORS,
  announcements: SEED_ANNOUNCEMENTS,
  notifications: SEED_NOTIFICATIONS,
  auditLogs: SEED_AUDIT_LOGS,
  settings: SEED_SETTINGS,
  rolePermissions: DEFAULT_ROLE_PERMISSIONS,
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialData,

      addAuditLog: (actorName, actorRole, action, module, target) =>
        set((s) => ({
          auditLogs: [
            {
              id: generateId('AUD'),
              actorName,
              actorRole,
              action,
              module,
              target,
              timestamp: new Date().toISOString(),
              ipAddress: '103.42.19.88',
            },
            ...s.auditLogs,
          ],
        })),

      pushNotification: (n) =>
        set((s) => ({
          notifications: [
            {
              ...n,
              id: generateId('NTF'),
              createdAt: new Date().toISOString(),
              read: false,
            },
            ...s.notifications,
          ],
        })),

      markNotificationRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),

      markAllNotificationsRead: (role) =>
        set((s) => ({
          notifications: s.notifications.map((n) =>
            n.targetRole === role || n.targetRole === 'ALL' ? { ...n, read: true } : n
          ),
        })),

      addProperty: (payload, actorName = 'Vikramaditya Rao') => {
        const newProp: Property = {
          ...payload,
          id: generateId('PROP'),
          createdAt: new Date().toISOString().slice(0, 10),
          documents: [],
        }
        set((s) => ({ properties: [newProp, ...s.properties] }))
        get().addAuditLog(actorName, 'SUPER_ADMIN', 'Created Property', 'Properties', newProp.name)
        return newProp
      },

      updateProperty: (id, patch, actorName = 'Vikramaditya Rao') => {
        set((s) => ({
          properties: s.properties.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        }))
        get().addAuditLog(actorName, 'SUPER_ADMIN', 'Updated Property', 'Properties', patch.name || id)
      },

      updatePropertyStatus: (id, status, actorName = 'Vikramaditya Rao') => {
        const prop = get().properties.find((p) => p.id === id)
        set((s) => ({
          properties: s.properties.map((p) => (p.id === id ? { ...p, status } : p)),
        }))
        get().addAuditLog(actorName, 'SUPER_ADMIN', `Property ${status}`, 'Properties', prop?.name || id)
      },

      deleteProperty: (id, actorName = 'Vikramaditya Rao') => {
        const prop = get().properties.find((p) => p.id === id)
        set((s) => ({ properties: s.properties.filter((p) => p.id !== id) }))
        get().addAuditLog(actorName, 'SUPER_ADMIN', 'Deleted Property', 'Properties', prop?.name || id)
      },

      togglePropertyType: (code) =>
        set((s) => ({
          propertyTypes: s.propertyTypes.map((pt) =>
            pt.code === code ? { ...pt, enabled: !pt.enabled } : pt
          ),
        })),

      addManager: (payload) => {
        const mgr: ManagerRecord = {
          ...payload,
          id: generateId('MGR'),
          joinedDate: new Date().toISOString().slice(0, 10),
          lastActive: new Date().toISOString(),
        }
        set((s) => ({ managers: [mgr, ...s.managers] }))
        get().addAuditLog('Vikramaditya Rao', 'SUPER_ADMIN', 'Created Manager', 'Managers', mgr.name)
        return mgr
      },

      updateManager: (id, patch) =>
        set((s) => ({
          managers: s.managers.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        })),

      assignPropertiesToManager: (managerId, propertyIds) => {
        const mgr = get().managers.find((m) => m.id === managerId)
        set((s) => ({
          managers: s.managers.map((m) =>
            m.id === managerId ? { ...m, assignedPropertyIds: propertyIds } : m
          ),
          properties: s.properties.map((p) => {
            const has = p.assignedManagerIds.includes(managerId)
            const shouldHave = propertyIds.includes(p.id)
            if (shouldHave && !has) {
              return { ...p, assignedManagerIds: [...p.assignedManagerIds, managerId] }
            }
            if (!shouldHave && has) {
              return { ...p, assignedManagerIds: p.assignedManagerIds.filter((id) => id !== managerId) }
            }
            return p
          }),
        }))
        get().addAuditLog('Vikramaditya Rao', 'SUPER_ADMIN', 'Updated Property Assignment', 'Managers', mgr?.name || managerId)
      },

      addBuilding: (payload) => {
        const b: Building = {
          ...payload,
          id: generateId('BLD'),
          createdAt: new Date().toISOString().slice(0, 10),
        }
        set((s) => ({
          buildings: [b, ...s.buildings],
          properties: s.properties.map((p) =>
            p.id === payload.propertyId ? { ...p, totalBuildings: p.totalBuildings + 1 } : p
          ),
        }))
        return b
      },

      updateBuilding: (id, patch) =>
        set((s) => ({
          buildings: s.buildings.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        })),

      deleteBuilding: (id) =>
        set((s) => ({ buildings: s.buildings.filter((b) => b.id !== id) })),

      addFloor: (payload) => {
        const f: Floor = { ...payload, id: generateId('FLR') }
        set((s) => ({ floors: [f, ...s.floors] }))
        return f
      },

      updateFloor: (id, patch) =>
        set((s) => ({
          floors: s.floors.map((f) => (f.id === id ? { ...f, ...patch } : f)),
        })),

      deleteFloor: (id) =>
        set((s) => ({ floors: s.floors.filter((f) => f.id !== id) })),

      addUnit: (payload) => {
        const u: RoomUnit = { ...payload, id: generateId('UNIT') }
        set((s) => ({
          units: [u, ...s.units],
          properties: s.properties.map((p) =>
            p.id === payload.propertyId ? { ...p, totalUnits: p.totalUnits + 1 } : p
          ),
        }))
        return u
      },

      updateUnit: (id, patch) =>
        set((s) => ({
          units: s.units.map((u) => (u.id === id ? { ...u, ...patch } : u)),
        })),

      deleteUnit: (id) =>
        set((s) => ({ units: s.units.filter((u) => u.id !== id) })),

      addCustomer: (payload) => {
        const cust: CustomerRecord = {
          ...payload,
          id: generateId('CUST'),
          documents: payload.idDocumentFileName
            ? [
                {
                  id: generateId('CDOC'),
                  name: payload.idDocumentFileName,
                  category: 'ID Proof',
                  uploadedAt: new Date().toISOString().slice(0, 10),
                  size: '512 KB',
                },
              ]
            : [],
        }

        // Automatically update unit & bed occupancy!
        set((s) => ({
          customers: [cust, ...s.customers],
          units: s.units.map((u) => {
            if (u.id !== payload.unitId) return u
            if (u.beds.length > 0 && payload.bedId) {
              const updatedBeds = u.beds.map((b) =>
                b.id === payload.bedId
                  ? { ...b, status: 'Occupied' as const, customerId: cust.id, customerName: cust.fullName }
                  : b
              )
              const occupiedCount = updatedBeds.filter((b) => b.status === 'Occupied').length
              const nextStatus: RoomUnit['status'] =
                occupiedCount === updatedBeds.length
                  ? 'Occupied'
                  : occupiedCount > 0
                  ? 'Partially Occupied'
                  : 'Available'
              return { ...u, beds: updatedBeds, status: nextStatus }
            }
            return { ...u, status: 'Occupied', customerId: cust.id, customerName: cust.fullName }
          }),
        }))

        get().addAuditLog('Ananya Deshmukh', 'MANAGER', 'Onboarded Customer', 'Customers', cust.fullName)
        return cust
      },

      updateCustomer: (id, patch) =>
        set((s) => ({
          customers: s.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        })),

      moveOutCustomer: (customerId) => {
        const cust = get().customers.find((c) => c.id === customerId)
        if (!cust) return
        set((s) => ({
          customers: s.customers.map((c) =>
            c.id === customerId
              ? { ...c, status: 'Moved Out', moveOutDate: new Date().toISOString().slice(0, 10) }
              : c
          ),
          units: s.units.map((u) => {
            if (u.id !== cust.unitId) return u
            if (u.beds.length > 0 && cust.bedId) {
              const updatedBeds = u.beds.map((b) =>
                b.id === cust.bedId
                  ? { ...b, status: 'Available' as const, customerId: undefined, customerName: undefined }
                  : b
              )
              const occupiedCount = updatedBeds.filter((b) => b.status === 'Occupied').length
              const nextStatus: RoomUnit['status'] =
                occupiedCount === updatedBeds.length
                  ? 'Occupied'
                  : occupiedCount > 0
                  ? 'Partially Occupied'
                  : 'Available'
              return { ...u, beds: updatedBeds, status: nextStatus }
            }
            return { ...u, status: 'Available', customerId: undefined, customerName: undefined }
          }),
        }))
        get().addAuditLog('Ananya Deshmukh', 'MANAGER', 'Processed Move-Out', 'Customers', cust.fullName)
      },

      addBooking: (payload) => {
        const b: Booking = {
          ...payload,
          id: generateId('BKG'),
          bookingNumber: `PM-BK-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
          createdAt: new Date().toISOString().slice(0, 10),
        }
        set((s) => ({ bookings: [b, ...s.bookings] }))
        return b
      },

      updateBookingStatus: (id, status) => {
        const booking = get().bookings.find((b) => b.id === id)
        set((s) => ({
          bookings: s.bookings.map((b) => (b.id === id ? { ...b, status } : b)),
        }))
        if (booking && status === 'Checked In') {
          // Mark unit or bed occupied on check-in
          set((s) => ({
            units: s.units.map((u) => {
              if (u.id !== booking.unitId) return u
              if (u.beds.length > 0 && booking.bedId) {
                const beds = u.beds.map((bed) =>
                  bed.id === booking.bedId
                    ? { ...bed, status: 'Occupied' as const, customerName: booking.customerName }
                    : bed
                )
                const occ = beds.filter((x) => x.status === 'Occupied').length
                return {
                  ...u,
                  beds,
                  status: occ === beds.length ? 'Occupied' : 'Partially Occupied',
                }
              }
              return { ...u, status: 'Occupied', customerName: booking.customerName }
            }),
          }))
        }
      },

      addPlan: (payload) => {
        const plan: SubscriptionPlan = { ...payload, id: generateId('PLAN') }
        set((s) => ({ plans: [...s.plans, plan] }))
        return plan
      },

      updatePlan: (id, patch) =>
        set((s) => ({
          plans: s.plans.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        })),

      renewSubscription: (id) => {
        const sub = get().subscriptions.find((x) => x.id === id)
        if (!sub) return
        const nextEnd = new Date(sub.endDate)
        nextEnd.setFullYear(nextEnd.getFullYear() + 1)
        set((s) => ({
          subscriptions: s.subscriptions.map((x) =>
            x.id === id
              ? { ...x, status: 'Active', endDate: nextEnd.toISOString().slice(0, 10) }
              : x
          ),
        }))
        const prop = get().properties.find((p) => p.id === sub.propertyId)
        get().recordPayment({
          propertyId: sub.propertyId,
          payerName: prop?.ownerName || 'Property Owner',
          amount: sub.amount,
          method: 'Bank Transfer (Demo)',
          type: 'Subscription',
          notes: `Subscription renewal for ${prop?.name || sub.propertyId}`,
        })
      },

      recordPayment: ({ customerId, propertyId, invoiceId, payerName, amount, method, type, notes }) => {
        const txn: PaymentTransaction = {
          id: generateId('TXN'),
          transactionRef: `DEMO-${method.slice(0, 3).toUpperCase()}-${Math.floor(100000 + Math.random() * 899999)}`,
          receiptNumber: `RCPT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
          type,
          propertyId,
          customerId,
          invoiceId,
          payerName,
          amount,
          method,
          status: 'Paid',
          paidAt: new Date().toISOString(),
          notes,
        }

        set((s) => ({
          transactions: [txn, ...s.transactions],
          invoices: invoiceId
            ? s.invoices.map((inv) =>
                inv.id === invoiceId
                  ? {
                      ...inv,
                      paidAmount: Math.min(inv.totalAmount, inv.paidAmount + amount),
                      status: inv.paidAmount + amount >= inv.totalAmount ? 'Paid' : 'Pending',
                    }
                  : inv
              )
            : s.invoices,
          customers: customerId
            ? s.customers.map((c) =>
                c.id === customerId
                  ? { ...c, outstandingBalance: Math.max(0, c.outstandingBalance - amount) }
                  : c
              )
            : s.customers,
        }))

        get().pushNotification({
          targetRole: 'MANAGER',
          title: 'Payment Received',
          message: `${payerName} completed a demo payment of ₹${amount.toLocaleString('en-IN')}.`,
          type: 'success',
          link: '/manager/payments',
        })
        get().addAuditLog(payerName, customerId ? 'CUSTOMER' : 'SUPER_ADMIN', 'Completed Payment', 'Payments', `${txn.receiptNumber} (₹${amount})`)
        return txn
      },

      refundTransaction: (id) =>
        set((s) => ({
          transactions: s.transactions.map((t) => (t.id === id ? { ...t, status: 'Refunded' } : t)),
        })),

      createRentInvoice: (payload) => {
        const inv: RentInvoice = {
          ...payload,
          id: generateId('INV'),
          invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
          createdAt: new Date().toISOString().slice(0, 10),
        }
        set((s) => ({
          invoices: [inv, ...s.invoices],
          customers: s.customers.map((c) =>
            c.id === payload.customerId
              ? { ...c, outstandingBalance: c.outstandingBalance + payload.totalAmount }
              : c
          ),
        }))
        return inv
      },

      createMaintenanceRequest: (payload) => {
        const now = new Date().toISOString()
        const req: MaintenanceRequest = {
          ...payload,
          id: generateId('MNT'),
          ticketNumber: `MNT-${new Date().getFullYear()}-${Math.floor(400 + Math.random() * 599)}`,
          status: 'Open',
          createdAt: now,
          updatedAt: now,
        }
        set((s) => ({ maintenance: [req, ...s.maintenance] }))
        get().pushNotification({
          targetRole: 'MANAGER',
          title: 'New Maintenance Request',
          message: `${req.ticketNumber}: ${req.title} (${req.priority} priority).`,
          type: req.priority === 'Urgent' || req.priority === 'High' ? 'danger' : 'warning',
          link: '/manager/maintenance',
        })
        return req
      },

      updateMaintenanceRequest: (id, patch) => {
        const existing = get().maintenance.find((m) => m.id === id)
        set((s) => ({
          maintenance: s.maintenance.map((m) =>
            m.id === id ? { ...m, ...patch, updatedAt: new Date().toISOString() } : m
          ),
        }))
        if (existing && patch.status) {
          get().pushNotification({
            targetRole: 'CUSTOMER',
            targetUserId: existing.customerId,
            title: 'Maintenance Update',
            message: `Ticket ${existing.ticketNumber} status changed to ${patch.status}.`,
            type: patch.status === 'Resolved' ? 'success' : 'info',
            link: '/customer/maintenance',
          })
        }
      },

      createComplaint: ({ propertyId, unitId, customerId, customerName, subject, category, description, priority }) => {
        const now = new Date().toISOString()
        const cmp: Complaint = {
          id: generateId('CMP'),
          complaintNumber: `CMP-${new Date().getFullYear()}-${Math.floor(200 + Math.random() * 799)}`,
          propertyId,
          unitId,
          customerId,
          subject,
          category,
          description,
          priority,
          status: 'Open',
          createdAt: now,
          updatedAt: now,
          history: [
            {
              timestamp: now,
              actor: customerName,
              note: 'Complaint submitted via Customer Portal.',
              status: 'Open',
            },
          ],
        }
        set((s) => ({ complaints: [cmp, ...s.complaints] }))
        get().pushNotification({
          targetRole: 'MANAGER',
          title: 'New Customer Complaint',
          message: `${cmp.complaintNumber}: ${subject} submitted by ${customerName}.`,
          type: 'warning',
          link: '/manager/complaints',
        })
        get().pushNotification({
          targetRole: 'SUPER_ADMIN',
          title: 'Complaint Logged',
          message: `${cmp.complaintNumber} raised at property ${propertyId}.`,
          type: 'info',
          link: '/admin/complaints',
        })
        return cmp
      },

      updateComplaint: (id, { status, priority, note, actor }) => {
        const existing = get().complaints.find((c) => c.id === id)
        if (!existing) return
        const nextStatus = status ?? existing.status
        const now = new Date().toISOString()
        set((s) => ({
          complaints: s.complaints.map((c) =>
            c.id === id
              ? {
                  ...c,
                  status: nextStatus,
                  priority: priority ?? c.priority,
                  updatedAt: now,
                  history: [
                    ...c.history,
                    {
                      timestamp: now,
                      actor,
                      note: note || `Status updated to ${nextStatus}`,
                      status: nextStatus,
                    },
                  ],
                }
              : c
          ),
        }))
        get().pushNotification({
          targetRole: 'CUSTOMER',
          targetUserId: existing.customerId,
          title: 'Complaint Status Updated',
          message: `${existing.complaintNumber} is now ${nextStatus}.`,
          type: nextStatus === 'Resolved' || nextStatus === 'Closed' ? 'success' : 'info',
          link: '/customer/complaints',
        })
      },

      addVisitor: (payload) => {
        const v: VisitorRecord = {
          ...payload,
          id: generateId('VIS'),
          passCode: `GP-${Math.floor(1000 + Math.random() * 8999)}`,
        }
        set((s) => ({ visitors: [v, ...s.visitors] }))
        return v
      },

      updateVisitorStatus: (id, status) => {
        const now = new Date().toISOString()
        set((s) => ({
          visitors: s.visitors.map((v) =>
            v.id === id
              ? {
                  ...v,
                  status,
                  checkInTime: status === 'Checked In' ? now : v.checkInTime,
                  checkOutTime: status === 'Checked Out' ? now : v.checkOutTime,
                }
              : v
          ),
        }))
      },

      addAnnouncement: (payload) => {
        const a: Announcement = {
          ...payload,
          id: generateId('ANN'),
          publishedAt: new Date().toISOString(),
        }
        set((s) => ({ announcements: [a, ...s.announcements] }))
        if (payload.status === 'Published') {
          get().pushNotification({
            targetRole: 'CUSTOMER',
            title: `New Announcement: ${payload.title}`,
            message: payload.content.slice(0, 90),
            type: 'info',
            link: '/customer/announcements',
          })
        }
        return a
      },

      updateAnnouncement: (id, patch) =>
        set((s) => ({
          announcements: s.announcements.map((a) => (a.id === id ? { ...a, ...patch } : a)),
        })),

      deleteAnnouncement: (id) =>
        set((s) => ({ announcements: s.announcements.filter((a) => a.id !== id) })),

      updateSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),

      toggleRolePermission: (role, routePath) => {
        set((s) => {
          const current = s.rolePermissions[role]?.[routePath] !== false
          const next = !current
          return {
            rolePermissions: {
              ...s.rolePermissions,
              [role]: {
                ...s.rolePermissions[role],
                [routePath]: next,
              },
            },
          }
        })
        get().addAuditLog('Super Admin', 'SUPER_ADMIN', 'Updated Feature Access', 'Role Permissions', `${role}: ${routePath}`)
      },

      setRoleGroupPermissions: (role, routePaths, enabled) => {
        set((s) => {
          const nextRoleMap = { ...s.rolePermissions[role] }
          routePaths.forEach((p) => {
            nextRoleMap[p] = enabled
          })
          return {
            rolePermissions: {
              ...s.rolePermissions,
              [role]: nextRoleMap,
            },
          }
        })
      },

      resetRolePermissions: (role) =>
        set((s) => ({
          rolePermissions: role
            ? { ...s.rolePermissions, [role]: { ...DEFAULT_ROLE_PERMISSIONS[role] } }
            : DEFAULT_ROLE_PERMISSIONS,
        })),

      recordElectricityReading: ({
        propertyId,
        unitId,
        meterNumber,
        billingMonth,
        previousReading,
        currentReading,
        ratePerUnit,
        fixedCharge = 150,
        loadLimit,
        dueDate,
        notes,
        actorName = 'Property Manager',
        actorRole = 'MANAGER',
      }) => {
        const rate = ratePerUnit ?? get().settings.electricityRatePerUnit ?? 8
        const resolvedLimit = loadLimit ?? get().units.find((u) => u.id === unitId)?.loadLimit ?? get().settings.electricityLoadLimit ?? 300
        const unitsConsumed = Math.max(0, currentReading - previousReading)
        const totalAmount = Math.round(unitsConsumed * rate + fixedCharge)
        const billNumber = `ELC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`
        const existingUnit = get().units.find((u) => u.id === unitId)
        const resolvedMeter = meterNumber?.trim() || existingUnit?.meterNumber || `MTR-${existingUnit?.unitNumber.replace(/\s+/g, '') ?? unitId}`
        const bill: ElectricityBill = {
          id: generateId('ELC'),
          billNumber,
          propertyId,
          unitId,
          meterNumber: resolvedMeter,
          billingMonth,
          previousReading,
          currentReading,
          unitsConsumed,
          ratePerUnit: rate,
          fixedCharge,
          loadLimit: resolvedLimit,
          totalAmount,
          status: 'Pending',
          dueDate,
          recordedAt: new Date().toISOString().slice(0, 10),
          notes,
        }
        set((s) => ({
          electricityBills: [bill, ...s.electricityBills],
          units:
            meterNumber?.trim() || loadLimit
              ? s.units.map((u) =>
                  u.id === unitId
                    ? {
                        ...u,
                        ...(meterNumber?.trim() ? { meterNumber: resolvedMeter } : {}),
                        ...(loadLimit ? { loadLimit: resolvedLimit } : {}),
                      }
                    : u
                )
              : s.units,
        }))
        const unit = get().units.find((u) => u.id === unitId)
        get().pushNotification({
          targetRole: 'CUSTOMER',
          title: `Electricity Bill Generated (${unit?.unitNumber ?? unitId})`,
          message: `${unitsConsumed} kWh consumed for ${billingMonth} — ₹${totalAmount.toLocaleString('en-IN')} due ${dueDate}.`,
          type: 'warning',
          link: '/customer/electricity',
        })
        get().addAuditLog(actorName, actorRole, 'Recorded Electricity Meter Reading', 'Electricity', `${unit?.unitNumber ?? unitId} • ${unitsConsumed} kWh`)
        return bill
      },

      payElectricityBill: ({ billId, payerName, customerId, method = 'UPI (Demo)' }) => {
        const bill = get().electricityBills.find((b) => b.id === billId)
        if (!bill || bill.status === 'Paid') return null
        const unit = get().units.find((u) => u.id === bill.unitId)
        const txn = get().recordPayment({
          customerId,
          propertyId: bill.propertyId,
          payerName,
          amount: bill.totalAmount,
          method,
          type: 'Electricity',
          notes: `Electricity bill ${bill.billNumber} (${unit?.unitNumber ?? bill.unitId} • ${bill.unitsConsumed} kWh)`,
        })
        set((s) => ({
          electricityBills: s.electricityBills.map((b) =>
            b.id === billId ? { ...b, status: 'Paid', paidAt: new Date().toISOString() } : b
          ),
        }))
        return txn
      },

      resetDemoData: () => set({ ...initialData }),
    }),
    {
      name: 'propmaster_state_v1',
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<AppState>) ?? {}
        return {
          ...currentState,
          ...persisted,
          electricityBills: persisted.electricityBills?.length
            ? persisted.electricityBills
            : currentState.electricityBills,
          settings: {
            ...currentState.settings,
            ...(persisted.settings ?? {}),
          },
          rolePermissions: {
            MANAGER: {
              ...DEFAULT_ROLE_PERMISSIONS.MANAGER,
              ...(persisted.rolePermissions?.MANAGER ?? {}),
            },
            CUSTOMER: {
              ...DEFAULT_ROLE_PERMISSIONS.CUSTOMER,
              ...(persisted.rolePermissions?.CUSTOMER ?? {}),
            },
          },
        }
      },
    }
  )
)
