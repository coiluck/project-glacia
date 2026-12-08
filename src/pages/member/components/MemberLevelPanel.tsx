import { useState } from 'react'
import { useTranslations } from '../../../i18n'
import MaterialCostList from './MaterialCostList'
import Arrow from './Arrow'
import { RECORDS, recordExp } from './records'
import BillIcon from '../../../components/common/BillIcon'
import ItemIcon from '../../../components/common/ItemIcon'
import { enhanceCharacter } from '../../../api/actions/characters'
import type { EnhancePayload } from '../../../features/contract'
import { LIMIT_BREAK_LEVELS, MAX_LEVEL } from '../../../data/characters/const'
import { expToCap, gainExp, maxLevel } from '../../../features/characters/growth'
import { hasItems } from '../../../features/inventory/inventory'
import type { ResolvedCharacter } from '../../../features/characters/resolve'
import { useInventoryStore } from '../../../stores/inventoryStore'
import { useResourceStore } from '../../../stores/resourceStore'

const RECORD_TRANSLATION_MAPPING = Object.fromEntries(RECORDS.map((r) => [r.nameKey, r.nameKey]))

const TRANSLATION_MAPPING = {
  failed: 'failed',
  gateOpen: 'gateOpen',
  level: 'level',
  levelUp: 'levelUp',
  owned: 'owned',
  fillToCap: 'fillToCap',
  clear: 'clear',
  limitBreak: 'limitBreak',
  cap: 'cap',
  release: 'release',
  materialShort: 'materialShort',
}

interface MemberLevelPanelProps {
  character: ResolvedCharacter
  use: Record<string, number> // 使う育成記録の個数。ステータスの予告にも使うのでページが持つ
  onUseChange: (use: Record<string, number>) => void
}

// レベル。上に数値とレベルの道、下に育成記録の選択。上限に着いたら下は上限解放に替わる
export default function MemberLevelPanel({ character, use, onUseChange }: MemberLevelPanelProps) {
  const { master, user } = character
  const tItem = useTranslations('items', RECORD_TRANSLATION_MAPPING)
  const t = useTranslations('member', TRANSLATION_MAPPING)
  const owned = useInventoryStore((s) => s.items)
  const currency = useResourceStore((s) => s.currency)
  const [pending, setPending] = useState(false) // 応答待ち。二重に押させない
  const [error, setError] = useState<string | null>(null)

  const walls = LIMIT_BREAK_LEVELS[master.rarity]
  const rarityMax = MAX_LEVEL[master.rarity]
  const cap = character.maxLevel
  const room = expToCap(master, user) // 上限まであと何経験値か。0 なら上限
  const total = recordExp(use)
  const afterLevel = gainExp(master, user, total).level

  const run = async (payload: EnhancePayload) => {
    if (pending) return
    setPending(true)
    setError(null)
    try {
      await enhanceCharacter(payload)
      onUseChange({})
    } catch (e) {
      setError(e instanceof Error ? e.message : t.failed)
    } finally {
      setPending(false)
    }
  }

  // レベルアップ
  // 上限を超える分は捨てられるので、超える前の1つまでは足せる
  const canAdd = (id: string) => (owned[id] ?? 0) > (use[id] ?? 0) && total < room
  const step = (id: string, delta: number) =>
    onUseChange({ ...use, [id]: Math.max(0, (use[id] ?? 0) + delta) })

  // 上限まで自動で選ぶ
  const fillToCap = () => {
    const next: Record<string, number> = {}
    let sum = 0
    while (sum < room) {
      const rem = room - sum
      const avail = RECORDS.filter((r) => (owned[r.id] ?? 0) > (next[r.id] ?? 0))
      if (avail.length === 0) break
      const pick = [...avail].reverse().find((r) => (r.exp ?? 0) <= rem) ?? avail[0]
      next[pick.id] = (next[pick.id] ?? 0) + 1
      sum += pick.exp ?? 0
    }
    onUseChange(next)
  }

  const levelUp = () =>
    run({
      kind: 'level',
      masterId: master.id,
      use: RECORDS.filter((r) => use[r.id]).map((r) => ({ itemId: r.id, count: use[r.id] })),
    })

  const canFill = room > 0 && RECORDS.some((r) => (owned[r.id] ?? 0) > 0)
  const shortCurrency = currency < total

  // 上限解放
  const cost = character.nextLimitBreakCost
  const canRelease = character.canLimitBreak && cost !== null && hasItems(owned, cost)
  const release = () => run({ kind: 'limitBreak', masterId: master.id })

  // ─ レベルの道。Lv1 から レア度の最大レベルまで。上限解放の壁は道の途中の関門 ─
  const pos = (level: number) => ((level - 1) / (rarityMax - 1)) * 100
  const done = pos(character.level)
  const reach = pos(afterLevel)
  const gateState = (i: number) =>
    i < user.limitBreak ? ' is-open' : i === user.limitBreak && character.canLimitBreak ? ' is-ready' : ''

  const track = (
    <div className="member-detail-track">
      <span className="member-detail-track-mark" style={{ width: `${done}%` }}>
        <span className="member-detail-track-mark-text">
          LV {character.level}
          {afterLevel !== character.level && (
            <span className="member-detail-track-mark-preview">
              <Arrow />
              {afterLevel}
            </span>
          )}
        </span>
      </span>

      <span className="member-detail-track-bar">
        <i className="member-detail-track-done" style={{ width: `${done}%` }} />
        {reach > done && (
          <i className="member-detail-track-reach" style={{ left: `${done}%`, width: `${reach - done}%` }} />
        )}
        {cap < rarityMax && <i className="member-detail-track-locked" style={{ left: `${pos(cap)}%` }} />}
      </span>

      {walls.map((wall, i) => (
        <span key={wall}>
          <span className={`member-detail-track-gate${gateState(i)}`} style={{ left: `${pos(wall)}%` }} />
          <span className="member-detail-track-label" style={{ left: `${pos(wall)}%` }}>
            <b>Lv{wall}</b> {i < user.limitBreak ? t.gateOpen : t.limitBreak}
          </span>
        </span>
      ))}
      <span className="member-detail-track-now" style={{ left: `${done}%` }} />

      <span className="member-detail-track-label is-start">
        <b>Lv1</b>
      </span>
      <span className="member-detail-track-label is-end">
        <b>Lv{rarityMax}</b>
      </span>
    </div>
  )

  return (
    <section className="member-detail-panel member-detail-level">
      <div className="member-detail-level-head">
        <div className="member-detail-level-top">
          <span className="member-detail-level-title">{t.level}</span>
          <span className="member-detail-level-value">
            <b>{character.level}</b>
            <i>/{cap}</i>
          </span>
        </div>
        {track}
      </div>

      {room > 0 ? (
        <div className="member-detail-levelup">
          <div className="member-detail-record-rows">
            {RECORDS.map((r) => {
              const have = owned[r.id] ?? 0
              const count = use[r.id] ?? 0
              return (
                <div key={r.id} className={`member-detail-record${have ? '' : ' is-empty'}`}>
                  <ItemIcon item={r} className="member-detail-record-icon" />
                  <span className="member-detail-record-name">{tItem[r.nameKey]}</span>
                  <span className="member-detail-record-exp">+{r.exp}</span>
                  <span className="member-detail-record-owned">
                    {t.owned} <b>{have}</b>
                  </span>
                  <span className={`member-detail-stepper${count ? ' is-active' : ''}`}>
                    <button type="button" disabled={count === 0} onClick={() => step(r.id, -1)}>
                      −
                    </button>
                    <span>{count}</span>
                    <button type="button" disabled={!canAdd(r.id)} onClick={() => step(r.id, 1)}>
                      ＋
                    </button>
                  </span>
                </div>
              )
            })}
          </div>

          <div className="member-detail-levelup-side">
            <span className={`member-detail-level-cost${shortCurrency ? ' is-short' : ''}`}>
              <BillIcon className="member-detail-bill" />
              <b>−{total.toLocaleString('en-US')}</b>
              <span className="member-detail-level-cost-owned">
                {t.owned} <b>{currency.toLocaleString('en-US')}</b>
              </span>
            </span>
            <div className="member-detail-levelup-actions">
              <button type="button" className="member-detail-sub-button" disabled={!canFill} onClick={fillToCap}>
                {t.fillToCap}
              </button>
              <button
                type="button"
                className="member-detail-sub-button"
                disabled={total === 0}
                onClick={() => onUseChange({})}
              >
                {t.clear}
              </button>
              <button
                type="button"
                className="member-detail-button"
                disabled={pending || total === 0 || shortCurrency}
                onClick={levelUp}
              >
                {t.levelUp}
              </button>
            </div>
          </div>
        </div>
      ) : (
        // 上限に着いた。解放が残っていれば、ここで解放する
        cost && (
          <>
            <div className="member-detail-limit-break">
              <span className="member-detail-cap-jump">
                {t.cap}
                <b>Lv{cap}</b>
                <Arrow />
                <b className="is-after">Lv{maxLevel(master.rarity, user.limitBreak + 1)}</b>
              </span>
              <button
                type="button"
                className="member-detail-button"
                disabled={pending || !canRelease}
                onClick={release}
              >
                {canRelease ? t.release : t.materialShort}
              </button>
            </div>
            <MaterialCostList costs={cost} />
          </>
        )
      )}

      {error && <span className="member-detail-enhance-error">{error}</span>}
    </section>
  )
}
