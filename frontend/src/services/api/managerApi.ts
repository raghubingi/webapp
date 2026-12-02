import type {
  Announcement,
  Bed,
  Booking,
  BookingStatus,
  Building,
  Complaint,
  ComplaintStatus,
  CustomerRecord,
  ElectricityBill,
  EntityStatus,
  Floor,
  MaintenanceRequest,
  MaintenanceStatus,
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

function normalizeBooking(raw: RawRecord): Booking {
  return {
    id: String(raw.id ?? ''),
    bookingNumber: String(raw.bookingNumber ?? ''),
    customerName: String(raw.customerName ?? ''),
    customerPhone: String(raw.customerPhone ?? ''),
    customerEmail: String(raw.customerEmail ?? ''),
    customerId: raw.customerId ? String(raw.customerId) : undefined,
    propertyId: String(raw.propertyId ?? ''),
    buildingId: String(raw.buildingId ?? ''),
    unitId: String(raw.unitId ?? ''),
    bedId: raw.bedId ? String(raw.bedId) : undefined,
    checkInDate: toDateOnly(raw.checkInDate),
    monthlyRent: Number(raw.monthlyRent ?? 0),
    tokenAmount: Number(raw.tokenAmount ?? 0),
    status: (raw.status ?? 'Pending') as BookingStatus,
    createdAt: toDateOnly(raw.createdAt),
    notes: raw.notes ? String(raw.notes) : undefined,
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

export interface CreateBuildingPayload {
  propertyId: string
  name: string
  code: string
  totalFloors?: number
  totalUnits?: number
  addressNote?: string
  status?: EntityStatus
}

export type UpdateBuildingPayload = Partial<Omit<CreateBuildingPayload, 'propertyId'>>

export interface CreateFloorPayload {
  propertyId: string
  buildingId: string
  floorNumber: number
  name: string
  totalUnits?: number
  status?: EntityStatus
}

export type UpdateFloorPayload = Partial<Omit<CreateFloorPayload, 'propertyId' | 'buildingId'>>

export interface UnitBedPayload {
  bedNumber: string
  status?: Bed['status']
  monthlyRent?: number
}

export interface CreateUnitPayload {
  propertyId: string
  buildingId: string
  floorId: string
  unitNumber: string
  meterNumber?: string
  loadLimit?: number
  category: string
  areaSqFt?: number
  monthlyRent: number
  depositAmount?: number
  maintenanceCharge?: number
  status?: OccupancyStatus
  leaseStartDate?: string
  leaseEndDate?: string
  beds?: UnitBedPayload[]
}

export type UpdateUnitPayload = Partial<Omit<CreateUnitPayload, 'propertyId' | 'buildingId' | 'floorId' | 'beds'>>

export interface OnboardCustomerPayload {
  userId?: string
  fullName: string
  phone: string
  email: string
  address: string
  idDocumentType: CustomerRecord['idDocumentType']
  idDocumentNumber: string
  propertyId: string
  buildingId: string
  floorId: string
  unitId: string
  bedId?: string
  moveInDate: string
  moveOutDate?: string
  agreementStartDate?: string
  agreementEndDate?: string
  deposit?: number
  monthlyRent: number
  outstandingBalance?: number
  nextDueDate?: string
  status?: CustomerRecord['status']
  residentType?: CustomerRecord['residentType']
}

export type UpdateCustomerPayload = Partial<
  Omit<OnboardCustomerPayload, 'userId' | 'propertyId' | 'buildingId' | 'floorId' | 'moveInDate' | 'agreementStartDate'>
>

export interface MoveOutCustomerPayload {
  moveOutDate?: string
  status?: CustomerRecord['status']
  notes?: string
}

export interface CreateBookingPayload {
  bookingNumber?: string
  customerName: string
  customerPhone: string
  customerEmail: string
  customerId?: string
  propertyId: string
  buildingId: string
  unitId: string
  bedId?: string
  checkInDate: string
  monthlyRent: number
  tokenAmount?: number
  status?: BookingStatus
  notes?: string
}

export interface CreateRentInvoicePayload {
  invoiceNumber?: string
  customerId: string
  propertyId: string
  unitId: string
  billingMonth: string
  rentAmount: number
  maintenanceAmount?: number
  lateFee?: number
  totalAmount?: number
  paidAmount?: number
  dueDate: string
  status?: PaymentStatus
}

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

export interface RecordElectricityReadingPayload {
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
}

export interface PayElectricityBillPayload {
  billId: string
  payerName: string
  customerId?: string
  method?: PaymentTransaction['method']
}

export interface UpdateMaintenancePayload {
  status?: MaintenanceStatus
  priority?: PriorityLevel
  assignedTechnician?: string
  estimatedCost?: number
  resolutionNotes?: string
  title?: string
  category?: MaintenanceRequest['category']
  description?: string
}

export interface UpdateComplaintPayload {
  status?: ComplaintStatus
  priority?: PriorityLevel
  subject?: string
  category?: Complaint['category']
  description?: string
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

export interface CreateAnnouncementPayload {
  propertyId?: string
  title: string
  content: string
  category?: Announcement['category']
  authorName?: string
  authorRole?: UserRole
  status?: Announcement['status']
  pinned?: boolean
}

export type UpdateAnnouncementPayload = Partial<Omit<CreateAnnouncementPayload, 'authorName' | 'authorRole'>>

// ---------- Properties & Structure ----------

export async function getProperties(): Promise<Property[]> {
  const data = await apiRequest<RawRecord[]>('/properties')
  return data.map(normalizeProperty)
}

export async function getBuildings(propertyId?: string): Promise<Building[]> {
  const data = await apiRequest<RawRecord[]>(`/buildings${buildQuery({ propertyId })}`)
  return data.map(normalizeBuilding)
}

export async function createBuilding(payload: CreateBuildingPayload): Promise<Building> {
  const data = await apiRequest<RawRecord>('/buildings', {
    method: 'POST',
    body: payload,
  })
  return normalizeBuilding(data)
}

export async function updateBuilding(id: string, payload: UpdateBuildingPayload): Promise<Building> {
  const data = await apiRequest<RawRecord>(`/buildings/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  })
  return normalizeBuilding(data)
}

export async function deleteBuilding(id: string): Promise<{ deleted: boolean }> {
  return apiRequest<{ deleted: boolean }>(`/buildings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function getFloors(propertyId?: string, buildingId?: string): Promise<Floor[]> {
  const data = await apiRequest<RawRecord[]>(`/floors${buildQuery({ propertyId, buildingId })}`)
  return data.map(normalizeFloor)
}

export async function createFloor(payload: CreateFloorPayload): Promise<Floor> {
  const data = await apiRequest<RawRecord>('/floors', {
    method: 'POST',
    body: payload,
  })
  return normalizeFloor(data)
}

export async function updateFloor(id: string, payload: UpdateFloorPayload): Promise<Floor> {
  const data = await apiRequest<RawRecord>(`/floors/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  })
  return normalizeFloor(data)
}

export async function deleteFloor(id: string): Promise<{ deleted: boolean }> {
  return apiRequest<{ deleted: boolean }>(`/floors/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function getUnits(propertyId?: string, buildingId?: string, floorId?: string): Promise<RoomUnit[]> {
  const data = await apiRequest<RawRecord[]>(`/units${buildQuery({ propertyId, buildingId, floorId })}`)
  return data.map(normalizeUnit)
}

export async function createUnit(payload: CreateUnitPayload): Promise<RoomUnit> {
  const data = await apiRequest<RawRecord>('/units', {
    method: 'POST',
    body: payload,
  })
  return normalizeUnit(data)
}

export async function updateUnit(id: string, payload: UpdateUnitPayload): Promise<RoomUnit> {
  const data = await apiRequest<RawRecord>(`/units/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  })
  return normalizeUnit(data)
}

export async function deleteUnit(id: string): Promise<{ deleted: boolean }> {
  return apiRequest<{ deleted: boolean }>(`/units/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

// ---------- Tenants & Bookings ----------

export async function getCustomers(propertyId?: string): Promise<CustomerRecord[]> {
  const data = await apiRequest<RawRecord[]>(`/customers${buildQuery({ propertyId })}`)
  return data.map(normalizeCustomer)
}

export async function onboardCustomer(payload: OnboardCustomerPayload): Promise<CustomerRecord> {
  const data = await apiRequest<RawRecord>('/customers', {
    method: 'POST',
    body: payload,
  })
  return normalizeCustomer(data)
}

export async function updateCustomer(id: string, payload: UpdateCustomerPayload): Promise<CustomerRecord> {
  const data = await apiRequest<RawRecord>(`/customers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  })
  return normalizeCustomer(data)
}

export async function moveOutCustomer(id: string, payload?: MoveOutCustomerPayload): Promise<CustomerRecord> {
  const data = await apiRequest<RawRecord>(`/customers/${encodeURIComponent(id)}/move-out`, {
    method: 'POST',
    body: payload ?? {},
  })
  return normalizeCustomer(data)
}

export async function getBookings(propertyId?: string, status?: string): Promise<Booking[]> {
  const data = await apiRequest<RawRecord[]>(`/bookings${buildQuery({ propertyId, status })}`)
  return data.map(normalizeBooking)
}

export async function createBooking(payload: CreateBookingPayload): Promise<Booking> {
  const data = await apiRequest<RawRecord>('/bookings', {
    method: 'POST',
    body: payload,
  })
  return normalizeBooking(data)
}

export async function updateBookingStatus(
  id: string,
  status: BookingStatus,
  notes?: string
): Promise<Booking> {
  const data = await apiRequest<RawRecord>(`/bookings/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: notes !== undefined ? { status, notes } : { status },
  })
  return normalizeBooking(data)
}

// ---------- Finance & Electricity ----------

export async function getInvoices(propertyId?: string, customerId?: string): Promise<RentInvoice[]> {
  const data = await apiRequest<RawRecord[]>(`/invoices${buildQuery({ propertyId, customerId })}`)
  return data.map(normalizeInvoice)
}

export async function createRentInvoice(payload: CreateRentInvoicePayload): Promise<RentInvoice> {
  const data = await apiRequest<RawRecord>('/invoices', {
    method: 'POST',
    body: payload,
  })
  return normalizeInvoice(data)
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

export async function getTransactions(propertyId?: string, customerId?: string): Promise<PaymentTransaction[]> {
  const data = await apiRequest<RawRecord[]>(`/payments${buildQuery({ propertyId, customerId })}`)
  return data.map(normalizeTransaction)
}

export async function getElectricityBills(propertyId?: string, unitId?: string): Promise<ElectricityBill[]> {
  const data = await apiRequest<RawRecord[]>(`/electricity${buildQuery({ propertyId, unitId })}`)
  return data.map(normalizeElectricityBill)
}

export async function recordElectricityReading(
  payload: RecordElectricityReadingPayload
): Promise<ElectricityBill> {
  const data = await apiRequest<RawRecord>('/electricity', {
    method: 'POST',
    body: payload,
  })
  return normalizeElectricityBill(data)
}

export async function payElectricityBill(payload: PayElectricityBillPayload): Promise<PaymentTransaction> {
  const data = await apiRequest<RawRecord>('/electricity/pay', {
    method: 'POST',
    body: payload,
  })
  return normalizeTransaction(data)
}

export async function getSettings(): Promise<SystemSettings> {
  return apiRequest<SystemSettings>('/admin/settings')
}

// ---------- Operations ----------

export async function getMaintenance(propertyId?: string): Promise<MaintenanceRequest[]> {
  const data = await apiRequest<RawRecord[]>(`/operations/maintenance${buildQuery({ propertyId })}`)
  return data.map(normalizeMaintenance)
}

export async function updateMaintenance(
  id: string,
  payload: UpdateMaintenancePayload
): Promise<MaintenanceRequest> {
  const data = await apiRequest<RawRecord>(`/operations/maintenance/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  })
  return normalizeMaintenance(data)
}

export async function getComplaints(propertyId?: string): Promise<Complaint[]> {
  const data = await apiRequest<RawRecord[]>(`/operations/complaints${buildQuery({ propertyId })}`)
  return data.map(normalizeComplaint)
}

export async function updateComplaint(id: string, payload: UpdateComplaintPayload): Promise<Complaint> {
  const data = await apiRequest<RawRecord>(`/operations/complaints/${encodeURIComponent(id)}`, {
    method: 'PUT',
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

export async function updateVisitorStatus(id: string, status: VisitorStatus): Promise<VisitorRecord> {
  const data = await apiRequest<RawRecord>(`/operations/visitors/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
  })
  return normalizeVisitor(data)
}

export async function getAnnouncements(propertyId?: string): Promise<Announcement[]> {
  const data = await apiRequest<RawRecord[]>(`/operations/announcements${buildQuery({ propertyId })}`)
  return data.map(normalizeAnnouncement)
}

export async function createAnnouncement(payload: CreateAnnouncementPayload): Promise<Announcement> {
  const data = await apiRequest<RawRecord>('/operations/announcements', {
    method: 'POST',
    body: payload,
  })
  return normalizeAnnouncement(data)
}

export async function updateAnnouncement(
  id: string,
  payload: UpdateAnnouncementPayload
): Promise<Announcement> {
  const data = await apiRequest<RawRecord>(`/operations/announcements/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  })
  return normalizeAnnouncement(data)
}

export async function deleteAnnouncement(id: string): Promise<{ deleted: boolean }> {
  return apiRequest<{ deleted: boolean }>(`/operations/announcements/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function createProperty(payload: {
  name: string
  type: PropertyTypeCode
  ownerName: string
  contactNumber: string
  email: string
  address: string
  city: string
  state: string
  pinCode: string
  totalBuildings?: number
  totalFloors?: number
  totalUnits?: number
  monthlyRevenueTarget?: number
  assignedManagerIds?: string[]
}): Promise<Property> {
  const data = await apiRequest<RawRecord>('/properties', {
    method: 'POST',
    body: {
      ...payload,
      propertyType: payload.type,
    },
  })
  return normalizeProperty(data)
}

export const managerApi = {
  getProperties,
  createProperty,
  getBuildings,
  createBuilding,
  updateBuilding,
  deleteBuilding,
  getFloors,
  createFloor,
  updateFloor,
  deleteFloor,
  getUnits,
  createUnit,
  updateUnit,
  deleteUnit,
  getCustomers,
  onboardCustomer,
  updateCustomer,
  moveOutCustomer,
  getBookings,
  createBooking,
  updateBookingStatus,
  getInvoices,
  createRentInvoice,
  recordPayment,
  getTransactions,
  getElectricityBills,
  recordElectricityReading,
  payElectricityBill,
  getSettings,
  getMaintenance,
  updateMaintenance,
  getComplaints,
  updateComplaint,
  getVisitors,
  createVisitor,
  updateVisitorStatus,
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
}
