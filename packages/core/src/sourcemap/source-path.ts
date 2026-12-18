export function libraryOf(url: string): string | undefined {
  const viteDependency = /\/(?:\.vite[^/]*|node_modules\/\.[^/]+)\/deps\/([^/?]+?)(?:\.js)?(?:\?|$)/.exec(url)
  if (viteDependency)
    return viteDependency[1]!
      .replace(/_/g, '/')
      .replace(/^(@[^/]+\/[^/]+|[^/]+).*$/, '$1')
      .replace(/\.js$/, '')
  return /\/node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(url)?.[1]
}

export function libraryOfSource(file: string): string | undefined {
  return /.*node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(file)?.[1]
}

export function toProjectPath(path: string): string {
  let projectPath = path.replace(/^\/@fs/, '')
  const root = globalThis.__QUICKTRACE_CONFIG__?.root

  if (root && projectPath.startsWith(`${root}/`)) projectPath = projectPath.slice(root.length + 1)

  return projectPath.replace(/^\/+/, '')
}

export function isQuicktraceSource(file: string): boolean {
  return /(@quicktrace|quicktrace\/packages|node_modules\/quicktrace\/)/.test(file)
}
