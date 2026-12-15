import { useEffect, useState } from 'react'
import {
  searchVietnamAddressSuggestions,
  type AddressSuggestion,
  type CoordinateBias,
} from './geocoding'

export function useAddressSuggestions(
  query: string,
  enabled: boolean,
  bias?: CoordinateBias | null,
) {
  const [result, setResult] = useState<{
    forQuery: string
    items: AddressSuggestion[]
  }>({ forQuery: '', items: [] })
  const [loadingQuery, setLoadingQuery] = useState('')

  const trimmed = query.trim()
  const active = enabled && trimmed.length >= 3
  const biasLat = bias?.latitude
  const biasLng = bias?.longitude

  useEffect(() => {
    if (!active) return

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setLoadingQuery(trimmed)
      const nextBias =
        biasLat != null && biasLng != null
          ? { latitude: biasLat, longitude: biasLng }
          : undefined
      void searchVietnamAddressSuggestions(trimmed, controller.signal, nextBias)
        .then((items) => {
          if (!controller.signal.aborted) {
            setResult({ forQuery: trimmed, items })
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setResult({ forQuery: trimmed, items: [] })
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoadingQuery('')
          }
        })
    }, 450)

    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [active, trimmed, biasLat, biasLng])

  return {
    suggestions: active && result.forQuery === trimmed ? result.items : [],
    searching: active && loadingQuery === trimmed,
    clearSuggestions: () => setResult({ forQuery: '', items: [] }),
  }
}
