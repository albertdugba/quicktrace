# Quicktrace

Find the slow line. Let your agent fix it.

Quicktrace finds what makes your app slow while you build it, shows the exact line, and hands it to Claude Code, Codex or Cursor over MCP, then measures again to prove the fix worked.

![The Quicktrace panel: fixes grouped by what you were doing, with one opened at the line that blocked the page](docs/images/banner.png)

Quicktrace runs in your dev app and measures what the browser measures: slow clicks and typing, long tasks, forced reflows, layout shifts, late LCP, and heavy or oversized assets. It points at the function, component and `file:line` responsible, lists the fixes under what you were doing when it got slow, each with its payoff, and hands any of them to your AI agent in one click.

## Install

> Not on npm yet. Until the first release, try it from this repo: see [Develop](#develop).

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

![The panel on Relay, a React CRM demo: typing froze the page for 983ms, and the fix is to stop re-rendering 4,939 rows, with the time split up and the line in Contacts.tsx](docs/images/panel.png)

- **Grouped by moment:** opening a page, a click, typing. Each shows how long the page froze and what to fix, so you start from what you felt.
- **Fixes, not symptoms:** issues with one root cause become one action with its payoff, like "Batch the layout reads in `arrange()` · −807ms per click".
- **The exact line:** forced reflows are pinned to the line that read layout. Slow handlers are traced to your function with CPU sampling.
- **What happened, drawn to scale:** frames a long task swallowed, elements that jumped and what pushed them, pixels an image wastes.
- **Inspect mode:** click any element to measure it live, including its interactions, the renders inside it and its layout shifts.
- **Ask your agent:** copies the measurement, code, call stack and fix guidance as a prompt for Claude, Codex or any agent.
- **Verified fixes:** after an edit, Quicktrace measures the problem again and answers one of three ways: fixed, with before → after ("Fixed: 400ms → 48ms"); still over budget; or not verified, because the page has a new error or stopped rendering.

Works with any framework. React also gets render costs and the reason each component re-rendered. Measurement is most complete in Chromium.

With an issue open: <kbd>A</kbd> ask your agent, <kbd>O</kbd> open the code, <kbd>S</kbd> show it on the page, <kbd>F</kbd> check your fix, <kbd>I</kbd> ignore it.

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

| Tool                 | What it does                                                                                                |
| -------------------- | ----------------------------------------------------------------------------------------------------------- |
| `list_issues`        | What is slow, worst first, with the component and `file:line`. Includes issues from before the last reload. |
| `get_issue`          | The full evidence for one issue: measurement, code, call stack, fix guide.                                  |
| `verify_fix`         | After an edit, starts measuring again and says what to do in the browser.                                   |
| `wait_for_fix_check` | Waits for the result: fixed, still over budget, or can't be confirmed.                                      |

Issues and checks survive the reload an edit causes. To measure again, someone has to repeat the click or reload the page: the agent if it can drive your browser, otherwise you. Keep the app's tab open and visible, because the tools read the tab you used last.

No MCP? **Ask your agent** copies the same evidence as plain text. The MCP server needs the Vite plugin; `quicktrace/auto` has the panel only.

## Options

Pass these to `quicktrace()` in your Vite config:

| Option      | Default                          | What it does                                              |
| ----------- | -------------------------------- | --------------------------------------------------------- |
| `enabled`   | `true`                           | Set to `false` to keep the plugin installed but inactive. |
| `annotate`  | `true`                           | Tags elements with their source file and component.       |
| `react`     | on when `react-dom` is installed | Measures renders and why they happened.                   |
| `profiling` | `true`                           | Samples CPU stacks to name slow functions (Chromium).     |
| `agent`     | `true`                           | Serves the MCP tools.                                     |

Add `?quicktrace=off` to a URL to hide the panel on that page.

## Does it work?

On a benchmark of 11 planted bugs, Quicktrace finds all 11, with the right component and line, and has no false positives on a clean page. See [`apps/bench/RESULTS.md`](apps/bench/RESULTS.md) for the method and numbers.

## Develop

```bash
pnpm install
pnpm dev                       # playground on http://localhost:5199
pnpm --filter shop dev         # storefront demo with planted bugs on http://localhost:5204
pnpm --filter site dev         # landing page on http://localhost:5190
```

Before a pull request:

```bash
pnpm check && pnpm typecheck && pnpm test
pnpm build && pnpm check:packages   # packs every package as npm would get it
```

If you change measurement or attribution, run the benchmark too: `pnpm --filter bench bench` (about 17 minutes).

## License

MIT
