import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { CoordinateBias } from '../../utils/geocoding'

const DEFAULT_CENTER: [number, number] = [21.028511, 105.804817]

const pinIcon = L.divIcon({
  className: '',
  iconSize: [30, 40],
  iconAnchor: [15, 40],
  html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 32" width="30" height="40" aria-hidden="true">
    <path d="M12 0C5.37 0 0 5.37 0 12c0 8.25 12 20 12 20s12-11.75 12-20C24 5.37 18.63 0 12 0z" fill="#173e32" stroke="#ffffff" stroke-width="1.5"/>
    <circle cx="12" cy="11.5" r="4.2" fill="#ffffff"/>
  </svg>`,
})

export function LocationMapPicker({
  latitude,
  longitude,
  bias,
  disabled = false,
  onPick,
  className = 'h-56 w-full',
}: {
  latitude: number | null
  longitude: number | null
  bias?: CoordinateBias | null
  disabled?: boolean
  onPick: (coords: { latitude: string; longitude: string }) => void
  className?: string
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const onPickRef = useRef(onPick)
  const disabledRef = useRef(disabled)
  useEffect(() => {
    onPickRef.current = onPick
    disabledRef.current = disabled
  }, [onPick, disabled])

  const hasCoords =
    latitude !== null &&
    longitude !== null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const initialCenter: [number, number] = hasCoords
      ? [latitude, longitude]
      : bias
        ? [bias.latitude, bias.longitude]
        : DEFAULT_CENTER
    const initialZoom = hasCoords ? 16 : bias ? 13 : 12

    const map = L.map(el, {
      center: initialCenter,
      zoom: initialZoom,
      zoomControl: true,
    })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)

    const emit = (latlng: L.LatLng) => {
      onPickRef.current({
        latitude: latlng.lat.toFixed(6),
        longitude: latlng.lng.toFixed(6),
      })
    }

    const ensureMarker = (lat: number, lng: number) => {
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng])
        return markerRef.current
      }
      const marker = L.marker([lat, lng], {
        icon: pinIcon,
        draggable: !disabledRef.current,
      }).addTo(map)
      marker.on('dragend', () => {
        if (disabledRef.current) return
        emit(marker.getLatLng())
      })
      markerRef.current = marker
      return marker
    }

    if (hasCoords) {
      ensureMarker(latitude, longitude)
    }

    map.on('click', (event: L.LeafletMouseEvent) => {
      if (disabledRef.current) return
      ensureMarker(event.latlng.lat, event.latlng.lng)
      emit(event.latlng)
    })

    mapRef.current = map
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 120)

    return () => {
      window.clearTimeout(resizeTimer)
      markerRef.current = null
      mapRef.current = null
      map.remove()
    }
    // Mount map once per instance; coordinate prop updates sync in the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (markerRef.current) {
      if (disabled) markerRef.current.dragging?.disable()
      else markerRef.current.dragging?.enable()
    }

    if (hasCoords) {
      if (markerRef.current) {
        markerRef.current.setLatLng([latitude, longitude])
      } else {
        const marker = L.marker([latitude, longitude], {
          icon: pinIcon,
          draggable: !disabled,
        }).addTo(map)
        marker.on('dragend', () => {
          if (disabledRef.current) return
          const pos = marker.getLatLng()
          onPickRef.current({
            latitude: pos.lat.toFixed(6),
            longitude: pos.lng.toFixed(6),
          })
        })
        markerRef.current = marker
      }
      map.setView([latitude, longitude], Math.max(map.getZoom(), 16), { animate: true })
    } else if (bias) {
      map.setView([bias.latitude, bias.longitude], 13, { animate: false })
    }
  }, [hasCoords, latitude, longitude, bias, disabled])

  return (
    <div className="space-y-1.5">
      <div
        ref={containerRef}
        className={`relative z-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100 ${className}`}
      />
      <p className="text-[11px] text-slate-500">
        Nhấn lên bản đồ hoặc kéo ghim để chỉnh đúng vị trí thực tế (không cần tự nhập tọa độ).
      </p>
    </div>
  )
}
