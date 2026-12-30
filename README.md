# Quicktrace

Find the slow line. Let your agent fix it.

Quicktrace finds what makes your app slow while you build it, shows the exact line, and hands it to Claude Code, Codex or Cursor over MCP, then measures again to prove the fix worked.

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

![The Quicktrace panel on Relay, a React CRM demo: vitals for every page, issues ranked by what hurts users, and one slow render opened with why React re-rendered 14,827 components](docs/images/panel.png)

- **Fixes, not symptoms:** issues with one root cause become one action with its payoff, like "Batch the layout reads in `arrange()` · −807ms per click".
- **The exact line:** forced reflows are pinned to the line that read layout. Slow handlers are traced to your function with CPU sampling.
- **What happened, drawn to scale:** frames a long task swallowed, elements that jumped and what pushed them, pixels an image wastes.
- **Inspect mode:** click any element to measure it live, including its interactions, the renders inside it and its layout shifts.
- **Copy prompt:** the measurement, code, call stack and fix guidance, ready for Claude, Codex or any agent.
- **Verified fixes:** after an edit, Quicktrace measures the problem again and shows before → after ("Fixed: 400ms → 48ms"), or that it is still over budget. Issues and checks survive the reload your edit causes. If the page breaks after the edit, for example with a new error, Quicktrace says it can't confirm the fix instead of calling it fixed.

Works with any framework. React also gets render costs and the reason each component re-rendered. Measurement is most complete in Chromium.

## Let your agent fix and verify

With the Vite plugin, the dev server also serves an MCP server at `/__quicktrace/mcp` (the URL is printed when Vite starts). Its tools run against the app open in your browser.

**Claude Code:**

```bash
claude mcp add --transport http quicktrace http://localhost:5173/__quicktrace/mcp
```

**Codex** (`~/.codex/config.toml`), through the stdio shim in `@quicktrace/mcp`:

```toml
[mcp_servers.quicktrace]
command = "npx"
args = ["-y", "-p", "@quicktrace/mcp", "quicktrace-mcp", "http://localhost:5173/__quicktrace/mcp"]
```

**Cursor** (`.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "quicktrace": { "url": "http://localhost:5173/__quicktrace/mcp" }
  }
}
```

Any other MCP client works the same way: over HTTP at that URL, or over stdio with `quicktrace-mcp <url>`.

| Tool                 | What it does                                                               |
| -------------------- | -------------------------------------------------------------------------- |
| `list_issues`        | What is slow right now, worst first, with the component and `file:line`.   |
| `get_issue`          | The full evidence for one issue: measurement, code, call stack, fix guide. |
| `verify_fix`         | After an edit, measures again and says what to do in the browser to test.  |
| `wait_for_fix_check` | Waits for that measurement, so the agent sees before → after.              |

No MCP? Every issue has a **Copy prompt** button with the same evidence in plain text. Turn the server off with `quicktrace({ agent: false })`.

## Does it work?

On a benchmark of 11 planted bugs, Quicktrace finds all 11, with the right component and line, and has no false positives on a clean page. See [`apps/bench/RESULTS.md`](apps/bench/RESULTS.md) for the method and numbers.

## Develop

```bash
pnpm install
pnpm dev        # playground on http://localhost:5199
pnpm --filter site dev   # landing page on http://localhost:5190
pnpm test
```

## License

MIT
