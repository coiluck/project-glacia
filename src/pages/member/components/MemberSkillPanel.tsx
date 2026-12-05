import { useTranslations } from '../../../i18n'
import AttackRangeHex from '../../../components/common/AttackRangeHex'
import SkillDescription from './SkillDescription'
import SkillPips from './SkillPips'
import { characterMasters } from '../../../data/characters'
import { MAX_SKILL_LEVEL } from '../../../data/characters/const'
import { skillReach } from '../../../features/battle/battle'
import { skillEffectValues } from '../../../features/characters/describe'
import type { ResolvedCharacter } from '../../../features/characters/resolve'
import { useCharacterStore } from '../../../stores/characterStore'

// i18n。スキル名・説明文はどちらも characters.json にある
const SKILL_TRANSLATION_MAPPING = Object.fromEntries(
  Object.values(characterMasters).flatMap((c) =>
    c.skills.flatMap((s): [string, string][] => [
      [s.def.nameKey, s.def.nameKey],
      [s.descriptionKey, s.descriptionKey],
    ]),
  ),
)

// 射程プレビューの viewBox 基準。実寸は CSS 側で決める
const RANGE_HEX_SIZE = 20

// キャラが持つスキルの一覧。行を押すと出撃に使うスキルが替わる。Lv 上げは窓を開く
export default function MemberSkillPanel({
  character,
  onOpen,
}: {
  character: ResolvedCharacter
  onOpen: (skillId: string) => void
}) {
  const tSkill = useTranslations('characters', SKILL_TRANSLATION_MAPPING)
  const t = useTranslations('member', { skill: 'skill', skillLevelUp: 'skillLevelUp' })
  const setSelectedSkill = useCharacterStore((s) => s.setSelectedSkill)

  return (
    <div className="member-detail-skills">
      <h2 className="member-detail-caption">{t.skill}</h2>

      {character.skills.map((skill) => {
        const isSelected = skill.def.id === character.user.selectedSkillId

        return (
          <div
            key={skill.def.id}
            className={`member-detail-skill${isSelected ? ' is-selected' : ''}`}
            onClick={() => setSelectedSkill(character.master.id, skill.def.id)}
          >
            <span className="member-detail-skill-range">
              <AttackRangeHex tiles={skillReach(skill.def)} size={RANGE_HEX_SIZE} />
              <span className="member-detail-skill-cost">AP {skill.def.apCost}</span>
            </span>

            <span className="member-detail-skill-main">
              <span className="member-detail-skill-head">
                <span className="member-detail-skill-name">{tSkill[skill.def.nameKey]}</span>
                <span className="member-detail-skill-level">
                  Lv {skill.level}/{MAX_SKILL_LEVEL}
                </span>
                <SkillPips level={skill.level} />
                <button
                  type="button"
                  className="member-detail-sub-button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onOpen(skill.def.id)
                  }}
                >
                  {t.skillLevelUp}
                  {/* 押せると分かるように » を添える */}
                  <svg className="member-detail-skill-up-arrow" viewBox="0 0 16 16" aria-hidden>
                    <path d="M3 3l5 5-5 5 M9 3l5 5-5 5" />
                  </svg>
                </button>
              </span>

              <SkillDescription
                className="member-detail-skill-description"
                template={tSkill[skill.descriptionKey] ?? ''}
                values={skillEffectValues(skill)}
              />
            </span>
          </div>
        )
      })}
    </div>
  )
}
