import type { ResourceEntry } from '../../loaf'

export type AssetType = 'image' | 'script' | 'font' | 'stylesheet' | 'media'

interface TypeRule {
  type: AssetType
  extension: RegExp
  matchesInitiator?: (entry: ResourceEntry, path: string) => boolean
}

// Order matters: a `.svg` fetched by a <link> is an image, not a stylesheet.
const TYPE_RULES: TypeRule[] = [
  { type: 'font', extension: /\.(woff2?|ttf|otf)$/ },
  {
    type: 'image',
    extension: /\.(png|jpe?g|gif|webp|avif|svg|bmp)$/,
    matchesInitiator: (entry) => entry.initiatorType === 'img',
  },
  { type: 'media', extension: /\.(mp4|webm|mov|mp3)$/, matchesInitiator: (entry) => entry.initiatorType === 'video' },
  {
    type: 'stylesheet',
    extension: /\.css$/,
    matchesInitiator: (entry, path) => entry.initiatorType === 'link' && /css/.test(path),
  },
  { type: 'script', extension: /\.(m?js|ts|tsx|jsx)$/, matchesInitiator: (entry) => entry.initiatorType === 'script' },
]

/** What kind of file a resource is, from its extension or what requested it; null when it's none we check. */
export function assetType(entry: ResourceEntry): AssetType | null {
  const path = entry.name.split('?')[0]!.toLowerCase()
  const rule = TYPE_RULES.find(
    (candidate) => candidate.extension.test(path) || candidate.matchesInitiator?.(entry, path),
  )
  return rule?.type ?? null
}

const DEPENDENCY_URL = /\/node_modules\/|\/\.vite\/deps\/|\/@vite\/|\/@react-refresh/
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost)$/

/** Dev servers serve dependencies unminified, so their sizes say nothing about production. */
export function isDevBundle(entry: ResourceEntry): boolean {
  if (DEPENDENCY_URL.test(entry.name)) return true
  // Bundling dev servers (Angular CLI, webpack) serve unminified chunks from localhost.
  return globalThis.__QUICKTRACE_CONFIG__?.mode === 'development' || LOCAL_HOST.test(location.hostname)
}

/** Code is minified in production; only its size in production means anything. */
export const isCode = (type: AssetType | null) => type === 'script' || type === 'stylesheet'
