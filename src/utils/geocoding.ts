export type AddressSuggestion = {
  displayName: string
  latitude: string
  longitude: string
}

type NominatimRow = {
  display_name?: string
  lat?: string
  lon?: string
}

type NominatimReverseRow = {
  display_name?: string
}

export async function searchVietnamAddressSuggestions(
  query: string,
  signal?: AbortSignal,
): Promise<AddressSuggestion[]> {
  const trimmed = query.trim()
  if (trimmed.length < 4) return []

  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=vn&q=${encodeURIComponent(trimmed)}`,
    { signal },
  )
  if (!response.ok) return []

  const rows = (await response.json()) as NominatimRow[]
  return rows
    .filter((row) => row.display_name && row.lat && row.lon)
    .map((row) => ({
      displayName: row.display_name!,
      latitude: Number(row.lat).toFixed(6),
      longitude: Number(row.lon).toFixed(6),
    }))
}

export async function geocodeVietnamAddress(
  query: string,
  signal?: AbortSignal,
): Promise<AddressSuggestion | null> {
  const trimmed = query.trim()
  if (!trimmed) return null

  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=vn&q=${encodeURIComponent(trimmed)}`,
    { signal },
  )
  if (!response.ok) return null

  const rows = (await response.json()) as NominatimRow[]
  const first = rows[0]
  if (!first?.lat || !first?.lon) return null

  return {
    displayName: first.display_name || trimmed,
    latitude: Number(first.lat).toFixed(6),
    longitude: Number(first.lon).toFixed(6),
  }
}

export async function reverseGeocodeCoordinates(
  latitude: number,
  longitude: number,
  signal?: AbortSignal,
): Promise<string | null> {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
    { signal },
  )
  if (!response.ok) return null

  const row = (await response.json()) as NominatimReverseRow
  return row.display_name?.trim() || null
}

export function getCurrentBrowserCoordinates(): Promise<{
  latitude: string
  longitude: string
}> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Trình duyệt không hỗ trợ lấy vị trí hiện tại.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
        })
      },
      (error) => {
        const message =
          error.code === error.PERMISSION_DENIED
            ? 'Trình duyệt đang chặn quyền truy cập vị trí (hoặc cần mở qua localhost / HTTPS). Hãy cấp quyền Location rồi thử lại.'
            : error.code === error.POSITION_UNAVAILABLE
              ? 'Thiết bị hoặc Windows chưa bật dịch vụ định vị (Location services) để lấy vị trí hiện tại.'
              : 'Hết thời gian chờ lấy vị trí hiện tại. Vui lòng thử lại hoặc nhập địa chỉ.'
        reject(new Error(message))
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    )
  })
}
