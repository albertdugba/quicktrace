/** @jsxImportSource preact */
import { describeFixCheck, type FixCheck, formatValue, type Issue, reproduceHint } from '@quicktrace/core'
import type { ComponentChildren } from 'preact'
import { Section } from '../panel/parts'
import type { PanelProps } from '../panel/types'
import { withKey } from './detail/issue-keys'

/** The steps from an edit to a verdict: change the code, do what triggered the issue again, read the result. */
export function CheckSteps(props: PanelProps & { issue: Issue }) {
  const check = props.fixChecks.find((candidate) => candidate.id === props.issue.id)
  return (
    <Section title="Check that it's fixed">
      <ol class="qt-check-steps">
        <Step state={check ? 'done' : 'now'} mark={check ? '✓' : '1'}>
          Change the code, yourself or with your agent
        </Step>
        <SecondStep {...props} check={check} />
      </ol>
    </Section>
  )
}

type SecondStepProps = PanelProps & { issue: Issue; check: FixCheck | undefined }

function SecondStep(props: SecondStepProps) {
  const { check, issue } = props
  if (!check)
    return (
      <Step
        state="next"
        mark="2"
        end={
          <button
            type="button"
            class="btn secondary"
            data-tip={withKey('Measure it again after your edit', 'check')}
            onClick={() => props.onCheckFix(issue)}
          >
            Check my fix
          </button>
        }
      >
        Measure it again
      </Step>
    )
  if (check.status === 'waiting')
    return (
      <Step
        state="now"
        mark="2"
        end={
          <span class="pill" aria-live="polite">
            <i />
            waiting
          </span>
        }
      >
        {reproduceHint(check.trigger, check.page)}, and Quicktrace compares it with{' '}
        {formatValue(check.before, check.unit)}
      </Step>
    )

  return (
    <Step
      state={check.status}
      mark={check.status === 'fixed' ? '✓' : '!'}
      end={
        check.status === 'still-slow' && (
          <button type="button" class="btn secondary" onClick={() => props.onCheckFix(issue)}>
            Check again
          </button>
        )
      }
    >
      <span aria-live="polite">{describeFixCheck(check)}</span>
    </Step>
  )
}

interface StepProps {
  state: string
  mark: string
  end?: ComponentChildren
  children: ComponentChildren
}

function Step(props: StepProps) {
  return (
    <li class={props.state}>
      <span class="mark">{props.mark}</span>
      <span class="what">{props.children}</span>
      {props.end || <span />}
    </li>
  )
}
