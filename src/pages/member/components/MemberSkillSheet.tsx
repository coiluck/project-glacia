import { useState } from 'react'
import { fill, useTranslations } from '../../../i18n'
import AttackRangeHex from '../../../components/common/AttackRangeHex'
import MaterialCostList from './MaterialCostList'
import SkillDescription from './SkillDescription'
import SkillPips from './SkillPips'
import { enhanceCharacter } from '../../../api/actions/characters'
import { characterMasters } from '../../../data/characters'
import { MAX_SKILL_LEVEL } from '../../../data/characters/const'
import { skillReach } from '../../../features/battle/battle'
import { skillEffectValues } from '../../../features/characters/describe'
import { resolveCharacter, type ResolvedCharacter } from '../../../features/characters/resolve'
import { hasItems } from '../../../features/inventory/inventory'
import { useInventoryStore } from '../../../stores/inventoryStore'

// i18n。スキル名・説明文はどちらも characters.json にある
const SKILL_TRANSLATION_MAPPING = Object.fromEntries(
  Object.values(characterMasters).flatMap((c) =>
    c.skills.flatMap((s): [string, string][] => [
      [s.def.nameKey, s.def.nameKey],
      [s.descriptionKey, s.descriptionKey],
    ]),
  ),
)

const TRANSLATION_MAPPING = {
  back: 'back',
  failed: 'failed',
  materialShort: 'materialShort',
  skillLevelTo: 'skillLevelTo',
}

// 射程プレビューの viewBox 基準。実寸は CSS 側で決める
const RANGE_HEX_SIZE = 20

// スキル1つの Lv 上げ。右から出る暗い列（system のメール添付と同じ形）
export default function MemberSkillSheet({
  character,
  skillId,
  onClose,
}: {
  character: ResolvedCharacter
  skillId: string
  onClose: () => void
}) {
  const tSkill = useTranslations('characters', SKILL_TRANSLATION_MAPPING)
  const t = useTranslations('member', TRANSLATION_MAPPING)
  const owned = useInventoryStore((s) => s.items)
  const [pending, setPending] = useState(false) // 応答待ち。二重に押させない
  const [error, setError] = useState<string | null>(null)

  const skill = character.skills.find((s) => s.def.id === skillId)
  if (!skill) return null

  const cost = skill.nextLevelCost
  const canLevelUp = cost !== null && hasItems(owned, cost)
  const values = skillEffectValues(skill)

  // 次のレベルの効果量。解決をもう一度通して、計算は resolve.ts だけに置く
  const next =
    cost === null
      ? null
      : resolveCharacter(character.master, {
          ...character.user,
          skillLevels: { ...character.user.skillLevels, [skillId]: skill.level + 1 },
        }).skills.find((s) => s.def.id === skillId)

  const levelUp = async () => {
    if (pending) return
    setPending(true)
    setError(null)
    try {
      await enhanceCharacter({ kind: 'skill', masterId: character.master.id, skillId })
    } catch (e) {
      setError(e instanceof Error ? e.message : t.failed)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <div className="member-detail-sheet-dim" onClick={onClose} />
      <section className="member-detail-sheet">
        <div className="member-detail-sheet-head">
          <button type="button" className="member-detail-sheet-back" onClick={onClose}>
            {t.back}
          </button>
          <h2 className="member-detail-sheet-title">{tSkill[skill.def.nameKey]}</h2>
        </div>

        <div className="member-detail-sheet-skill">
          <span className="member-detail-sheet-range">
            <AttackRangeHex tiles={skillReach(skill.def)} size={RANGE_HEX_SIZE} />
          </span>

          <div className="member-detail-sheet-main">
            <div className="member-detail-skill-head">
              <span className="member-detail-skill-name">{tSkill[skill.def.nameKey]}</span>
              <span className="member-detail-skill-level">
                Lv {skill.level}/{MAX_SKILL_LEVEL}
              </span>
              <SkillPips level={skill.level} />
              <span className="member-detail-skill-cost">AP {skill.def.apCost}</span>
            </div>

            <SkillDescription
              className="member-detail-skill-description"
              template={tSkill[skill.descriptionKey] ?? ''}
              values={next ? skillEffectValues(next) : values}
              before={next ? values : undefined}
            />

            {/* Lv 最大なら素材とボタンは出さない */}
            {cost && (
              <div className="member-detail-sheet-up">
                <MaterialCostList costs={cost} />
                <button
                  type="button"
                  className="member-detail-button"
                  disabled={pending || !canLevelUp}
                  onClick={levelUp}
                >
                  {canLevelUp ? fill(t.skillLevelTo, skill.level + 1) : t.materialShort}
                </button>
              </div>
            )}

            {error && <span className="member-detail-enhance-error">{error}</span>}
          </div>
        </div>
      </section>
    </>
  )
}
