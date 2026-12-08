import { useEffect, useState } from 'react'
import {
  searchVietnamAddressSuggestions,
  type AddressSuggestion,
} from './geocoding'

export function useAddressSuggestions(query: string, enabled: boolean) {
  const [result, setResult] = useState<{
    forQuery: string
    items: AddressSuggestion[]
  }>({ forQuery: '', items: [] })
  const [loadingQuery, setLoadingQuery] = useState('')

  const trimmed = query.trim()
  const active = enabled && trimmed.length >= 4

  useEffect(() => {
    if (!active) return

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setLoadingQuery(trimmed)
      void searchVietnamAddressSuggestions(trimmed, controller.signal)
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
  }, [active, trimmed])

  return {
    suggestions: active && result.forQuery === trimmed ? result.items : [],
    searching: active && loadingQuery === trimmed,
    clearSuggestions: () => setResult({ forQuery: '', items: [] }),
  }
}
