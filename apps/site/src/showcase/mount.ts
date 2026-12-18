import { mountShowcase, type ShowcaseRecording } from '@quicktrace/overlay'
import recording from './relay-recording.json'

/**
 * The issues the panel plays through before the visitor takes over, one of each kind of story: a React render
 * cascade, the keypress it made slow, a long task, a heavy image and a stylesheet that blocks the first paint.
 */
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
  // JSON imports widen literal types (an issue's kind becomes string), so the recording is typed by hand here.
  const data = recording as unknown as ShowcaseRecording
  const tour = TOUR.map((title) => data.issues.find((issue) => title.test(issue.title))?.id).filter(
    (id): id is string => id !== undefined,
  )

  mountShowcase(container, data, { theme: 'dark', scope: 'all', tour })
  container.dataset.mounted = 'true'
}
