import type {
  Announcement,
  Bed,
  Building,
  Complaint,
  ComplaintStatus,
  CustomerRecord,
  ElectricityBill,
  EntityStatus,
  Floor,
  MaintenanceRequest,
  MaintenanceStatus,
  ManagerRecord,
  OccupancyStatus,
  PaymentStatus,
  PaymentTransaction,
  PriorityLevel,
  Property,
  PropertyStatus,
  PropertyTypeCode,
  RentInvoice,
  RoomUnit,
  SystemSettings,
  UserRole,
  VisitorRecord,
  VisitorStatus,
} from '@/types'
import type { RoleMenuPermissions } from '@/components/layout/navConfig'
import { apiRequest } from './client'

// ---------- Normalizers (bridge ASP.NET camelCase entities to frontend types) ----------

type RawRecord = Record<string, unknown>

function toDateOnly(value: unknown): string {
  return String(value ?? '').slice(0, 10)
}

function toOptionalDateOnly(value: unknown): string | undefined {
  if (!value) return undefined
  const str = String(value).slice(0, 10)
  return str || undefined
}

function normalizeProperty(raw: RawRecord): Property {
  return {
    id: String(raw.id ?? ''),
    name: String(raw.name ?? ''),
    type: (raw.type ?? raw.propertyType ?? 'PG') as PropertyTypeCode,
    ownerName: String(raw.ownerName ?? ''),
    contactNumber: String(raw.contactNumber ?? ''),
    email: String(raw.email ?? ''),
    address: String(raw.address ?? ''),
    city: String(raw.city ?? ''),
    state: String(raw.state ?? ''),
    pinCode: String(raw.pinCode ?? ''),
    totalBuildings: Number(raw.totalBuildings ?? 1),
    totalFloors: Number(raw.totalFloors ?? 1),
    totalUnits: Number(raw.totalUnits ?? 0),
    status: (raw.status ?? 'Active') as PropertyStatus,
    createdAt: toDateOnly(raw.createdAt),
    subscriptionId: raw.subscriptionId ? String(raw.subscriptionId) : undefined,
    assignedManagerIds: Array.isArray(raw.assignedManagerIds) ? (raw.assignedManagerIds as string[]) : [],
    amenities: Array.isArray(raw.amenities) ? (raw.amenities as string[]) : [],
    monthlyRevenueTarget: Number(raw.monthlyRevenueTarget ?? 0),
    documents: Array.isArray(raw.documents) ? (raw.documents as Property['documents']) : [],
  }
}

function normalizeBuilding(raw: RawRecord): Building {
  return {
    id: String(raw.id ?? ''),
    propertyId: String(raw.propertyId ?? ''),
    name: String(raw.name ?? ''),
    code: String(raw.code ?? ''),
    totalFloors: Number(raw.totalFloors ?? 1),
    totalUnits: Number(raw.totalUnits ?? 0),
    addressNote: raw.addressNote ? String(raw.addressNote) : undefined,
    status: (raw.status ?? 'Active') as EntityStatus,
    createdAt: toDateOnly(raw.createdAt),
  }
}

function normalizeFloor(raw: RawRecord): Floor {
  return {
    id: String(raw.id ?? ''),
    propertyId: String(raw.propertyId ?? ''),
    buildingId: String(raw.buildingId ?? ''),
    floorNumber: Number(raw.floorNumber ?? 0),
    name: String(raw.name ?? ''),
    totalUnits: Number(raw.totalUnits ?? 0),
    status: (raw.status ?? 'Active') as EntityStatus,
  }
}

function normalizeBed(raw: RawRecord): Bed {
  return {
    id: String(raw.id ?? ''),
    bedNumber: String(raw.bedNumber ?? ''),
    status: (raw.status ?? 'Available') as Bed['status'],
    monthlyRent: Number(raw.monthlyRent ?? 0),
    customerId: raw.customerId ? String(raw.customerId) : undefined,
    customerName: raw.customerName ? String(raw.customerName) : undefined,
  }
}

function normalizeUnit(raw: RawRecord): RoomUnit {
  return {
    id: String(raw.id ?? ''),
    propertyId: String(raw.propertyId ?? ''),
    buildingId: String(raw.buildingId ?? ''),
    floorId: String(raw.floorId ?? ''),
    unitNumber: String(raw.unitNumber ?? ''),
    meterNumber: raw.meterNumber ? String(raw.meterNumber) : undefined,
    loadLimit: raw.loadLimit !== undefined && raw.loadLimit !== null ? Number(raw.loadLimit) : undefined,
    category: String(raw.category ?? ''),
    areaSqFt: Number(raw.areaSqFt ?? 0),
    monthlyRent: Number(raw.monthlyRent ?? 0),
    depositAmount: Number(raw.depositAmount ?? 0),
    maintenanceCharge:
      raw.maintenanceCharge !== undefined && raw.maintenanceCharge !== null ? Number(raw.maintenanceCharge) : undefined,
    status: (raw.status ?? 'Available') as OccupancyStatus,
    beds: Array.isArray(raw.beds) ? raw.beds.map((b) => normalizeBed(b as RawRecord)) : [],
    customerId: raw.customerId ? String(raw.customerId) : undefined,
    customerName: raw.customerName ? String(raw.customerName) : undefined,
    amenities: Array.isArray(raw.amenities) ? (raw.amenities as string[]) : [],
    leaseStartDate: toOptionalDateOnly(raw.leaseStartDate),
    leaseEndDate: toOptionalDateOnly(raw.leaseEndDate),
  }
}

function normalizeCustomer(raw: RawRecord): CustomerRecord {
  return {
    id: String(raw.id ?? ''),
    fullName: String(raw.fullName ?? ''),
    phone: String(raw.phone ?? ''),
    email: String(raw.email ?? ''),
    address: String(raw.address ?? ''),
    idDocumentType: (raw.idDocumentType ?? 'Aadhaar') as CustomerRecord['idDocumentType'],
    idDocumentNumber: String(raw.idDocumentNumber ?? ''),
    idDocumentFileName: raw.idDocumentFileName ? String(raw.idDocumentFileName) : undefined,
    propertyId: String(raw.propertyId ?? ''),
    buildingId: String(raw.buildingId ?? ''),
    floorId: String(raw.floorId ?? ''),
    unitId: String(raw.unitId ?? ''),
    bedId: raw.bedId ? String(raw.bedId) : undefined,
    moveInDate: toDateOnly(raw.moveInDate),
    moveOutDate: toOptionalDateOnly(raw.moveOutDate),
    agreementStartDate: toDateOnly(raw.agreementStartDate),
    agreementEndDate: toDateOnly(raw.agreementEndDate),
    deposit: Number(raw.deposit ?? 0),
    monthlyRent: Number(raw.monthlyRent ?? 0),
    outstandingBalance: Number(raw.outstandingBalance ?? 0),
    nextDueDate: toDateOnly(raw.nextDueDate),
    status: (raw.status ?? 'Active') as CustomerRecord['status'],
    residentType: (raw.residentType ?? 'Tenant') as CustomerRecord['residentType'],
    emergencyContact: raw.emergencyContact ? String(raw.emergencyContact) : undefined,
    documents: Array.isArray(raw.documents) ? (raw.documents as CustomerRecord['documents']) : [],
  }
}

function normalizeManager(raw: RawRecord): ManagerRecord {
  return {
    id: String(raw.id ?? ''),
    name: String(raw.name ?? raw.fullName ?? ''),
    email: String(raw.email ?? ''),
    phone: String(raw.phone ?? ''),
    employeeCode: String(raw.employeeCode ?? ''),
    city: String(raw.city ?? ''),
    status: (raw.status ?? 'Active') as EntityStatus,
    assignedPropertyIds: Array.isArray(raw.assignedPropertyIds) ? (raw.assignedPropertyIds as string[]) : [],
    joinedDate: toDateOnly(raw.joinedDate),
    lastActive: toDateOnly(raw.lastActive ?? raw.joinedDate),
  }
}

function normalizeInvoice(raw: RawRecord): RentInvoice {
  return {
    id: String(raw.id ?? ''),
    invoiceNumber: String(raw.invoiceNumber ?? ''),
    customerId: String(raw.customerId ?? ''),
    propertyId: String(raw.propertyId ?? ''),
    unitId: String(raw.unitId ?? ''),
    meterNumber: raw.meterNumber ? String(raw.meterNumber) : undefined,
    billingMonth: String(raw.billingMonth ?? ''),
    rentAmount: Number(raw.rentAmount ?? 0),
    maintenanceAmount: Number(raw.maintenanceAmount ?? 0),
    lateFee: Number(raw.lateFee ?? 0),
    totalAmount: Number(raw.totalAmount ?? 0),
    paidAmount: Number(raw.paidAmount ?? 0),
    dueDate: toDateOnly(raw.dueDate),
    status: (raw.status ?? 'Pending') as PaymentStatus,
    createdAt: toDateOnly(raw.createdAt),
  }
}

function normalizeTransaction(raw: RawRecord): PaymentTransaction {
  return {
    id: String(raw.id ?? ''),
    transactionRef: String(raw.transactionRef ?? ''),
    receiptNumber: String(raw.receiptNumber ?? ''),
    type: (raw.type ?? raw.txnType ?? 'Rent') as PaymentTransaction['type'],
    propertyId: String(raw.propertyId ?? ''),
    customerId: raw.customerId ? String(raw.customerId) : undefined,
    invoiceId: raw.invoiceId ? String(raw.invoiceId) : undefined,
    payerName: String(raw.payerName ?? ''),
    amount: Number(raw.amount ?? 0),
    method: (raw.method ?? 'UPI (Demo)') as PaymentTransaction['method'],
    status: (raw.status ?? 'Paid') as PaymentStatus,
    paidAt: String(raw.paidAt ?? ''),
    notes: raw.notes ? String(raw.notes) : undefined,
  }
}

function normalizeElectricityBill(raw: RawRecord): ElectricityBill {
  return {
    id: String(raw.id ?? ''),
    billNumber: String(raw.billNumber ?? ''),
    propertyId: String(raw.propertyId ?? ''),
    unitId: String(raw.unitId ?? ''),
    meterNumber: raw.meterNumber ? String(raw.meterNumber) : undefined,
    billingMonth: String(raw.billingMonth ?? ''),
    previousReading: Number(raw.previousReading ?? 0),
    currentReading: Number(raw.currentReading ?? 0),
    unitsConsumed: Number(raw.unitsConsumed ?? 0),
    ratePerUnit: Number(raw.ratePerUnit ?? 0),
    fixedCharge: Number(raw.fixedCharge ?? 0),
    loadLimit: raw.loadLimit !== undefined && raw.loadLimit !== null ? Number(raw.loadLimit) : undefined,
    totalAmount: Number(raw.totalAmount ?? 0),
    status: (raw.status ?? 'Pending') as PaymentStatus,
    dueDate: toDateOnly(raw.dueDate),
    recordedAt: toDateOnly(raw.recordedAt),
    paidAt: raw.paidAt ? String(raw.paidAt) : undefined,
    notes: raw.notes ? String(raw.notes) : undefined,
  }
}

function normalizeMaintenance(raw: RawRecord): MaintenanceRequest {
  return {
    id: String(raw.id ?? ''),
    ticketNumber: String(raw.ticketNumber ?? ''),
    propertyId: String(raw.propertyId ?? ''),
    unitId: String(raw.unitId ?? ''),
    customerId: String(raw.customerId ?? ''),
    title: String(raw.title ?? ''),
    category: (raw.category ?? 'Other') as MaintenanceRequest['category'],
    description: String(raw.description ?? ''),
    priority: (raw.priority ?? 'Medium') as PriorityLevel,
    status: (raw.status ?? 'Open') as MaintenanceStatus,
    assignedTechnician: raw.assignedTechnician ? String(raw.assignedTechnician) : undefined,
    estimatedCost: raw.estimatedCost !== undefined && raw.estimatedCost !== null ? Number(raw.estimatedCost) : undefined,
    createdAt: toDateOnly(raw.createdAt),
    updatedAt: toDateOnly(raw.updatedAt),
    resolutionNotes: raw.resolutionNotes ? String(raw.resolutionNotes) : undefined,
  }
}

function normalizeComplaint(raw: RawRecord): Complaint {
  return {
    id: String(raw.id ?? ''),
    complaintNumber: String(raw.complaintNumber ?? ''),
    propertyId: String(raw.propertyId ?? ''),
    unitId: raw.unitId ? String(raw.unitId) : undefined,
    customerId: String(raw.customerId ?? ''),
    subject: String(raw.subject ?? ''),
    category: (raw.category ?? 'Other') as Complaint['category'],
    description: String(raw.description ?? ''),
    priority: (raw.priority ?? 'Medium') as PriorityLevel,
    status: (raw.status ?? 'Open') as ComplaintStatus,
    createdAt: toDateOnly(raw.createdAt),
    updatedAt: toDateOnly(raw.updatedAt),
    history: Array.isArray(raw.history) ? (raw.history as Complaint['history']) : [],
  }
}

function normalizeVisitor(raw: RawRecord): VisitorRecord {
  return {
    id: String(raw.id ?? ''),
    propertyId: String(raw.propertyId ?? ''),
    customerId: raw.customerId ? String(raw.customerId) : undefined,
    unitId: raw.unitId ? String(raw.unitId) : undefined,
    visitorName: String(raw.visitorName ?? ''),
    phone: String(raw.phone ?? ''),
    purpose: String(raw.purpose ?? ''),
    vehicleNumber: raw.vehicleNumber ? String(raw.vehicleNumber) : undefined,
    expectedDate: toDateOnly(raw.expectedDate),
    checkInTime: raw.checkInTime ? String(raw.checkInTime) : undefined,
    checkOutTime: raw.checkOutTime ? String(raw.checkOutTime) : undefined,
    status: (raw.status ?? 'Expected') as VisitorStatus,
    passCode: String(raw.passCode ?? ''),
  }
}

function normalizeAnnouncement(raw: RawRecord): Announcement {
  return {
    id: String(raw.id ?? ''),
    propertyId: String(raw.propertyId ?? 'ALL'),
    title: String(raw.title ?? ''),
    content: String(raw.content ?? ''),
    category: (raw.category ?? 'General') as Announcement['category'],
    authorName: String(raw.authorName ?? 'Manager'),
    authorRole: (raw.authorRole ?? 'MANAGER') as UserRole,
    publishedAt: toDateOnly(raw.publishedAt),
    status: (raw.status ?? 'Published') as Announcement['status'],
    pinned: Boolean(raw.pinned ?? false),
  }
}

function buildQuery(params: Record<string, string | undefined>): string {
  const sp = new URLSearchParams()
  for (const [key, val] of Object.entries(params)) {
    if (val) sp.set(key, val)
  }
  const qs = sp.toString()
  return qs ? `?${qs}` : ''
}

// ---------- Request Payload Types ----------

export interface RecordPaymentPayload {
  transactionRef?: string
  receiptNumber?: string
  type?: PaymentTransaction['type']
  txnType?: PaymentTransaction['type']
  propertyId: string
  customerId?: string
  invoiceId?: string
  electricityBillId?: string
  payerName: string
  amount: number
  method?: PaymentTransaction['method']
  status?: PaymentStatus
  notes?: string
}

export interface PayElectricityBillPayload {
  billId: string
  payerName: string
  customerId?: string
  method?: PaymentTransaction['method']
}

export interface CreateMaintenancePayload {
  propertyId: string
  unitId: string
  customerId: string
  title: string
  category: MaintenanceRequest['category']
  description: string
  priority?: PriorityLevel
  assignedTechnician?: string
  estimatedCost?: number
}

export interface CreateComplaintPayload {
  propertyId: string
  unitId?: string
  customerId: string
  subject: string
  category: Complaint['category']
  description: string
  priority?: PriorityLevel
}

export interface CreateVisitorPayload {
  propertyId: string
  customerId?: string
  unitId?: string
  visitorName: string
  phone: string
  purpose: string
  vehicleNumber?: string
  expectedDate: string
  status?: VisitorStatus
  passCode?: string
}

// ---------- Property & Room ----------

export async function getProperties(): Promise<Property[]> {
  const data = await apiRequest<RawRecord[]>('/properties')
  return data.map(normalizeProperty)
}

export async function getBuildings(propertyId?: string): Promise<Building[]> {
  const data = await apiRequest<RawRecord[]>(`/buildings${buildQuery({ propertyId })}`)
  return data.map(normalizeBuilding)
}

export async function getFloors(propertyId?: string, buildingId?: string): Promise<Floor[]> {
  const data = await apiRequest<RawRecord[]>(`/floors${buildQuery({ propertyId, buildingId })}`)
  return data.map(normalizeFloor)
}

export async function getUnits(propertyId?: string, buildingId?: string, floorId?: string): Promise<RoomUnit[]> {
  const data = await apiRequest<RawRecord[]>(`/units${buildQuery({ propertyId, buildingId, floorId })}`)
  return data.map(normalizeUnit)
}

export async function getCustomers(propertyId?: string): Promise<CustomerRecord[]> {
  const data = await apiRequest<RawRecord[]>(`/customers${buildQuery({ propertyId })}`)
  return data.map(normalizeCustomer)
}

export async function getManagers(): Promise<ManagerRecord[]> {
  const data = await apiRequest<RawRecord[]>('/admin/managers')
  return data.map(normalizeManager)
}

export async function getSettings(): Promise<SystemSettings> {
  return apiRequest<SystemSettings>('/admin/settings')
}

export async function getRolePermissions(): Promise<RoleMenuPermissions> {
  return apiRequest<RoleMenuPermissions>('/auth/permissions')
}

// ---------- Billing & Electricity ----------

export async function getInvoices(propertyId?: string, customerId?: string): Promise<RentInvoice[]> {
  const data = await apiRequest<RawRecord[]>(`/invoices${buildQuery({ propertyId, customerId })}`)
  return data.map(normalizeInvoice)
}

export async function getTransactions(propertyId?: string, customerId?: string): Promise<PaymentTransaction[]> {
  const data = await apiRequest<RawRecord[]>(`/payments${buildQuery({ propertyId, customerId })}`)
  return data.map(normalizeTransaction)
}

export async function recordPayment(payload: RecordPaymentPayload): Promise<PaymentTransaction> {
  const { type, txnType, ...rest } = payload
  const data = await apiRequest<RawRecord>('/payments', {
    method: 'POST',
    body: {
      ...rest,
      txnType: txnType ?? type ?? 'Rent',
    },
  })
  return normalizeTransaction(data)
}

export async function getElectricityBills(propertyId?: string, unitId?: string): Promise<ElectricityBill[]> {
  const data = await apiRequest<RawRecord[]>(`/electricity${buildQuery({ propertyId, unitId })}`)
  return data.map(normalizeElectricityBill)
}

export async function payElectricityBill(payload: PayElectricityBillPayload): Promise<PaymentTransaction> {
  const data = await apiRequest<RawRecord>('/electricity/pay', {
    method: 'POST',
    body: payload,
  })
  return normalizeTransaction(data)
}

// ---------- Support & Ops ----------

export async function getMaintenance(propertyId?: string): Promise<MaintenanceRequest[]> {
  const data = await apiRequest<RawRecord[]>(`/operations/maintenance${buildQuery({ propertyId })}`)
  return data.map(normalizeMaintenance)
}

export async function createMaintenance(payload: CreateMaintenancePayload): Promise<MaintenanceRequest> {
  const data = await apiRequest<RawRecord>('/operations/maintenance', {
    method: 'POST',
    body: payload,
  })
  return normalizeMaintenance(data)
}

export async function getComplaints(propertyId?: string): Promise<Complaint[]> {
  const data = await apiRequest<RawRecord[]>(`/operations/complaints${buildQuery({ propertyId })}`)
  return data.map(normalizeComplaint)
}

export async function createComplaint(payload: CreateComplaintPayload): Promise<Complaint> {
  const data = await apiRequest<RawRecord>('/operations/complaints', {
    method: 'POST',
    body: payload,
  })
  return normalizeComplaint(data)
}

export async function getVisitors(propertyId?: string): Promise<VisitorRecord[]> {
  const data = await apiRequest<RawRecord[]>(`/operations/visitors${buildQuery({ propertyId })}`)
  return data.map(normalizeVisitor)
}

export async function createVisitor(payload: CreateVisitorPayload): Promise<VisitorRecord> {
  const data = await apiRequest<RawRecord>('/operations/visitors', {
    method: 'POST',
    body: payload,
  })
  return normalizeVisitor(data)
}

export async function getAnnouncements(propertyId?: string): Promise<Announcement[]> {
  const data = await apiRequest<RawRecord[]>(`/operations/announcements${buildQuery({ propertyId })}`)
  return data.map(normalizeAnnouncement)
}

export const customerApi = {
  getProperties,
  getBuildings,
  getFloors,
  getUnits,
  getCustomers,
  getManagers,
  getSettings,
  getRolePermissions,
  getInvoices,
  getTransactions,
  recordPayment,
  getElectricityBills,
  payElectricityBill,
  getMaintenance,
  createMaintenance,
  getComplaints,
  createComplaint,
  getVisitors,
  createVisitor,
  getAnnouncements,
}
