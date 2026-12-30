import { readSessionList, writeSessionList } from '../session-json'
import { isIgnoredURL, parseStack } from '../stack'

/** One distinct error the page raised, with epoch times. */
export interface PageError {
  message: string
  firstAt: number
  lastAt: number
}

const KEY = 'quicktrace:page-errors'
const MAX_ERRORS = 50

// The browser's notice that it deferred resize callbacks: harmless, and common in working apps.
const HARMLESS = /^ResizeObserver loop/

/** Ids and timestamps differ between repeats of one error. */
const keyOf = (message: string) => message.replace(/\d+/g, '#')

/** Adds an error to the list, or dates its latest repeat. Returns whether it is a new one. */
export function recordError(errors: PageError[], message: string, at: number): boolean {
  const known = errors.find((error) => keyOf(error.message) === keyOf(message))
  if (known) {
    known.lastAt = at
    return false
  }

  errors.push({ message, firstAt: at, lastAt: at })
  if (errors.length > MAX_ERRORS) errors.shift()
  return true
}

/** The message of an error event, or undefined when it is not the app's problem. */
function messageOf(event: Event): string | undefined {
  // A module that fails to compile or load raises no script error, only this event on its tag.
  if (event.target instanceof HTMLScriptElement) {
    const { src } = event.target
    return isIgnoredURL(src) ? undefined : `Failed to load ${src ? new URL(src).pathname : 'a script'}`
  }
  if (!(event instanceof ErrorEvent) || isIgnoredURL(event.filename) || HARMLESS.test(event.message)) return undefined

  return event.message
}

function rejectionMessage({ reason }: PromiseRejectionEvent): string | undefined {
  if (!(reason instanceof Error)) return `Unhandled rejection: ${String(reason)}`

  const thrownBy = parseStack(reason.stack)[0]
  return thrownBy && isIgnoredURL(thrownBy.url) ? undefined : `Unhandled rejection: ${reason.message}`
}

/**
 * Remembers the distinct errors this tab raised, across reloads, so a fix check
 * can tell an error the edit caused from one the page always had.
 */
export function createErrorLog() {
  const errors = readSessionList(KEY).filter(isPageError)

  function record(message: string | undefined): void {
    if (message && recordError(errors, message, Date.now())) writeSessionList(KEY, errors)
  }

  const onError = (event: Event) => record(messageOf(event))
  const onRejection = (event: PromiseRejectionEvent) => record(rejectionMessage(event))

  // Capture: a script tag's load error doesn't bubble.
  addEventListener('error', onError, true)
  addEventListener('unhandledrejection', onRejection)

  return {
    errors,
    stop() {
      removeEventListener('error', onError, true)
      removeEventListener('unhandledrejection', onRejection)
    },
  }
}

function isPageError(value: unknown): value is PageError {
  if (typeof value !== 'object' || value === null) return false

  const error = value as Partial<PageError>
  return typeof error.message === 'string' && typeof error.firstAt === 'number' && typeof error.lastAt === 'number'
}
