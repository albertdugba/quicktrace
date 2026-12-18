const TICK_MS = 500

interface WatchHandlers {
  tick: () => void
  onInteraction: (event: Event) => void
  onVisibility: () => void
}

/** Starts and stops the timer and listeners together; they run only while a check is waiting. */
export function createWatch({ tick, onInteraction, onVisibility }: WatchHandlers) {
  let timer: ReturnType<typeof setInterval> | undefined

  function start(): void {
    timer = setInterval(tick, TICK_MS)
    addEventListener('pointerdown', onInteraction, true)
    addEventListener('keydown', onInteraction, true)
    document.addEventListener('visibilitychange', onVisibility)
  }

  function stop(): void {
    clearInterval(timer)
    timer = undefined
    removeEventListener('pointerdown', onInteraction, true)
    removeEventListener('keydown', onInteraction, true)
    document.removeEventListener('visibilitychange', onVisibility)
  }

  function sync(isWaiting: boolean): void {
    const isWatching = timer !== undefined
    if (isWaiting && !isWatching) start()
    if (!isWaiting && isWatching) stop()
  }

  return { sync, stop }
}
