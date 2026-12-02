import type {
  AuditLog,
  Complaint,
  ComplaintStatus,
  CustomerRecord,
  ElectricityBill,
  EntityStatus,
  ManagerRecord,
  PaymentTransaction,
  PriorityLevel,
  Property,
  PropertyStatus,
  PropertySubscription,
  PropertyTypeCode,
  PropertyTypeDefinition,
  SubscriptionPlan,
  SystemSettings,
} from '@/types'
import type { ManagedRole, RoleMenuPermissions } from '@/components/layout/navConfig'
import { apiRequest } from './client'

// ---------- Normalizers (bridge ASP.NET camelCase entities to frontend types) ----------

type RawRecord = Record<string, unknown>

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
    createdAt: String(raw.createdAt ?? '').slice(0, 10),
    subscriptionId: raw.subscriptionId ? String(raw.subscriptionId) : undefined,
    assignedManagerIds: Array.isArray(raw.assignedManagerIds) ? (raw.assignedManagerIds as string[]) : [],
    amenities: Array.isArray(raw.amenities) ? (raw.amenities as string[]) : [],
    monthlyRevenueTarget: Number(raw.monthlyRevenueTarget ?? 0),
    documents: Array.isArray(raw.documents) ? (raw.documents as Property['documents']) : [],
  }
}

function normalizePropertyType(raw: RawRecord): PropertyTypeDefinition {
  return {
    code: String(raw.code ?? 'PG') as PropertyTypeCode,
    name: String(raw.name ?? ''),
    description: String(raw.description ?? ''),
    enabled: Boolean(raw.enabled ?? true),
    buildingLabel: String(raw.buildingLabel ?? 'Building'),
    buildingPlural: String(raw.buildingPlural ?? 'Buildings'),
    floorLabel: String(raw.floorLabel ?? 'Floor'),
    unitLabel: String(raw.unitLabel ?? 'Unit'),
    unitPlural: String(raw.unitPlural ?? 'Units'),
    residentLabel: String(raw.residentLabel ?? 'Resident'),
    residentPlural: String(raw.residentPlural ?? 'Residents'),
    supportsBeds: Boolean(raw.supportsBeds ?? false),
    supportsSharedFacilities: Boolean(raw.supportsSharedFacilities ?? false),
    supportsLeaseDetails: Boolean(raw.supportsLeaseDetails ?? false),
    supportsMaintenanceCharges: Boolean(raw.supportsMaintenanceCharges ?? false),
    supportsVisitorManagement: Boolean(raw.supportsVisitorManagement ?? true),
    hierarchy: Array.isArray(raw.hierarchy) ? (raw.hierarchy as string[]) : ['Property', 'Building', 'Floor', 'Unit'],
    defaultAmenities: Array.isArray(raw.defaultAmenities) ? (raw.defaultAmenities as string[]) : [],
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
    joinedDate: String(raw.joinedDate ?? '').slice(0, 10),
    lastActive: String(raw.lastActive ?? raw.joinedDate ?? '').slice(0, 10),
  }
}

function normalizeCustomer(raw: RawRecord): CustomerRecord {
  return {
    ...(raw as unknown as CustomerRecord),
    moveInDate: String(raw.moveInDate ?? '').slice(0, 10),
    moveOutDate: raw.moveOutDate ? String(raw.moveOutDate).slice(0, 10) : undefined,
    agreementStartDate: String(raw.agreementStartDate ?? '').slice(0, 10),
    agreementEndDate: String(raw.agreementEndDate ?? '').slice(0, 10),
    nextDueDate: String(raw.nextDueDate ?? '').slice(0, 10),
    documents: Array.isArray(raw.documents) ? (raw.documents as CustomerRecord['documents']) : [],
  }
}

function normalizePlan(raw: RawRecord): SubscriptionPlan {
  return {
    id: String(raw.id ?? ''),
    name: String(raw.name ?? ''),
    code: String(raw.code ?? ''),
    priceMonthly: Number(raw.priceMonthly ?? 0),
    priceYearly: Number(raw.priceYearly ?? 0),
    maxProperties: Number(raw.maxProperties ?? 1),
    maxUnits: Number(raw.maxUnits ?? 0),
    maxManagers: Number(raw.maxManagers ?? 1),
    features: Array.isArray(raw.features) ? (raw.features as string[]) : [],
    isPopular: Boolean(raw.isPopular ?? false),
    status: (raw.status ?? 'Active') as EntityStatus,
  }
}

function normalizeSubscription(raw: RawRecord): PropertySubscription {
  return {
    ...(raw as unknown as PropertySubscription),
    startDate: String(raw.startDate ?? '').slice(0, 10),
    endDate: String(raw.endDate ?? '').slice(0, 10),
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
    status: (raw.status ?? 'Paid') as PaymentTransaction['status'],
    paidAt: String(raw.paidAt ?? ''),
    notes: raw.notes ? String(raw.notes) : undefined,
  }
}

function normalizeElectricityBill(raw: RawRecord): ElectricityBill {
  return {
    ...(raw as unknown as ElectricityBill),
    dueDate: String(raw.dueDate ?? '').slice(0, 10),
    recordedAt: String(raw.recordedAt ?? '').slice(0, 10),
    paidAt: raw.paidAt ? String(raw.paidAt) : undefined,
  }
}

function normalizeComplaint(raw: RawRecord): Complaint {
  return {
    ...(raw as unknown as Complaint),
    history: Array.isArray(raw.history) ? (raw.history as Complaint['history']) : [],
  }
}

function normalizeAuditLog(raw: RawRecord): AuditLog {
  return {
    id: String(raw.id ?? ''),
    actorName: String(raw.actorName ?? ''),
    actorRole: (raw.actorRole ?? 'SUPER_ADMIN') as AuditLog['actorRole'],
    action: String(raw.action ?? ''),
    module: String(raw.module ?? ''),
    target: String(raw.target ?? ''),
    timestamp: String(raw.timestamp ?? raw.createdAt ?? ''),
    ipAddress: String(raw.ipAddress ?? ''),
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

export interface CreatePropertyPayload {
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
  status?: PropertyStatus
  monthlyRevenueTarget?: number
}

export type UpdatePropertyPayload = Partial<CreatePropertyPayload>

export interface CreateManagerPayload {
  name: string
  email: string
  phone: string
  employeeCode: string
  city: string
  status?: EntityStatus
  assignedPropertyIds?: string[]
}

export type UpdateManagerPayload = Partial<CreateManagerPayload>

export interface CreatePlanPayload {
  name: string
  code: string
  priceMonthly: number
  priceYearly: number
  maxProperties: number
  maxUnits: number
  maxManagers: number
  features?: string[]
  isPopular?: boolean
  status?: EntityStatus
}

export type UpdatePlanPayload = Partial<CreatePlanPayload>

export interface SettleElectricityBillPayload {
  billId: string
  payerName: string
  customerId?: string
  method?: PaymentTransaction['method']
}

export interface UpdateComplaintPayload {
  status?: ComplaintStatus
  priority?: PriorityLevel
  note?: string
  actor?: string
}

// ---------- Properties & Property Types ----------

export async function getProperties(): Promise<Property[]> {
  const data = await apiRequest<RawRecord[]>('/properties')
  return data.map(normalizeProperty)
}

export async function createProperty(payload: CreatePropertyPayload): Promise<Property> {
  const data = await apiRequest<RawRecord>('/properties', {
    method: 'POST',
    body: {
      ...payload,
      propertyType: payload.type,
    },
  })
  return normalizeProperty(data)
}

export async function updateProperty(id: string, payload: UpdatePropertyPayload): Promise<Property> {
  const data = await apiRequest<RawRecord>(`/properties/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: {
      ...payload,
      ...(payload.type ? { propertyType: payload.type } : {}),
    },
  })
  return normalizeProperty(data)
}

export async function updatePropertyStatus(id: string, status: PropertyStatus): Promise<Property> {
  const data = await apiRequest<RawRecord>(`/properties/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { status },
  })
  return normalizeProperty(data)
}

export async function deleteProperty(id: string): Promise<{ deleted: boolean }> {
  return apiRequest<{ deleted: boolean }>(`/properties/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function getPropertyTypes(): Promise<PropertyTypeDefinition[]> {
  const data = await apiRequest<RawRecord[]>('/admin/property-types')
  return data.map(normalizePropertyType)
}

export async function togglePropertyType(code: PropertyTypeCode): Promise<PropertyTypeDefinition> {
  const data = await apiRequest<RawRecord>(`/admin/property-types/${encodeURIComponent(code)}/toggle`, {
    method: 'PATCH',
  })
  return normalizePropertyType(data)
}

// ---------- Managers & Customers ----------

export async function getManagers(): Promise<ManagerRecord[]> {
  const data = await apiRequest<RawRecord[]>('/admin/managers')
  return data.map(normalizeManager)
}

export async function createManager(payload: CreateManagerPayload): Promise<ManagerRecord> {
  const data = await apiRequest<RawRecord>('/admin/managers', {
    method: 'POST',
    body: {
      ...payload,
      fullName: payload.name,
    },
  })
  return normalizeManager(data)
}

export async function updateManager(id: string, payload: UpdateManagerPayload): Promise<ManagerRecord> {
  const data = await apiRequest<RawRecord>(`/admin/managers/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: {
      ...payload,
      ...(payload.name ? { fullName: payload.name } : {}),
    },
  })
  return normalizeManager(data)
}

export async function assignManagerProperties(id: string, propertyIds: string[]): Promise<ManagerRecord> {
  const data = await apiRequest<RawRecord>(`/admin/managers/${encodeURIComponent(id)}/assign`, {
    method: 'PUT',
    body: { propertyIds },
  })
  return normalizeManager(data)
}

export async function getCustomers(propertyId?: string): Promise<CustomerRecord[]> {
  const data = await apiRequest<RawRecord[]>(`/customers${buildQuery({ propertyId })}`)
  return data.map(normalizeCustomer)
}

// ---------- Plans & Subscriptions ----------

export async function getPlans(): Promise<SubscriptionPlan[]> {
  const data = await apiRequest<RawRecord[]>('/admin/plans')
  return data.map(normalizePlan)
}

export async function createPlan(payload: CreatePlanPayload): Promise<SubscriptionPlan> {
  const data = await apiRequest<RawRecord>('/admin/plans', {
    method: 'POST',
    body: payload,
  })
  return normalizePlan(data)
}

export async function updatePlan(id: string, payload: UpdatePlanPayload): Promise<SubscriptionPlan> {
  const data = await apiRequest<RawRecord>(`/admin/plans/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  })
  return normalizePlan(data)
}

export async function getSubscriptions(): Promise<PropertySubscription[]> {
  const data = await apiRequest<RawRecord[]>('/admin/subscriptions')
  return data.map(normalizeSubscription)
}

export async function renewSubscription(
  id: string,
  billingCycle?: 'Monthly' | 'Yearly'
): Promise<PropertySubscription> {
  const data = await apiRequest<RawRecord>(`/admin/subscriptions/${encodeURIComponent(id)}/renew`, {
    method: 'POST',
    body: billingCycle ? { billingCycle } : {},
  })
  return normalizeSubscription(data)
}

// ---------- Finance & Electricity ----------

export async function getTransactions(propertyId?: string, customerId?: string): Promise<PaymentTransaction[]> {
  const data = await apiRequest<RawRecord[]>(`/payments${buildQuery({ propertyId, customerId })}`)
  return data.map(normalizeTransaction)
}

export async function refundTransaction(id: string, reason?: string): Promise<PaymentTransaction> {
  const data = await apiRequest<RawRecord>(`/payments/${encodeURIComponent(id)}/refund`, {
    method: 'POST',
    body: reason ? { reason } : {},
  })
  return normalizeTransaction(data)
}

export async function getElectricityBills(propertyId?: string, unitId?: string): Promise<ElectricityBill[]> {
  const data = await apiRequest<RawRecord[]>(`/electricity${buildQuery({ propertyId, unitId })}`)
  return data.map(normalizeElectricityBill)
}

export async function settleElectricityBill(payload: SettleElectricityBillPayload): Promise<PaymentTransaction> {
  const data = await apiRequest<RawRecord>('/electricity/pay', {
    method: 'POST',
    body: payload,
  })
  return normalizeTransaction(data)
}

// ---------- Operations, Settings & Permissions ----------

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

export async function getAuditLogs(): Promise<AuditLog[]> {
  const data = await apiRequest<RawRecord[]>('/admin/audit-logs')
  return data.map(normalizeAuditLog)
}

export async function getSettings(): Promise<SystemSettings> {
  return apiRequest<SystemSettings>('/admin/settings')
}

export async function updateSettings(patch: Partial<SystemSettings>): Promise<SystemSettings> {
  return apiRequest<SystemSettings>('/admin/settings', {
    method: 'PUT',
    body: patch,
  })
}

export async function getRolePermissions(): Promise<RoleMenuPermissions> {
  return apiRequest<RoleMenuPermissions>('/admin/permissions')
}

export async function updateRolePermissions(
  role: ManagedRole,
  permissions: Record<string, boolean>
): Promise<RoleMenuPermissions> {
  return apiRequest<RoleMenuPermissions>('/admin/permissions', {
    method: 'PUT',
    body: { role, permissions },
  })
}

export const adminApi = {
  getProperties,
  createProperty,
  updateProperty,
  updatePropertyStatus,
  deleteProperty,
  getPropertyTypes,
  togglePropertyType,
  getManagers,
  createManager,
  updateManager,
  assignManagerProperties,
  getCustomers,
  getPlans,
  createPlan,
  updatePlan,
  getSubscriptions,
  renewSubscription,
  getTransactions,
  refundTransaction,
  getElectricityBills,
  settleElectricityBill,
  getComplaints,
  updateComplaint,
  getAuditLogs,
  getSettings,
  updateSettings,
  getRolePermissions,
  updateRolePermissions,
}
