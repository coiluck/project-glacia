import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseCredits, parseTerms } from './docs'

const read = (name: string) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8')
const lineCount = (raw: string) => raw.split(/\r?\n/).filter((s) => s.trim()).length

describe('利用規約', () => {
  const raw = read('terms.md')
  const terms = parseTerms(raw)

  it('どの行も前文・条の見出し・条の本文・制定日のどれかに入る', () => {
    const parsed =
      terms.preamble.length +
      terms.articles.reduce((sum, a) => sum + 1 + a.lines.length, 0) +
      (terms.date ? 1 : 0)
    expect(parsed).toBe(lineCount(raw))
  })

  it('条は第1条から順に並び、どの条にも本文がある', () => {
    terms.articles.forEach((a, i) => {
      expect(a.no, a.title).toBe(`第${i + 1}条`)
      expect(a.lines.length, a.no).toBeGreaterThan(0)
    })
  })

  it('制定日がある', () => {
    expect(terms.date).not.toBe('')
  })
})

describe('クレジット', () => {
  const raw = read('credit.md')
  const groups = parseCredits(raw)

  it('どの行も見出しか、その下の項目に入る', () => {
    expect(groups.reduce((sum, g) => sum + 1 + g.items.length, 0)).toBe(lineCount(raw))
  })

  it('空の見出しがない', () => {
    expect(groups.filter((g) => g.items.length === 0).map((g) => g.heading)).toEqual([])
  })
})
