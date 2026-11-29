// 利用規約とクレジットの md を、ダイアログで組める形に分ける

// 番号つきの項（n = '1'）、箇条書き（n = '・'）、地の文（n なし）
export interface DocLine {
  n?: string
  text: string
}

export interface TermsArticle {
  no: string // 第1条
  title: string // 定義
  lines: DocLine[]
}

export interface Terms {
  preamble: DocLine[]
  articles: TermsArticle[]
  date: string // 2026年9月30日 制定
}

export interface CreditGroup {
  heading: string
  items: string[]
}

const nonEmptyLines = (raw: string) =>
  raw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)

function docLine(line: string): DocLine {
  const numbered = line.match(/^(\d+)\.\s*(.+)$/)
  if (numbered) return { n: numbered[1], text: numbered[2] }
  const bullet = line.match(/^•\s*(.+)$/)
  if (bullet) return { n: '・', text: bullet[1] }
  return { text: line }
}

export function parseTerms(raw: string): Terms {
  const terms: Terms = { preamble: [], articles: [], date: '' }
  let current: TermsArticle | null = null
  for (const line of nonEmptyLines(raw)) {
    const head = line.match(/^(第\d+条)（(.+)）$/)
    if (head) {
      current = { no: head[1], title: head[2], lines: [] }
      terms.articles.push(current)
    } else if (/制定$/.test(line)) {
      terms.date = line
    } else {
      ;(current ? current.lines : terms.preamble).push(docLine(line))
    }
  }
  return terms
}

// 【見出し】の下に項目が並ぶ
export function parseCredits(raw: string): CreditGroup[] {
  const groups: CreditGroup[] = []
  for (const line of nonEmptyLines(raw)) {
    const head = line.match(/^【(.+)】$/)
    if (head) groups.push({ heading: head[1], items: [] })
    else groups.at(-1)?.items.push(line)
  }
  return groups
}
