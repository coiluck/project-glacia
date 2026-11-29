import type { ReactNode } from 'react'
import { useTranslations } from '../../../i18n'

interface StartDrawerProps {
  title: string
  onClose: () => void
  children: ReactNode
}

// ログイン／新規登録とアカウント管理
export default function StartDrawer({ title, onClose, children }: StartDrawerProps) {
  const c = useTranslations('common', { close: 'close' })

  return (
    <div className="start-drawer">
      <div className="start-drawer-shade fade-in" onClick={onClose} />
      <div className="start-drawer-panel">
        <div className="start-drawer-inner">
          <button type="button" className="start-drawer-close" aria-label={c.close} onClick={onClose} />
          <h2 className="start-drawer-title">{title}</h2>
          {children}
        </div>
      </div>
    </div>
  )
}
