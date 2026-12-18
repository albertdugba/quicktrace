# Quicktrace: working conventions

Quicktrace is a dev-time web performance tool: browser APIs → collectors → attribution → issue store → panel and agent
prompt. Read `README.md` for the product; this file is how we write the code.

## Repo

| Package               | Role                                                                           |
| --------------------- | ------------------------------------------------------------------------------ |
| `packages/protocol`   | The `Issue` model. Types only.                                                 |
| `packages/core`       | Collectors, attribution, store, fixes, diagnosis, prompt. Browser-only, no UI. |
| `packages/react`      | React adapter (commits, render cost, causes).                                  |
| `packages/overlay`    | Panel, Tracer mascot, stories, highlights. Preact in a Shadow DOM.             |
| `packages/unplugin`   | Vite plugin: runtime, source annotation, profiling header, MCP relay.          |
| `packages/mcp`        | MCP over HTTP (and a stdio shim) for coding agents. Node-only.                 |
| `packages/quicktrace` | The installable package: `init()`, `setTheme()`, `quicktrace/auto`.            |
| `apps/*`              | Demo apps and the benchmark. Their bugs are deliberate; don't "fix" them.      |

Dependencies point one way: `protocol` ← `core` ← `react` / `overlay` ← `quicktrace`. Core never imports UI.

## Commands

```bash
pnpm install
pnpm check          # Biome: format + lint + import order (CI gate)
pnpm check:fix      # apply safe fixes
pnpm typecheck
pnpm test
pnpm build
pnpm --filter bench bench   # full benchmark, ~17 min; run after changing measurement or attribution
```

Before calling work done: `pnpm check && pnpm typecheck && pnpm test` pass. If you touched collectors, attribution or
fixes, also run the bench detection phase: `BENCH_PHASES=detect pnpm --filter bench exec playwright test e2e/bench.spec.ts`
and keep it at 11/11 found, right component, right line, 0 false positives.

**Lint policy.** Fix findings in `packages/*` and `apps/bench/e2e`; don't silence them. `biome.json` relaxes two
places on purpose: the demo apps' sources (their messiness is the test material) and `useSemanticElements` in the
overlay, whose tree, splitters, radio group and menu are ARIA widget patterns that native elements can't express. A
`biome-ignore` needs a reason a reviewer would accept.

## Code

**Size and shape**

- Files stay around 200 lines. Past ~250, split by responsibility, not by line count.
- A function does one thing. If its name needs "and", split it. Prefer small pure functions composed at the call site.
- Keep I/O and browser globals at the edges; logic in the middle is pure and testable.
- One component per file in the overlay, plus small private helpers.

**Naming**

- Names say what a thing is in the domain: `layoutReads`, `budget`, `rootKey`, not `data`, `tmp`, `res`, `x`.
- File names are kebab-case: `issue-header.tsx`, `use-panel-flight.ts`, `route-key.ts`. Component and hook exports keep their
  PascalCase and camelCase names.
- Booleans read as questions: `isOwnSource`, `hasTimings`, `wasHidden`.
- Functions are verbs (`buildFixes`, `resolveFrames`); values are nouns.
- No abbreviations beyond the platform's own (`LCP`, `INP`, `LoAF`, `DOM`).

**Comments**

- Comment _why_, never _what_. If code needs a comment to say what it does, rename or split it instead.
- Keep: non-obvious browser behaviour, spec references, deliberate trade-offs, workarounds (with the reason).
- Remove: narration ("loop over the items"), restating types, commented-out code, change history.
- Public functions in `core` get a one-line doc comment saying what they return or guarantee.

**Spacing and style**

- Biome formats everything (2 spaces, single quotes, no semicolons, 120 columns). Don't hand-format.
- One blank line between functions and between logical blocks inside a long function.
- Early returns over nested `if`s. No `else` after `return`.
- `type` imports for types. No default exports except where a tool requires one (the Vite plugin).
- No `any`. Narrow `unknown` instead.

**Errors**

- Collectors must never throw into the page: catch at the observer boundary, never deeper.
- Never block the main thread for Quicktrace's own work; defer to idle time.

## Tests

- Vitest, next to the code: `foo.ts` → `foo.test.ts`.
- Test the logic that decides things: attribution, fix grouping, payoffs, diagnosis, formatting, source-map decoding,
  annotation. Don't test Preact rendering details.
- One behaviour per test, named as a sentence: `it('merges a slow click with the reflow inside its handler')`.
- Build inputs with small factories; no shared mutable fixtures.

## UI

- The panel follows React DevTools' structure in Quicktrace's own palette: near-black neutral in dark, white neutral in light (both Vercel-like), teal accent, brass keys.
  Tokens live in the overlay theme; never hard-code colours in components.
- The Tracer's iris and trace are the status colour. Severity colour only on the part that is wrong.
- Ask before a wholesale redesign.

## Commits

Conventional Commits, one logical change each: `feat(core): …`, `fix(overlay): …`, `test(unplugin): …`,
`refactor: …`, `docs: …`, `chore: …`. The body says why, not what.
