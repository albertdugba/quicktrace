/**
 * Phase 3. The MCP tools coding agents (Claude Code, Codex, Cursor…) will call
 * to read Quicktrace issues from the running dev server and verify fixes.
 *
 * Only the tool contract lives here for now; the server is hosted by the
 * bundler plugin, with a stdio shim (`quicktrace-mcp`) for stdio-only clients.
 */
export const TOOLS = [
  {
    name: 'list_issues',
    description: 'List current performance issues on the running dev app, worst first.',
    inputSchema: {
      type: 'object',
      properties: {
        page: { type: 'string', description: 'Only issues observed on this path.' },
        severity: { type: 'string', enum: ['poor', 'needs-improvement'] },
        queuedOnly: { type: 'boolean', description: 'Only issues the developer sent to the agent from the overlay.' },
      },
    },
  },
  {
    name: 'get_issue',
    description: 'Full detail for one issue: measurements, element, source location, scripts, fix guidance.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string' } },
      required: ['id'],
    },
  },
  {
    name: 'mark_resolved',
    description: 'Mark an issue as fixed so it is hidden unless it happens again.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string' } },
      required: ['id'],
    },
  },
] as const

export type ToolName = (typeof TOOLS)[number]['name']
