import { MAX_SKILL_LEVEL } from '../../../data/characters/const'

// スキルレベルの目盛り。上がっているぶんを塗る
export default function SkillPips({ level }: { level: number }) {
  return (
    <span className="member-detail-pips" aria-hidden>
      {Array.from({ length: MAX_SKILL_LEVEL }, (_, i) => (
        <i key={i} className={i < level ? 'is-on' : undefined} />
      ))}
    </span>
  )
}
