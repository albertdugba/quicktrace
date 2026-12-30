// Fails on what the monorepo hides: unpackable packages, undeclared imports, and code Quicktrace would blame on the app.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { builtinModules } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '..')
const PUBLISH_WORKFLOW = readFileSync(join(ROOT, '.github/workflows/publish.yml'), 'utf8')

const PAGE_PACKAGES = new Set(['quicktrace', '@quicktrace/core', '@quicktrace/overlay', '@quicktrace/react'])
const RECOGNISED_IMPORT = /^(quicktrace|@quicktrace\/[^/]+|bippy)$/

const IMPORT = /^\s*(?:import|export)\s(?:[^'"]*?\sfrom\s)?\s*["']([^."'][^"']*)["']/gm

const packageNameOf = (specifier) =>
  specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/')

const isBuiltin = (specifier) => specifier.startsWith('node:') || builtinModules.includes(specifier)

function pack(directory, into) {
  const output = execFileSync('pnpm', ['pack', '--json', '--pack-destination', into], { cwd: directory })
  const { filename } = JSON.parse(output)
  const read = (file) => execFileSync('tar', ['-xzOf', filename, `package/${file}`], { encoding: 'utf8' })
  const files = execFileSync('tar', ['-tzf', filename], { encoding: 'utf8' }).split('\n')
  const scripts = files.filter((file) => file.endsWith('.js')).map((file) => read(file.replace('package/', '')))

  return { manifest: JSON.parse(read('package.json')), scripts }
}

function problemsOf({ manifest, scripts }) {
  const declared = { ...manifest.dependencies, ...manifest.peerDependencies }
  const imports = new Set(
    scripts
      .flatMap((code) => [...code.matchAll(IMPORT)].map(([, specifier]) => specifier))
      .filter((s) => !isBuiltin(s)),
  )
  const imported = [...new Set([...imports].map(packageNameOf))]

  return [
    ...(scripts.length || manifest.name === '@quicktrace/protocol' ? [] : ['has no built scripts; run pnpm build']),
    ...(PUBLISH_WORKFLOW.includes(`- "${manifest.name}"`) || PUBLISH_WORKFLOW.includes(`- ${manifest.name}\n`)
      ? []
      : ['is missing from .github/workflows/publish.yml']),
    ...imported
      .filter((name) => name !== manifest.name && !declared[name])
      .map((name) => `imports ${name} without declaring it`),
    ...imported
      .filter((name) => PAGE_PACKAGES.has(manifest.name) && !RECOGNISED_IMPORT.test(name))
      .map((name) => `imports ${name} at runtime, so its slow work would be blamed on the app: bundle it instead`),
  ]
}

const destination = mkdtempSync(join(tmpdir(), 'quicktrace-pack-'))
let failures = 0

for (const directory of readdirSync(join(ROOT, 'packages'))) {
  const packed = pack(join(ROOT, 'packages', directory), destination)
  const problems = problemsOf(packed)
  failures += problems.length
  console.log(`${problems.length ? '✗' : '✓'} ${packed.manifest.name}`)
  for (const problem of problems) console.log(`    ${problem}`)
}

rmSync(destination, { recursive: true })
process.exitCode = failures ? 1 : 0
