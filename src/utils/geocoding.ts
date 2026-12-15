export type AddressSuggestion = {
  displayName: string
  latitude?: string | null
  longitude?: string | null
  placeId?: string | null
  isApproximate?: boolean
}

export type ResolvedAddress = {
  displayName: string
  latitude: string
  longitude: string
  isApproximate?: boolean
}

export type CoordinateBias = {
  latitude: number
  longitude: number
}

type ApiResponse<T> = {
  isSuccess?: boolean
  result?: T
}

function mapsApiBase() {
  return (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')
}

function appendBiasParams(params: URLSearchParams, bias?: CoordinateBias | null) {
  if (
    !bias ||
    !Number.isFinite(bias.latitude) ||
    !Number.isFinite(bias.longitude) ||
    bias.latitude < -90 ||
    bias.latitude > 90 ||
    bias.longitude < -180 ||
    bias.longitude > 180
  ) {
    return
  }
  params.set('lat', bias.latitude.toFixed(6))
  params.set('lng', bias.longitude.toFixed(6))
}

export async function searchVietnamAddressSuggestions(
  query: string,
  signal?: AbortSignal,
  bias?: CoordinateBias | null,
): Promise<AddressSuggestion[]> {
  const trimmed = query.trim()
  if (trimmed.length < 3) return []

  const params = new URLSearchParams({ q: trimmed })
  appendBiasParams(params, bias)

  const response = await fetch(`${mapsApiBase()}/maps/autocomplete?${params}`, {
    signal,
  })
  if (!response.ok) return []

  const payload = (await response.json()) as ApiResponse<AddressSuggestion[]>
  return payload.isSuccess && Array.isArray(payload.result) ? payload.result : []
}

export async function resolveAddressSuggestion(
  item: AddressSuggestion,
  signal?: AbortSignal,
  bias?: CoordinateBias | null,
): Promise<ResolvedAddress | null> {
  if (item.latitude && item.longitude) {
    return {
      displayName: item.displayName,
      latitude: item.latitude,
      longitude: item.longitude,
      isApproximate: item.isApproximate,
    }
  }

  if (item.placeId) {
    const params = new URLSearchParams({ placeId: item.placeId })
    const response = await fetch(`${mapsApiBase()}/maps/place?${params}`, {
      signal,
    })
    if (response.ok) {
      const payload = (await response.json()) as ApiResponse<AddressSuggestion>
      if (payload.isSuccess && payload.result?.latitude && payload.result.longitude) {
        return {
          displayName: payload.result.displayName || item.displayName,
          latitude: payload.result.latitude,
          longitude: payload.result.longitude,
          isApproximate: payload.result.isApproximate,
        }
      }
    }
  }

  return geocodeVietnamAddress(item.displayName, signal, bias)
}

export async function geocodeVietnamAddress(
  query: string,
  signal?: AbortSignal,
  bias?: CoordinateBias | null,
): Promise<ResolvedAddress | null> {
  const trimmed = query.trim()
  if (!trimmed) return null

  const params = new URLSearchParams({ address: trimmed })
  appendBiasParams(params, bias)

  const response = await fetch(`${mapsApiBase()}/maps/geocode?${params}`, {
    signal,
  })
  if (!response.ok) return null

  const payload = (await response.json()) as ApiResponse<AddressSuggestion | null>
  const found = payload.isSuccess ? payload.result : null
  if (!found?.latitude || !found?.longitude) return null

  return {
    displayName: found.displayName || trimmed,
    latitude: found.latitude,
    longitude: found.longitude,
    isApproximate: found.isApproximate,
  }
}

export async function reverseGeocodeCoordinates(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<string | null> {
  const params = new URLSearchParams({
    lat: latitude.toFixed(6),
    lng: longitude.toFixed(6),
  })
  const response = await fetch(`${mapsApiBase()}/maps/reverse?${params}`, {
    signal,
  })
  if (!response.ok) return null

  const payload = (await response.json()) as ApiResponse<{ address?: string | null }>
  return payload.isSuccess ? payload.result?.address?.trim() || null : null
}

function getPosition(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options)
  })
}

export async function getCurrentBrowserCoordinates(): Promise<{
  latitude: string
  longitude: string
}> {
  if (!navigator.geolocation) {
    throw new Error('Trình duyệt không hỗ trợ lấy vị trí hiện tại.')
  }

  try {
    const position = await getPosition({
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 0,
    })
    return {
      latitude: position.coords.latitude.toFixed(6),
      longitude: position.coords.longitude.toFixed(6),
    }
  } catch (firstError) {
    const err = firstError as GeolocationPositionError
    if (err.code !== err.PERMISSION_DENIED) {
      try {
        const fallback = await getPosition({
          enableHighAccuracy: false,
          timeout: 8000,
          maximumAge: 30000,
        })
        return {
          latitude: fallback.coords.latitude.toFixed(6),
          longitude: fallback.coords.longitude.toFixed(6),
        }
      } catch (secondError) {
        return throwGeoError(secondError as GeolocationPositionError)
      }
    }
    return throwGeoError(err)
  }
}

function throwGeoError(error: GeolocationPositionError): never {
  const message =
    error.code === error.PERMISSION_DENIED
      ? 'Trình duyệt đang chặn quyền truy cập vị trí (hoặc cần mở qua localhost / HTTPS). Hãy cấp quyền Location rồi thử lại.'
      : error.code === error.POSITION_UNAVAILABLE
        ? 'Thiết bị hoặc Windows chưa bật dịch vụ định vị (Location services) để lấy vị trí hiện tại.'
        : 'Hết thời gian chờ lấy vị trí hiện tại. Vui lòng thử lại hoặc nhập địa chỉ.'
  throw new Error(message)
}
