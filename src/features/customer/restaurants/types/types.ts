export type RestaurantOpeningHour = {
  dayOfWeek: number
  openAt: string
  closeAt: string
}

export type OnlineRestaurant = {
  restaurantId: string
  restaurantName: string
  address: string
  hotline: string
  logoUrl: string | null
  timeZone?: string
  latitude?: number | null
  longitude?: number | null
  openingHours?: RestaurantOpeningHour[]
}

export type RestaurantPage = {
  items: OnlineRestaurant[]
  totalCount: number
  page: number
  pageSize: number
}

export type RestaurantResponse = {
  isSuccess: boolean
  message?: string | null
  result: RestaurantPage
}
