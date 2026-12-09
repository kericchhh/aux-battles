import { findViolations } from './source-rules.ts'

const found = (file: string, lines: string[]) =>
  findViolations(file, lines.join('\n')).map((v) => [v.rule, v.line])

describe('comment rule', () => {
  it('reports a line comment with its file and line', () => {
    expect(findViolations('src/lib/a.ts', ['const a = 1', '// explain a'].join('\n'))).toEqual([
      { file: 'src/lib/a.ts', line: 2, rule: 'comment', message: expect.any(String) },
    ])
  })

  it('reports block comments, including JSX ones', () => {
    expect(
      found('src/lib/b.tsx', [
        '/* block */',
        'export const B = () => (',
        '  <div>',
        '    {/* hidden */}',
        '  </div>',
        ')',
      ]),
    ).toEqual([
      ['comment', 1],
      ['comment', 4],
    ])
  })

  it('reports comments in css', () => {
    expect(found('src/styles/c.css', ['.c {', '  /* spacing */', '  margin: 0;', '}'])).toEqual([
      ['comment', 2],
    ])
  })

  it('ignores comment-like text inside strings', () => {
    expect(found('src/lib/d.ts', ["const url = 'https://x.dev'", 'const s = "a // b"'])).toEqual([])
  })

  it('skips the generated api types', () => {
    expect(found('src/api/types.gen.ts', ['// generated', 'export type A = string'])).toEqual([])
  })
})

describe('raw-colour rule', () => {
  it('reports hex colours in strings and template literals', () => {
    expect(
      found('src/lib/e.ts', ["const a = '#fff'", 'const b = "#1a2b3c"', 'const c = `#1a2b3c80`']),
    ).toEqual([
      ['raw-colour', 1],
      ['raw-colour', 2],
      ['raw-colour', 3],
    ])
  })

  it('reports rgb, hsl and oklch colours', () => {
    expect(
      found('src/lib/f.tsx', [
        'const a = `rgb(0 0 0 / ${alpha})`',
        "const b = 'hsl(200 50% 50%)'",
        "const c = 'oklch(0.7 0.1 200)'",
      ]),
    ).toEqual([
      ['raw-colour', 1],
      ['raw-colour', 2],
      ['raw-colour', 3],
    ])
  })

  it('allows the skip link anchor', () => {
    expect(found('src/app/g.tsx', ['export const G = () => <a href="#main">Skip</a>'])).toEqual([])
  })

  it('does not check css files', () => {
    expect(found('src/styles/theme.css', [':root {', '  --ink: #1a2b3c;', '}'])).toEqual([])
  })

  it('allows the three.js palette files', () => {
    expect(
      found('src/features/auth/desk-scene/look.ts', ["export const wood = '#8b5a2b'"]),
    ).toEqual([])
    expect(
      found('src/features/auth/desk-scene/materials.ts', ["export const felt = 'rgb(20 60 40)'"]),
    ).toEqual([])
  })
})

describe('class-count rule', () => {
  it('reports a className with more than five classes', () => {
    expect(
      found('src/lib/h.tsx', ['export const H = () => <div className="a b c d e f" />']),
    ).toEqual([['class-count', 1]])
  })

  it('allows a className with five classes', () => {
    expect(
      found('src/lib/i.tsx', ['export const I = () => <div className="a b c d e" />']),
    ).toEqual([])
  })

  it('counts the string literals passed to cn together', () => {
    expect(
      found('src/lib/j.tsx', [
        'export const J = ({ on }: { on: boolean }) => (',
        "  <div className={cn('a b c', on && 'd e f')} />",
        ')',
      ]),
    ).toEqual([['class-count', 2]])
  })
})
