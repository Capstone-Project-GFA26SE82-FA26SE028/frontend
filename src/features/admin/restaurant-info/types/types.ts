export type Restaurant = {
  restaurantId: string
  restaurantName: string
  address: string
  hotline: string
  taxCode: string | null
  logoUrl: string | null
  timeZone: string
  latitude?: number | null
  longitude?: number | null
  openingHours: { dayOfWeek: number; openAt: string; closeAt: string }[]
}
export type RestaurantResponse<T> = {
  isSuccess: boolean
  message?: string | null
  result: T
}
