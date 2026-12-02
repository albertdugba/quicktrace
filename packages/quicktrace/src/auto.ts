import { init } from './index'

// `import 'quicktrace/auto'` — start with defaults, nothing else to wire up.
if (typeof window !== 'undefined') init()
