export type UserRole = 'SUPER_ADMIN' | 'MANAGER' | 'CUSTOMER'

export type PropertyTypeCode =
  | 'PG'
  | 'HOSTEL'
  | 'APARTMENT'
  | 'GATED_COMMUNITY'
  | 'COLIVING'
  | 'COMMERCIAL'
  | 'OFFICE'

export type PropertyStatus = 'Active' | 'Pending Approval' | 'Suspended' | 'Rejected'
export type EntityStatus = 'Active' | 'Inactive' | 'Suspended'
export type OccupancyStatus = 'Occupied' | 'Available' | 'Partially Occupied' | 'Maintenance'
export type PaymentStatus = 'Paid' | 'Pending' | 'Overdue' | 'Refunded' | 'Failed'
export type MaintenanceStatus = 'Open' | 'Assigned' | 'In Progress' | 'Resolved' | 'Closed'
export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Urgent'
export type ComplaintStatus = 'Open' | 'Under Review' | 'In Progress' | 'Resolved' | 'Closed'
export type BookingStatus = 'Confirmed' | 'Pending' | 'Checked In' | 'Cancelled' | 'Completed'
export type VisitorStatus = 'Expected' | 'Checked In' | 'Checked Out' | 'Cancelled'

export interface UserAccount {
  id: string
  name: string
  email: string
  phone: string
  role: UserRole
  avatarInitials: string
  status: EntityStatus
  designation?: string
  address?: string
  joinedDate: string
  passwordDemo: string
  assignedPropertyIds?: string[]
  customerId?: string
  managerId?: string
  notificationPreferences?: {
    email: boolean
    sms: boolean
    push: boolean
    rentReminders: boolean
    maintenanceUpdates: boolean
    announcements: boolean
  }
}

export interface PropertyTypeDefinition {
  code: PropertyTypeCode
  name: string
  description: string
  enabled: boolean
  buildingLabel: string
  buildingPlural: string
  floorLabel: string
  unitLabel: string
  unitPlural: string
  residentLabel: string
  residentPlural: string
  supportsBeds: boolean
  supportsSharedFacilities: boolean
  supportsLeaseDetails: boolean
  supportsMaintenanceCharges: boolean
  supportsVisitorManagement: boolean
  hierarchy: string[]
  defaultAmenities: string[]
}

export interface Property {
  id: string
  name: string
  type: PropertyTypeCode
  ownerName: string
  contactNumber: string
  email: string
  address: string
  city: string
  state: string
  pinCode: string
  totalBuildings: number
  totalFloors: number
  totalUnits: number
  status: PropertyStatus
  createdAt: string
  subscriptionId?: string
  assignedManagerIds: string[]
  amenities: string[]
  monthlyRevenueTarget: number
  documents: {
    id: string
    name: string
    type: string
    uploadedAt: string
    size: string
  }[]
}

export interface Building {
  id: string
  propertyId: string
  name: string
  code: string
  totalFloors: number
  totalUnits: number
  addressNote?: string
  status: EntityStatus
  createdAt: string
}

export interface Floor {
  id: string
  propertyId: string
  buildingId: string
  floorNumber: number
  name: string
  totalUnits: number
  status: EntityStatus
}

export interface Bed {
  id: string
  bedNumber: string
  status: 'Available' | 'Occupied' | 'Maintenance'
  monthlyRent: number
  customerId?: string
  customerName?: string
}

export interface RoomUnit {
  id: string
  propertyId: string
  buildingId: string
  floorId: string
  unitNumber: string
  meterNumber?: string
  loadLimit?: number
  category: string // e.g., "Single Sharing", "3-Sharing", "2 BHK", "3 BHK", "Executive Suite", "Retail Shop"
  areaSqFt: number
  monthlyRent: number
  depositAmount: number
  maintenanceCharge?: number
  status: OccupancyStatus
  beds: Bed[]
  customerId?: string
  customerName?: string
  amenities: string[]
  leaseStartDate?: string
  leaseEndDate?: string
}

export interface ManagerRecord {
  id: string
  name: string
  email: string
  phone: string
  employeeCode: string
  city: string
  status: EntityStatus
  assignedPropertyIds: string[]
  joinedDate: string
  lastActive: string
}

export interface CustomerRecord {
  id: string
  fullName: string
  phone: string
  email: string
  address: string
  idDocumentType: 'Aadhaar' | 'PAN' | 'Passport' | 'Driving License' | 'Company GST'
  idDocumentNumber: string
  idDocumentFileName?: string
  propertyId: string
  buildingId: string
  floorId: string
  unitId: string
  bedId?: string
  moveInDate: string
  moveOutDate?: string
  agreementStartDate: string
  agreementEndDate: string
  deposit: number
  monthlyRent: number
  outstandingBalance: number
  nextDueDate: string
  status: 'Active' | 'Onboarding' | 'Notice Period' | 'Moved Out' | 'Inactive'
  residentType: 'Tenant' | 'Owner' | 'PG Occupant' | 'Business Tenant'
  emergencyContact?: string
  documents: {
    id: string
    name: string
    category: 'ID Proof' | 'Agreement' | 'Receipt' | 'Other'
    uploadedAt: string
    size: string
  }[]
}

export interface Booking {
  id: string
  bookingNumber: string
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
  tokenAmount: number
  status: BookingStatus
  createdAt: string
  notes?: string
}

export interface SubscriptionPlan {
  id: string
  name: string
  code: string
  priceMonthly: number
  priceYearly: number
  maxProperties: number
  maxUnits: number
  maxManagers: number
  features: string[]
  isPopular?: boolean
  status: EntityStatus
}

export interface PropertySubscription {
  id: string
  propertyId: string
  planId: string
  billingCycle: 'Monthly' | 'Yearly'
  amount: number
  startDate: string
  endDate: string
  autoRenew: boolean
  status: 'Active' | 'Expiring Soon' | 'Expired' | 'Cancelled'
}

export interface RentInvoice {
  id: string
  invoiceNumber: string
  customerId: string
  propertyId: string
  unitId: string
  meterNumber?: string
  billingMonth: string
  rentAmount: number
  maintenanceAmount: number
  lateFee: number
  totalAmount: number
  paidAmount: number
  dueDate: string
  status: PaymentStatus
  createdAt: string
}

export interface ElectricityBill {
  id: string
  billNumber: string
  propertyId: string
  unitId: string
  meterNumber?: string
  billingMonth: string
  previousReading: number
  currentReading: number
  unitsConsumed: number
  ratePerUnit: number
  fixedCharge: number
  loadLimit?: number
  totalAmount: number
  status: PaymentStatus
  dueDate: string
  recordedAt: string
  paidAt?: string
  notes?: string
}

export interface PaymentTransaction {
  id: string
  transactionRef: string
  receiptNumber: string
  type: 'Rent' | 'Deposit' | 'Subscription' | 'Maintenance' | 'Electricity'
  propertyId: string
  customerId?: string
  invoiceId?: string
  payerName: string
  amount: number
  method: 'UPI (Demo)' | 'Credit/Debit Card (Demo)' | 'Net Banking (Demo)' | 'Bank Transfer (Demo)' | 'Cash (Recorded)'
  status: PaymentStatus
  paidAt: string
  notes?: string
}

export interface MaintenanceRequest {
  id: string
  ticketNumber: string
  propertyId: string
  unitId: string
  customerId: string
  title: string
  category: 'Electrical' | 'Plumbing' | 'HVAC / AC' | 'Carpentry' | 'Internet / Wi-Fi' | 'Housekeeping' | 'Lift / Common Area' | 'Other'
  description: string
  priority: PriorityLevel
  status: MaintenanceStatus
  assignedTechnician?: string
  estimatedCost?: number
  createdAt: string
  updatedAt: string
  resolutionNotes?: string
}

export interface Complaint {
  id: string
  complaintNumber: string
  propertyId: string
  unitId?: string
  customerId: string
  subject: string
  category: 'Billing' | 'Noise / Discipline' | 'Security' | 'Cleanliness' | 'Amenities' | 'Staff Behavior' | 'Other'
  description: string
  priority: PriorityLevel
  status: ComplaintStatus
  createdAt: string
  updatedAt: string
  history: {
    timestamp: string
    actor: string
    note: string
    status: ComplaintStatus
  }[]
}

export interface VisitorRecord {
  id: string
  propertyId: string
  customerId?: string
  unitId?: string
  visitorName: string
  phone: string
  purpose: string
  vehicleNumber?: string
  expectedDate: string
  checkInTime?: string
  checkOutTime?: string
  status: VisitorStatus
  passCode: string
}

export interface Announcement {
  id: string
  propertyId: string // 'ALL' for platform-wide or specific propertyId
  title: string
  content: string
  category: 'General' | 'Maintenance' | 'Billing' | 'Event' | 'Emergency'
  authorName: string
  authorRole: UserRole
  publishedAt: string
  status: 'Published' | 'Draft'
  pinned?: boolean
}

export interface AppNotification {
  id: string
  targetRole: UserRole | 'ALL'
  targetUserId?: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'danger'
  createdAt: string
  read: boolean
  link?: string
}

export interface AuditLog {
  id: string
  actorName: string
  actorRole: UserRole
  action: string
  module: string
  target: string
  timestamp: string
  ipAddress: string
}

export interface SystemSettings {
  platformName: string
  supportEmail: string
  supportPhone: string
  defaultCurrency: string
  taxRatePercent: number
  lateFeePerDay: number
  electricityRatePerUnit: number
  electricityLoadLimit: number
  autoApproveProperties: boolean
  maintenanceMode: boolean
  emailNotificationsEnabled: boolean
  smsNotificationsEnabled: boolean
  fcmPushEnabled: boolean
}
