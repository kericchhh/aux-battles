import { parseSync, Visitor } from 'oxc-parser'
import type { CallExpression, JSXAttribute, Node } from 'oxc-parser'

export type Violation = { file: string; line: number; rule: string; message: string }

type Finding = { offset: number; rule: string; message: string }

const generatedFiles = ['src/api/types.gen.ts']
const threeSceneDir = 'src/features/auth/desk-scene/'
const maxClasses = 5
const rawColour =
  /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i
const commentMessage = 'remove the comment; say it through names instead'
const colourMessage = 'use a design token from theme.css instead of a raw colour'
const classMessage = `keep className to ${maxClasses} classes; move the look into a semantic class`

export function findViolations(file: string, source: string): Violation[] {
  if (generatedFiles.includes(file)) return []
  const findings = file.endsWith('.css') ? cssComments(source) : scriptFindings(file, source)
  return findings
    .map((f) => ({ file, line: lineAt(source, f.offset), rule: f.rule, message: f.message }))
    .sort((a, b) => a.line - b.line)
}

function lineAt(source: string, offset: number): number {
  let line = 1
  for (let i = 0; i < offset; i++) if (source[i] === '\n') line++
  return line
}

function cssComments(source: string): Finding[] {
  const found: Finding[] = []
  let quote = ''
  for (let i = 0; i < source.length; i++) {
    const char = source[i]
    if (quote) {
      if (char === '\\') i++
      else if (char === quote) quote = ''
    } else if (char === '"' || char === "'") {
      quote = char
    } else if (char === '/' && source[i + 1] === '*') {
      found.push({ offset: i, rule: 'comment', message: commentMessage })
      i = cssCommentEnd(source, i)
    }
  }
  return found
}

function cssCommentEnd(source: string, start: number): number {
  const end = source.indexOf('*/', start + 2)
  return end === -1 ? source.length : end + 1
}

function scriptFindings(file: string, source: string): Finding[] {
  const result = parseSync(file, source)
  const found: Finding[] = result.comments.map((c) => ({
    offset: c.start,
    rule: 'comment',
    message: commentMessage,
  }))
  const checkColours = !file.startsWith(threeSceneDir)
  new Visitor({
    Literal(node) {
      if (checkColours && typeof node.value === 'string') addColour(found, node.start, node.value)
    },
    TemplateElement(node) {
      if (checkColours) addColour(found, node.start, node.value.raw)
    },
    JSXAttribute(node) {
      addClassCount(found, node)
    },
  }).visit(result.program)
  return found
}

function addColour(found: Finding[], offset: number, text: string) {
  if (rawColour.test(text)) found.push({ offset, rule: 'raw-colour', message: colourMessage })
}

function addClassCount(found: Finding[], node: JSXAttribute) {
  if (node.name.type !== 'JSXIdentifier' || node.name.name !== 'className') return
  if (classCount(node.value) > maxClasses) {
    found.push({ offset: node.start, rule: 'class-count', message: classMessage })
  }
}

function classCount(node: Node | null): number {
  if (!node) return 0
  switch (node.type) {
    case 'Literal':
      return wordCount(node.value)
    case 'TemplateLiteral':
      return node.quasis.reduce((sum, q) => sum + wordCount(q.value.raw), 0)
    case 'JSXExpressionContainer':
      return node.expression.type === 'JSXEmptyExpression' ? 0 : classCount(node.expression)
    case 'LogicalExpression':
      return classCount(node.right)
    case 'ConditionalExpression':
      return Math.max(classCount(node.consequent), classCount(node.alternate))
    case 'CallExpression':
      return cnClassCount(node)
    default:
      return 0
  }
}

function cnClassCount(call: CallExpression): number {
  const isCn = call.callee.type === 'Identifier' && call.callee.name === 'cn'
  return isCn ? call.arguments.reduce((sum, arg) => sum + classCount(arg), 0) : 0
}

function wordCount(text: unknown): number {
  return typeof text === 'string' ? text.split(/\s+/).filter(Boolean).length : 0
}
