# Quicktrace

Find what makes your app slow while you build it, see the exact line, and know what to fix first.

![Quicktrace](docs/images/banner.png)

Quicktrace runs in your dev app and measures what the browser measures: slow clicks and typing, long tasks, forced reflows, layout shifts, late LCP, and heavy or oversized assets. It points at the function, component and `file:line` responsible, groups everything into a short list of fixes with their payoff, and hands any of them to your AI agent in one click.

## Install

**Vite** (React, Vue, Preact, Solid, Svelte):

```bash
pnpm add -D @quicktrace/unplugin
```

```ts
// vite.config.ts
import quicktrace from '@quicktrace/unplugin/vite'

export default defineConfig({
  plugins: [quicktrace()],
})
```

**Anything else** (Angular, webpack, plain HTML), first line of your entry file, in development:

```ts
import 'quicktrace/auto'
```

Open the panel from the mascot in the corner, or with <kbd>⌥</kbd><kbd>⇧</kbd><kbd>Q</kbd>. Nothing ships to production.

## What you get

- **Fixes, not symptoms:** issues with one root cause become one action with its payoff, like "Batch the layout reads in `arrange()` · −807ms per click".
- **The exact line:** forced reflows are pinned to the line that read layout. Slow handlers are traced to your function with CPU sampling.
- **What happened, drawn to scale:** frames a long task swallowed, elements that jumped and what pushed them, pixels an image wastes.
- **Inspect mode:** click any element to measure it live, including its interactions, the renders inside it and its layout shifts.
- **Copy prompt:** the measurement, code, call stack and fix guidance, ready for Claude, Codex or any agent.

Works with any framework. React also gets render costs and the reason each component re-rendered. Measurement is most complete in Chromium.

## Does it work?

On a benchmark of 11 planted bugs, Quicktrace finds all 11, with the right component and line, and has no false positives on a clean page. See [`apps/bench/RESULTS.md`](apps/bench/RESULTS.md) for the method and numbers.

## Develop

```bash
pnpm install
pnpm dev        # playground on http://localhost:5199
pnpm test
```

## License

MIT
