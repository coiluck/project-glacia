import { useState } from 'react'
import { logout } from '../../../api/actions/auth'
import { useTranslations } from '../../../i18n'
import ViewportLayer from '../../../layouts/ViewportLayer'
import { useAccountStore } from '../../../stores/accountStore'
import StartDrawer from './StartDrawer'

interface AccountPanelProps {
  onClose: () => void
  onLoggedOut: () => void
}

// アカウント管理画面
export default function AccountPanel({ onClose, onLoggedOut }: AccountPanelProps) {
  const t = useTranslations('start', {
    manageAccount: 'manageAccount',
    name: 'name',
    transferCode: 'transferCode',
    transferNote: 'transferNote',
    logout: 'logout',
  })

  const id = useAccountStore((s) => s.id)
  const username = useAccountStore((s) => s.username)
  const [pending, setPending] = useState(false)

  const handleLogout = async () => {
    if (pending) return
    setPending(true)
    await logout()
    onLoggedOut()
  }

  return (
    <ViewportLayer>
      <StartDrawer title={t.manageAccount} onClose={onClose}>
        <dl className="start-account-rows">
          <div>
            <dt>{t.name}</dt>
            <dd>{username ?? '---'}</dd>
          </div>
          <div>
            <dt>{t.transferCode}</dt>
            <dd className="start-account-code">{id ?? '---'}</dd>
          </div>
        </dl>

        <p className="start-account-note">{t.transferNote}</p>

        <button type="button" className="start-account-logout" onClick={handleLogout} disabled={pending}>
          {t.logout}
        </button>
      </StartDrawer>
    </ViewportLayer>
  )
}
