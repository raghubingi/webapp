/**
 * Typed Service Interfaces for Future .NET 8 Web API & SQL Server Integration.
 *
 * In Phase 1 (Frontend Prototype), state is managed via Zustand + localStorage.
 * In Phase 2 (Production), implement these interfaces using axios/fetch against
 * ASP.NET Core Web API endpoints with JWT Bearer tokens and RBAC authorization.
 */
import type {
  Announcement,
  Booking,
  Building,
  Complaint,
  CustomerRecord,
  ElectricityBill,
  Floor,
  MaintenanceRequest,
  ManagerRecord,
  PaymentTransaction,
  Property,
  PropertyStatus,
  PropertySubscription,
  RentInvoice,
  RoomUnit,
  SubscriptionPlan,
  SystemSettings,
  UserAccount,
  VisitorRecord,
} from '@/types'
import type { ManagedRole, RoleMenuPermissions } from '@/components/layout/navConfig'

export interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
  timestamp: string
}

export interface PaginatedResult<T> {
  items: T[]
  totalCount: number
  page: number
  pageSize: number
}

export interface IAuthService {
  login(email: string, password: string): Promise<ApiResponse<{ user: UserAccount; accessToken: string; refreshToken: string }>>
  register(payload: { name: string; email: string; phone: string; password: string }): Promise<ApiResponse<UserAccount>>
  forgotPassword(email: string): Promise<ApiResponse<{ resetRequested: boolean }>>
  logout(): Promise<void>
}

export interface IPropertyService {
  getAll(): Promise<ApiResponse<Property[]>>
  getById(id: string): Promise<ApiResponse<Property>>
  create(payload: Omit<Property, 'id' | 'createdAt'>): Promise<ApiResponse<Property>>
  update(id: string, payload: Partial<Property>): Promise<ApiResponse<Property>>
  updateStatus(id: string, status: PropertyStatus): Promise<ApiResponse<Property>>
  delete(id: string): Promise<ApiResponse<{ deleted: boolean }>>
}

export interface IOperationsService {
  getBuildings(propertyId?: string): Promise<ApiResponse<Building[]>>
  getFloors(buildingId?: string): Promise<ApiResponse<Floor[]>>
  getUnits(propertyId?: string): Promise<ApiResponse<RoomUnit[]>>
  getCustomers(propertyId?: string): Promise<ApiResponse<CustomerRecord[]>>
  getBookings(propertyId?: string): Promise<ApiResponse<Booking[]>>
  getInvoices(customerId?: string): Promise<ApiResponse<RentInvoice[]>>
  getElectricityBills(propertyId?: string, unitId?: string): Promise<ApiResponse<ElectricityBill[]>>
  recordElectricityReading(payload: {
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
  }): Promise<ApiResponse<ElectricityBill>>
  payElectricityBill(payload: {
    billId: string
    payerName: string
    customerId?: string
    method?: PaymentTransaction['method']
  }): Promise<ApiResponse<PaymentTransaction>>
  getTransactions(propertyId?: string): Promise<ApiResponse<PaymentTransaction[]>>
  getMaintenance(propertyId?: string): Promise<ApiResponse<MaintenanceRequest[]>>
  getComplaints(propertyId?: string): Promise<ApiResponse<Complaint[]>>
  getVisitors(propertyId?: string): Promise<ApiResponse<VisitorRecord[]>>
  getAnnouncements(propertyId?: string): Promise<ApiResponse<Announcement[]>>
}

export interface IAdminService {
  getManagers(): Promise<ApiResponse<ManagerRecord[]>>
  getPlans(): Promise<ApiResponse<SubscriptionPlan[]>>
  getSubscriptions(): Promise<ApiResponse<PropertySubscription[]>>
  getSettings(): Promise<ApiResponse<SystemSettings>>
  updateSettings(patch: Partial<SystemSettings>): Promise<ApiResponse<SystemSettings>>
  getRolePermissions(): Promise<ApiResponse<RoleMenuPermissions>>
  updateRolePermissions(role: ManagedRole, permissions: Record<string, boolean>): Promise<ApiResponse<RoleMenuPermissions>>
}
