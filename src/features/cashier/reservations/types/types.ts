export type ReservationStatus =
  | 'Pending'
  | 'Confirmed'
  | 'CheckedIn'
  | 'Cancelled'
  | 'Rejected'
  | 'Expired'
  | 'NoShow'

export type CashierReservation = {
  reservationId: string
  restaurantId: string
  restaurantName: string
  customerUserRef?: string | null
  requestedAreaId?: string | null
  contactName: string
  phone: string
  partySize: number
  startAt: string
  endAt: string
  holdUntil?: string | null
  status: ReservationStatus | string
  approvedByRef?: string | null
  confirmedAt?: string | null
  cancelledAt?: string | null
  cancelledByRef?: string | null
  assignedRestaurantId?: string | null
  assignedAreaId?: string | null
  assignedAreaName?: string | null
  hasConsistentAssignment: boolean
  tableSessionId?: string | null
  assignedTableIds: string[]
  assignedTableCodes: string[]
}

export type ReservationPageResult = {
  items: CashierReservation[]
  totalCount: number
  page: number
  pageSize: number
}

export type ReservationAreaOption = {
  areaId: string
  areaName: string
}

export type ReservationTableAvailability = {
  tableId: string
  tableCode: string
  capacity: number
  cleaningStatus: string
  isScheduleAvailable: boolean
  reasons: string[]
}

export type ReservationAvailability = {
  restaurantId: string
  areaId: string
  partySize: number
  evaluatedAt: string
  startAt: string
  endAt: string
  holdStartsAt: string
  holdUntil: string
  blockedUntil: string
  availableCapacity: number
  hasEnoughCapacity: boolean
  requiresStaffLayoutReview: boolean
  reasons: string[]
  tables: ReservationTableAvailability[]
}

export type ReservationFilterStatus =
  | 'Pending'
  | 'Confirmed'
  | 'CheckedIn'
  | 'All'
