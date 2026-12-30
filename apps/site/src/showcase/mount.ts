import { mountShowcase, type ShowcaseRecording } from '@quicktrace/overlay'
import recording from './relay-recording.json'

const TOUR = [
  /update rendered 4,939/,
  /Slow keypress/,
  /blocked by Inbox\(\)/,
  /Heavy image/,
  /Render-blocking stylesheet/,
  /larger than displayed/,
]

/** Replaces the hero's still image with the real panel, playing back a recorded visit to the Relay CRM demo. */
export function mountHeroPanel(container: HTMLElement) {
  // JSON imports widen literal types, so the recording is typed by hand.
  const data = recording as unknown as ShowcaseRecording
  const tour = TOUR.map((title) => data.issues.find((issue) => title.test(issue.title))?.id).filter(
    (id): id is string => id !== undefined,
  )

  mountShowcase(container, data, { theme: 'dark', scope: 'all', tour })
  container.dataset.mounted = 'true'
}
