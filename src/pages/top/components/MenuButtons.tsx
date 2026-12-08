import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslations } from '../../../i18n'
import { paths } from '../../../router/paths'
import { exchangeToday } from '../../../features/exchange/exchange'
import { claimableDailySlots } from '../../../features/mission/daily'
import { claimablePermanentIds } from '../../../features/mission/permanent'
import { useCharacterStore } from '../../../stores/characterStore'
import { useExchangeStore } from '../../../stores/exchangeStore'
import { useMissionStore } from '../../../stores/missionStore'
import { useProgressStore } from '../../../stores/progressStore'
import { useRankStore } from '../../../stores/rankStore'
import { selectStamina, useStaminaStore } from '../../../stores/staminaStore'
import StaminaRecover from './StaminaRecover'

const TRANSLATION_MAPPING = {
  battle: 'battle',
  party: 'party',
  member: 'member',
  mission: 'mission',
  exchange: 'exchange',
  recruit: 'recruit',
  base: 'base',
  warehouse: 'warehouse',
}

// Top画面右のメインメニュー
export default function MenuButtons() {
  const t = useTranslations('top', TRANSLATION_MAPPING)
  const stamina = useStaminaStore((s) => selectStamina(s).stamina)
  const staminaMax = useStaminaStore((s) => s.base.stamina_max)
  const now = useStaminaStore((s) => s.now)
  const rank = useRankStore((s) => s.rank)
  const clearedStageIds = useProgressStore((s) => s.clearedStageIds)
  const owned = useCharacterStore((s) => s.owned)
  const missionBase = useMissionStore((s) => s.base)
  const missionDone = useMissionStore((s) => s.done)
  const exchangeBase = useExchangeStore((s) => s.base)

  // 受け取れるものがあるか（共通メニューのバッジと同じ条件）
  const missionNotice =
    claimableDailySlots(missionBase, now).length > 0 ||
    claimablePermanentIds(
      { user: { rank, cleared_stage_ids: clearedStageIds }, characters: Object.values(owned) },
      missionDone,
    ).length > 0
  const exchangeNotice = !exchangeToday(exchangeBase, now).claimed

  const [isStaminaOpen, setIsStaminaOpen] = useState(false)

  return (
    <>
    <nav className="top-menu-buttons">
      <div className="top-menu-buttons-row">
        <Link to={paths.story} className="top-menu-button-battle">
          <div className="top-menu-button-stamina-container">
            <div className="top-menu-button-stamina-icon" />

            <div className="top-menu-button-stamina-value-container">
              <span className="top-menu-button-stamina-value">{stamina}</span>
              <span className="top-menu-button-stamina-max">MAX {staminaMax}</span>
            </div>

            <div className="top-menu-button-stamina-button-container">
              {/* Link の中にあるので遷移させない */}
              <button
                type="button"
                className="top-menu-button-stamina-button"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  setIsStaminaOpen(true)
                }}
              />
            </div>
          </div>

          <span>{t.battle}</span>
        </Link>
      </div>

      <div className="top-menu-buttons-row">
        <Link to={paths.party} className="top-menu-button-party">
          <span>{t.party}</span>
          <div className="top-menu-button-icon top-menu-button-party-icon" />
        </Link>
        <Link to={paths.member} className="top-menu-button-member">
          <span>{t.member}</span>
          <div className="top-menu-button-icon top-menu-button-member-icon" />
        </Link>
      </div>

      <div className="top-menu-buttons-row">
        <Link to={paths.mission} className={missionNotice ? 'has-badge' : undefined}>
          <span>{t.mission}</span>
          <div className="top-menu-button-icon top-menu-button-mission-icon" />
          {missionNotice && <i className="top-menu-button-badge" />}
        </Link>
        <Link to={paths.exchange} className={exchangeNotice ? 'has-badge' : undefined}>
          <span>{t.exchange}</span>
          <div className="top-menu-button-icon top-menu-button-exchange-icon" />
          {exchangeNotice && <i className="top-menu-button-badge" />}
        </Link>
        <Link to={paths.recruit}>
          <span>{t.recruit}</span>
          <div className="top-menu-button-icon top-menu-button-recruit-icon" />
        </Link>
      </div>

      <div className="top-menu-buttons-row">
        <Link to={paths.base} className="top-menu-button-base">
          <span>{t.base}</span>
          <div className="top-menu-button-icon top-menu-button-base-icon" />
        </Link>
        <Link to={paths.warehouse} className="top-menu-button-store">{t.warehouse}</Link>
      </div>
    </nav>
    {isStaminaOpen && <StaminaRecover onClose={() => setIsStaminaOpen(false)} />}
    </>
  )
}
