import type { Issue } from '@quicktrace/core'
import { useEffect, useState } from 'preact/hooks'
import { lightOf, moodOf } from './mood'
import { useCelebration } from './use-celebration'

interface MascotStateOptions {
  /** Every issue in the feed: a new list means something changed while the panel was open. */
  issues: Issue[]
  onThisPage: Issue[]
  currentRoute: string
  isOpen: boolean
  isInspecting: boolean
  isScanning: boolean
  isAsleep: boolean
}

/** The Tracer's mood and status light. Issues stop counting as new once the panel has shown them. */
export function useMascotState({ issues, onThisPage, currentRoute, isOpen, ...state }: MascotStateOptions) {
  const [seenUntil, setSeenUntil] = useState(0)
  const isCelebrating = useCelebration(currentRoute, onThisPage.length)

  useEffect(() => {
    if (isOpen) setSeenUntil(Date.now())
  }, [isOpen, issues])

  const mood = moodOf({
    ...state,
    isCelebrating,
    unseen: onThisPage.filter((issue) => issue.lastSeen > seenUntil),
  })

  return { mood, light: lightOf(onThisPage) }
}
