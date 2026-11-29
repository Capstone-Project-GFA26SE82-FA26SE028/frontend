export type AuthUser = {
  userId: string
  roleId: string
  userName: string
  email: string
  fullName?: string | null
  avatarUrl?: string | null
  isActive: boolean
  restaurantId?: string | null
  restaurantName?: string | null
  restaurantLogoUrl?: string | null
  provisioningPending?: boolean
}
export type AuthSession = {
  user: AuthUser
  accessToken: string
  refreshToken: string
  sessionId: string
  expiresAt: string
  sessionExpiresAt: string
}
export type AuthResponse<T> = {
  isSuccess: boolean
  message?: string | null
  result: T
}
export type LoginInput = { email: string; password: string }
export type RegisterInput = {
  fullName: string
  userName: string
  email: string
  phoneNumber: string
  password: string
}
export type RegisterFormValues = RegisterInput & { confirmPassword: string }
