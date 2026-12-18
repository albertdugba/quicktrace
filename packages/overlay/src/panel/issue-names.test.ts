import { describe, expect, it } from 'vitest'
import { anIssue } from '../test-factories'
import { treeName } from './issue-names'

const reactScript = { library: 'react-dom' } as NonNullable<ReturnType<typeof anIssue>['scripts']>[number]

describe('treeName', () => {
  it('names the component behind a long frame that only ran library code', () => {
    const issue = anIssue({ kind: 'long-frame', scripts: [reactScript], component: 'Inbox' })
    expect(treeName(issue)).toBe('<Inbox>')
  })

  it('says the work was inside the library when nothing else is known', () => {
    expect(treeName(anIssue({ kind: 'long-frame', scripts: [reactScript] }))).toBe('inside react-dom')
  })
})
