import type { CraftPayload, MeResponse } from '../contract'
import { items } from '../../data/items'
import { addItems, hasItems, spendItems } from './inventory'

// 手持ちの素材を recipe どおりに合成する
export function craftItem(me: MeResponse, { itemId, count }: CraftPayload): MeResponse {
  const recipe = items[itemId]?.recipe
  if (!recipe) throw new Error(`合成できないアイテム: ${itemId}`)
  if (!Number.isInteger(count) || count <= 0) throw new Error(`個数が不正: ${count}`)

  const costs = recipe.map((c) => ({ itemId: c.itemId, count: c.count * count }))
  if (!hasItems(me.user.items, costs)) throw new Error('素材が足りない')

  return {
    ...me,
    user: { ...me.user, items: addItems(spendItems(me.user.items, costs), [{ itemId, count }]) },
  }
}
