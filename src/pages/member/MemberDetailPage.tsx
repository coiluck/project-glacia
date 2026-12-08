import { useEffect, useState, type PointerEvent } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import Screen from '../../layouts/Screen'
import { paths } from '../../router/paths'
import { useTranslations } from '../../i18n'
import { saveParty } from '../../api/actions/party'
import { useBackHandler } from '../../hooks/useBackHandler'
import Arrow from './components/Arrow'
import MemberLevelPanel from './components/MemberLevelPanel'
import MemberSkillPanel from './components/MemberSkillPanel'
import MemberSkillSheet from './components/MemberSkillSheet'
import { recordExp } from './components/records'
import { characterMasters } from '../../data/characters'
import { classIcons } from '../../data/characters/classIcons'
import { MAX_DUPE, RARITIES } from '../../data/characters/const'
import type { Status } from '../../data/characters/types'
import { unitClasses } from '../../data/unitClasses'
import { describeDupeBonus } from '../../features/characters/describe'
import { gainExp } from '../../features/characters/growth'
import { resolveCharacter, resolveOwned } from '../../features/characters/resolve'
import { useCharacterStore } from '../../stores/characterStore'

const TRANSLATION_MAPPING = {
  status: 'status',
  dupe: 'dupe',
  dupeSkillAp: 'dupeSkillAp',
}

// i18n。キャラ名は characters.json、兵科名は battle.json にある
const CHARACTER_TRANSLATION_MAPPING = Object.fromEntries(
  Object.values(characterMasters).map((c) => [c.nameKey, c.nameKey]),
)

const CLASS_TRANSLATION_MAPPING = Object.fromEntries(
  Object.values(unitClasses).map((c) => [c.nameKey, c.nameKey]),
)

const STAT_ROWS: { label: string; key: keyof Status }[] = [
  { label: 'HP', key: 'hp' },
  { label: 'ATK', key: 'attack' },
  { label: 'DEF', key: 'defense' },
]

// 兵科アイコン
function ClassIcon({ classId }: { classId: string }) {
  const path = classIcons[classId]
  if (!path) return null
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d={path} />
    </svg>
  )
}

// キャラ詳細・強化画面。上にレベル、下にステータスとスキル。スキルの Lv 上げだけ右から窓を出す
export default function MemberDetailPage() {
  const { characterId } = useParams()
  const tCharacter = useTranslations('characters', CHARACTER_TRANSLATION_MAPPING)
  const tClass = useTranslations('battle', CLASS_TRANSLATION_MAPPING)
  const t = useTranslations('member', TRANSLATION_MAPPING)
  const owned = useCharacterStore((s) => s.owned)

  useEffect(() => () => void saveParty(), [])

  const [use, setUse] = useState<Record<string, number>>({}) // レベルアップに使う育成記録の個数
  const [openSkillId, setOpenSkillId] = useState<string | null>(null) // Lv 上げの窓を開いているスキル

  const [tip, setTip] = useState<number | null>(null)
  const closeTip = (e: PointerEvent<HTMLDivElement>) => {
    if (!(e.target as HTMLElement).closest('.member-detail-dupe-item')) setTip(null)
  }

  // リソースバーの戻るボタンは、窓が開いていれば窓を閉じる
  useBackHandler(() => {
    if (openSkillId === null) return false
    setOpenSkillId(null)
    return true
  })

  const character = resolveOwned(owned, characterId ?? '')
  // 未所持・マスター未定義なら一覧へ
  if (!character) return <Navigate to={paths.member} replace />

  const { master, user } = character
  const unitClass = unitClasses[master.classId]

  // 選んだ育成記録で上がったあとのステータス。上がらないなら null
  const afterLevel = gainExp(master, user, recordExp(use)).level
  const after = afterLevel > character.level ? resolveCharacter(master, { ...user, level: afterLevel }).status : null

  return (
    <>
      <div className={`page page-member-detail is-rarity-${master.rarity}`} onPointerOver={closeTip}>
        <div className="member-detail-portrait">
          <img
            src={`${import.meta.env.BASE_URL}images/character/full_body/${master.id}.avif`}
            alt={tCharacter[master.nameKey]}
          />
        </div>

        <div className="member-detail-main">
          <div className="member-detail-header">
            <span className="member-detail-class-badge">
              <ClassIcon classId={master.classId} />
            </span>
            <div className="member-detail-title">
              <p className="member-detail-class">{unitClass ? tClass[unitClass.nameKey] : ''}</p>
              <p className="member-detail-name">{tCharacter[master.nameKey]}</p>
            </div>
            <div className="member-detail-rarity">
              {RARITIES.map((rarity) => (
                <span key={rarity} className={`member-detail-star${rarity <= master.rarity ? '' : ' is-off'}`}>
                  ★
                </span>
              ))}
            </div>
          </div>

          <MemberLevelPanel character={character} use={use} onUseChange={setUse} />

          <div className="member-detail-lower">
            <div className="member-detail-stat-col">
              <h2 className="member-detail-caption">{t.status}</h2>
              <section className="member-detail-panel member-detail-data">
                <dl className="member-detail-stat-rows">
                  {STAT_ROWS.map(({ label, key }) => {
                    const now = character.status[key]
                    const next = after?.[key]
                    return (
                      <div key={key} className="member-detail-stat-row">
                        <dt>{label}</dt>
                        <dd>
                          <span className="member-detail-stat-value">{now}</span>
                          {next !== undefined && next !== now && (
                            <>
                              <Arrow />
                              <span className="member-detail-stat-value is-after">{next}</span>
                              <span className="member-detail-stat-plus">+{next - now}</span>
                            </>
                          )}
                        </dd>
                      </div>
                    )
                  })}
                </dl>

                {/* 凸。ガチャで重ねるものなのでここに操作は無い。効果は触れている1つだけ出す */}
                <div className="member-detail-dupe">
                  <div className="member-detail-dupe-head">
                    <span>{t.dupe}</span>
                    <b>
                      {user.dupe}/{MAX_DUPE}
                    </b>
                  </div>
                  <ul className="member-detail-dupe-list">
                    {master.dupeBonuses.map((bonus, i) => (
                      <li
                        key={i}
                        className={`member-detail-dupe-item${i < user.dupe ? ' is-unlocked' : ''}${
                          tip === i ? ' is-tipped' : ''
                        }`}
                        onPointerEnter={() => setTip(i)}
                      >
                        <span className="member-detail-dupe-node">{i + 1}</span>
                        <span className="member-detail-dupe-tip" role="tooltip">
                          {describeDupeBonus(bonus, t.dupeSkillAp).map((part) => (
                            <span key={part}>{part}</span>
                          ))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            </div>

            <MemberSkillPanel character={character} onOpen={setOpenSkillId} />
          </div>
        </div>

        {openSkillId && (
          <MemberSkillSheet character={character} skillId={openSkillId} onClose={() => setOpenSkillId(null)} />
        )}
      </div>

      <Screen background="images/start/hex-frame.jpg" />
    </>
  )
}
