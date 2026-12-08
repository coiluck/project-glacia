import { items } from '../../../data/items'

// 育成記録。経験値の小さい順
export const RECORDS = Object.values(items)
  .filter((i) => i.kind === 'exp')
  .sort((a, b) => (a.exp ?? 0) - (b.exp ?? 0))

// 選んだ育成記録の経験値の合計
export const recordExp = (use: Record<string, number>) =>
  RECORDS.reduce((sum, r) => sum + (r.exp ?? 0) * (use[r.id] ?? 0), 0)
