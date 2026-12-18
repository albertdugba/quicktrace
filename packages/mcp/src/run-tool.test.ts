import { describe, expect, it } from 'vitest'
import { type PageResult, runTool } from './run-tool'

function fakeClock() {
  let time = 0
  const sleep = async (delay: number) => {
    time += delay
  }
  return { now: () => time, sleep }
}

function pageAnswering(...answers: Array<PageResult | Error>) {
  const calls: string[] = []
  const callPage = async (tool: string) => {
    calls.push(tool)
    const answer = answers.length > 1 ? answers.shift()! : answers[0]!
    if (answer instanceof Error) throw answer
    return answer
  }
  return { calls, callPage }
}

describe('wait_for_fix_check', () => {
  it('polls the page until the check is decided', async () => {
    const waiting = { text: 'Waiting', isSettled: false }
    const fixed = { text: 'Fixed: 800ms → 40ms', isSettled: true }
    const page = pageAnswering(waiting, waiting, fixed)
    const result = await runTool('wait_for_fix_check', { id: 'qt_1' }, { ...fakeClock(), callPage: page.callPage })
    expect(result.text).toBe('Fixed: 800ms → 40ms')
    expect(page.calls).toEqual(['get_fix_check', 'get_fix_check', 'get_fix_check'])
  })

  it('keeps waiting while the page reloads and cannot answer', async () => {
    const page = pageAnswering(new Error('no tab'), { text: 'Fixed', isSettled: true })
    const result = await runTool('wait_for_fix_check', { id: 'qt_1' }, { ...fakeClock(), callPage: page.callPage })
    expect(result.text).toBe('Fixed')
  })

  it('returns the latest state with a hint when the wait times out', async () => {
    const page = pageAnswering({ text: 'Waiting to measure again: Reload /.', isSettled: false })
    const args = { id: 'qt_1', timeoutSeconds: 3 }
    const result = await runTool('wait_for_fix_check', args, { ...fakeClock(), callPage: page.callPage })
    expect(result.text).toContain('call wait_for_fix_check again')
    expect(page.calls).toHaveLength(4)
  })

  it('stops at once when there is no check to wait for', async () => {
    const page = pageAnswering({ text: 'No fix check for qt_1. Call verify_fix first.', isError: true })
    const result = await runTool('wait_for_fix_check', { id: 'qt_1' }, { ...fakeClock(), callPage: page.callPage })
    expect(result.isError).toBe(true)
    expect(page.calls).toHaveLength(1)
  })
})
