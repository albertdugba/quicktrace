import type { Issue, SourceLocation } from '@quicktrace/protocol'

/** The fields that locate an issue in code; a report not yet stored has them too. */
export type Locatable = Pick<Issue, 'callSite' | 'profile' | 'culprit' | 'scripts' | 'renders' | 'element'>

export function primaryLocation(issue: Locatable): SourceLocation | undefined {
  if (issue.callSite?.source) return issue.callSite.source

  const hottestAppFunction = issue.profile
    ?.filter((frame) => frame.source && !frame.library && frame.selfMs > 0)
    .sort((left, right) => right.selfMs - left.selfMs)[0]
  if (hottestAppFunction?.source)
    return {
      ...hottestAppFunction.source,
      functionName: hottestAppFunction.source.functionName ?? hottestAppFunction.functionName,
    }

  if (issue.culprit?.source) return issue.culprit.source

  const appScript = issue.scripts?.find((script) => script.source && !script.library)
  if (appScript?.source) return appScript.source

  const triggeringRender = issue.renders?.find((render) => render.isTrigger && render.source)

  return triggeringRender?.source ?? issue.element?.source
}
