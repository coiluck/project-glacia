import { apiPost } from '../client'
import { distribute } from '../sync'
import type { CommandResponse, CraftPayload } from '../../features/contract'

// 素材を合成する
export async function craftItem(payload: CraftPayload): Promise<void> {
  const res = await apiPost<CommandResponse<null>>('/craft', payload)
  distribute(res.me)
}
