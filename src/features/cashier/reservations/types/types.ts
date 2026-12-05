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

export type ReservationFilterStatus =
  | 'Pending'
  | 'Confirmed'
  | 'CheckedIn'
  | 'All'
