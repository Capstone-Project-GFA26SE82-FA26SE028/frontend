import { useEffect, useState } from 'react'
import { getServerNow } from '../api/kdsApi'

export function useClock() {
  const [now, setNow] = useState(getServerNow)
  useEffect(() => {
    let timerId: number | undefined
    const scheduleNext = () => {
      const current = getServerNow()
      setNow(current)
      // Align to the next second boundary so MM:SS never stalls or skips a second.
      const delay = 1000 - (((current % 1000) + 1000) % 1000) + 15
      timerId = window.setTimeout(scheduleNext, delay)
    }
    const initialDelay = 1000 - (((getServerNow() % 1000) + 1000) % 1000) + 15
    timerId = window.setTimeout(scheduleNext, initialDelay)
    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId)
    }
  }, [])
  return now
}
