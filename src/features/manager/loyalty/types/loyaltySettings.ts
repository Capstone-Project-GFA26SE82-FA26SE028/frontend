export type LoyaltyTier = {
  loyaltyTierId: string
  loyaltyTierCode: string
  loyaltyTierName: string
  requiredSpend: number
  discountPercent: number
}

export type LoyaltyPolicy = {
  policyId: string
  restaurantId: string
  version: number
  spendPerPoint: number
  moneyPerRedeemedPoint: number
  effectiveFrom: string
}

export type TierInput = Omit<LoyaltyTier, 'loyaltyTierId'>
export type PolicyInput = Pick<LoyaltyPolicy, 'spendPerPoint' | 'moneyPerRedeemedPoint'>

export type LoyaltySettingsResponse<T> = {
  isSuccess: boolean
  message?: string | null
  result?: T | null
}
