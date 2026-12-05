type LoyaltyMember = {
  customerId: string
  normalizedPhone: string
  customerName: string
  loyaltyTierId: string
  loyaltyTierName: string
  loyaltyTierCode: string
  discountPercent: number
  availablePoints: number
  totalSpent: number
  moneyPerRedeemedPoint: number
}

type LoyaltyMembersPage = {
  items: LoyaltyMember[]
  totalCount: number
  page: number
  pageSize: number
}

export type LoyaltyMembersResponse = {
  isSuccess: boolean
  message?: string | null
  result?: LoyaltyMembersPage | null
}
