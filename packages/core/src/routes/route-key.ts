const ID_SEGMENT = /^(\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-z]{16,}|[0-9a-f]{12,})$/i

/** Returns a stable route name with identifier-like path segments collapsed. */
export function routeKey(pathname: string): string {
  const segments = pathname
    .split('/')
    .map((segment) => (segment && ID_SEGMENT.test(segment) && /\d/.test(segment) ? ':id' : segment))
  const key = segments.join('/').replace(/\/+$/, '')
  return key || '/'
}
