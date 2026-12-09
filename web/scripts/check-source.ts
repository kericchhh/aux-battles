import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { findViolations } from './source-rules.ts'
import type { Violation } from './source-rules.ts'

const webRoot = join(import.meta.dirname, '..')
const checkedFile = /\.(?:tsx?|css)$/

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && checkedFile.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
}

function violationsIn(path: string): Violation[] {
  const file = relative(webRoot, path).split('\\').join('/')
  return findViolations(file, readFileSync(path, 'utf8'))
}

const violations = sourceFiles(join(webRoot, 'src')).sort().flatMap(violationsIn)
for (const v of violations) process.stdout.write(`${v.file}:${v.line} ${v.rule} ${v.message}\n`)
process.exitCode = violations.length > 0 ? 1 : 0
