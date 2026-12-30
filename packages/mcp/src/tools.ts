/** The tools coding agents see. The page runs all but the wait, which the server runs. */
export const TOOLS = [
  {
    name: 'list_issues',
    description:
      'List the performance issues Quicktrace measured on the running dev app, worst first, with their ids, ' +
      'values against budget, page and source location.',
    inputSchema: {
      type: 'object',
      properties: {
        page: { type: 'string', description: 'Only issues observed on this route, e.g. "/settings".' },
        severity: { type: 'string', enum: ['poor', 'needs-improvement'] },
      },
    },
  },
  {
    name: 'get_issue',
    description:
      'Full detail for one issue: measurements, element, source location and snippet, call stack, ' +
      'what Quicktrace found and how to fix it.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: 'Issue id from list_issues, e.g. "qt_…".' } },
      required: ['id'],
    },
  },
  {
    name: 'verify_fix',
    description:
      'Call after editing the code for an issue. Starts measuring it again on the page and says what has to ' +
      'happen in the browser (a reload, a click…) for the new measurement.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string' } },
      required: ['id'],
    },
  },
  {
    name: 'wait_for_fix_check',
    description:
      'Waits until a check started by verify_fix is decided, then returns the value before and after the fix, ' +
      'that it is still over budget, or that the fix cannot be confirmed because the page broke. Returns early with the current state when the wait times out.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        timeoutSeconds: { type: 'number', description: 'How long to wait, 1–300. Default 60.' },
      },
      required: ['id'],
    },
  },
] as const

export type ToolName = (typeof TOOLS)[number]['name']
