import type { CraftPayload } from '../../../src/features/contract'
import { craftItem } from '../../../src/features/inventory/craft'
import type { Command } from './types'

// POST /craft
export const craft: Command<null> = (me, body) => ({
  me: craftItem(me, body as CraftPayload),
  result: null,
})
