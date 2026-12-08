// スキルの説明文の組み立て。
// 効果量はスキルレベルと凸で変わるので、i18n 側は数値を {0} {1} … で空けておき、
// 解決済みの ResolvedSkill から埋める。
import type { DupeBonus } from '../../data/characters/types'
import { fill } from '../../i18n/fill'
import type { SkillEffect } from '../battle/types'
import type { ResolvedSkill } from './resolve'

// 効果量（damage は power、それ以外は amount）。resolve.ts の addPower と対になる
function effectValue(effect: SkillEffect): number {
  switch (effect.type) {
    case 'damage':
      return effect.power
    case 'healHp':
      return effect.amount
    case 'grantAp':
      return effect.amount
  }
}

// 説明文の {0} {1} … に入る効果量。添字の並びは effectGrowth と同じ（どちらも def.effect 基準）
export function skillEffectValues(skill: Pick<ResolvedSkill, 'def'>): number[] {
  return skill.def.effect.map(effectValue)
}

// 説明文の {0} {1} … を def.effect の同じ添字の効果量で埋める
export function formatSkillDescription(template: string, skill: Pick<ResolvedSkill, 'def'>): string {
  return fill(template, ...skillEffectValues(skill))
}

// 凸1つ分の効果を項目ごとの文にする。skillApTemplate は i18n の「スキルAP {0}」
export function describeDupeBonus(bonus: DupeBonus, skillApTemplate: string): string[] {
  const parts: string[] = []
  if (bonus.status?.hp) parts.push(`HP +${bonus.status.hp}`)
  if (bonus.status?.attack) parts.push(`ATK +${bonus.status.attack}`)
  if (bonus.status?.defense) parts.push(`DEF +${bonus.status.defense}`)
  if (bonus.skillApCost) parts.push(fill(skillApTemplate, bonus.skillApCost))
  return parts
}
