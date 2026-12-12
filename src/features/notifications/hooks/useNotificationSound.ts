import { useCallback, useEffect, useRef } from 'react'

export function useNotificationSound(unreadCount: number | undefined) {
  const audio = useRef<AudioContext | null>(null)
  const previousCount = useRef<number | undefined>(undefined)

  const enableSound = useCallback(async () => {
    if (!window.AudioContext) return
    const context = (audio.current ??= new AudioContext())
    if (context.state !== 'running') await context.resume()
    return context
  }, [])

  useEffect(() => {
    function handleInteraction() {
      void enableSound().catch(() => {})
    }

    window.addEventListener('click', handleInteraction)
    window.addEventListener('keydown', handleInteraction)
    return () => {
      window.removeEventListener('click', handleInteraction)
      window.removeEventListener('keydown', handleInteraction)
      if (audio.current) void audio.current.close().catch(() => {})
      audio.current = null
    }
  }, [enableSound])

  useEffect(() => {
    if (unreadCount === undefined) return
    const previous = previousCount.current
    previousCount.current = unreadCount
    const context = audio.current
    if (previous === undefined || unreadCount <= previous || context?.state !== 'running') return

    playBell(context)
  }, [unreadCount])
}

function playBell(context: AudioContext) {
  const start = context.currentTime
  for (const [frequency, delay] of [[660, 0], [880, 0.13]]) {
    const tone = context.createOscillator()
    const volume = context.createGain()
    const time = start + delay
    tone.frequency.value = frequency
    volume.gain.setValueAtTime(0, time)
    volume.gain.linearRampToValueAtTime(0.13, time + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.001, time + 0.22)
    tone.connect(volume).connect(context.destination)
    tone.start(time)
    tone.stop(time + 0.23)
  }
}
