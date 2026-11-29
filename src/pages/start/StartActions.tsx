import { useRef, useState, type ReactNode } from 'react'
import { useTranslations } from '../../i18n'
import { hasToken } from '../../api/session'
import { saveSettings } from '../../api/actions/settings'
import { useSettingsStore } from '../../stores/settingsStore'
import credits from './credit.md?raw'
import terms from './terms.md?raw'
import { parseCredits, parseTerms, type DocLine } from './docs'

interface StartActionsProps {
  buttonText: string
  onClick: () => void
}

// package.json の version（vite の define 経由でビルド時に埋め込まれる）
const APP_VERSION = `ver ${__APP_VERSION__}`

const CREDITS = parseCredits(credits)
const TERMS = parseTerms(terms)

const LANGS = [
  { code: 'ja', label: '日本語' },
  { code: 'en', label: 'English' },
] as const

export default function StartActions({ buttonText, onClick }: StartActionsProps) {
  const [languageOpen, setLanguageOpen] = useState(false)
  const [creditOpen, setCreditOpen] = useState(false)
  const [termsOpen, setTermsOpen] = useState(false)
  const selectedLang = useSettingsStore((s) => s.lang)
  const setSettings = useSettingsStore((s) => s.set)
  const langBtnRef = useRef<HTMLButtonElement>(null)
  const [langPos, setLangPos] = useState({ left: 0, bottom: 0 })

  const toggleLanguage = () => {
    if (!languageOpen && langBtnRef.current) {
      const r = langBtnRef.current.getBoundingClientRect()
      setLangPos({ left: r.left + r.width / 2, bottom: window.innerHeight - r.top + 8 })
    }
    setLanguageOpen((v) => !v)
  }

  const t = useTranslations('start', {
    language: 'language',
    credit: 'credit',
    terms: 'terms',
  })
  const c = useTranslations('common', {
    close: 'close',
  })

  return (
    <>
      <div className="start-actions-container">
        <div className="start-actions-container-left">
          {onClick && (
            <button type="button" className="start-actions-button" onClick={onClick}>
              {buttonText}
            </button>
          )}
        </div>

        <div className="start-actions-container-right">
          <button
            ref={langBtnRef}
            type="button"
            className="start-actions-link"
            onClick={toggleLanguage}
          >
            {t.language}
          </button>
          <button
            type="button"
            className="start-actions-link"
            onClick={() => setCreditOpen(true)}
          >
            {t.credit}
          </button>
          <button
            type="button"
            className="start-actions-link"
            onClick={() => setTermsOpen(true)}
          >
            {t.terms}
          </button>
          <span className="start-actions-version">{APP_VERSION}</span>
        </div>
      </div>

      {/* 言語選択ポップオーバー */}
      {languageOpen && (
        <div className="start-actions-lang-overlay" onClick={() => setLanguageOpen(false)}>
          <div
            className="start-actions-lang-popover fade-in"
            style={{ left: langPos.left, bottom: langPos.bottom }}
            onClick={(e) => e.stopPropagation()}
          >
            <p className="start-actions-lang-head">{t.language}</p>
            {LANGS.map((l) => (
              <button
                key={l.code}
                type="button"
                className={`start-actions-lang-option${selectedLang === l.code ? ' is-active' : ''}`}
                onClick={() => {
                  setSettings({ lang: l.code })
                  // ログイン前は保存せず、ログインか登録のときにまとめて保存する（api/actions/auth.ts）
                  if (hasToken()) void saveSettings().catch(() => undefined)
                  setLanguageOpen(false)
                }}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* クレジット */}
      {creditOpen && (
        <StartDialog title={t.credit} closeLabel={c.close} onClose={() => setCreditOpen(false)}>
          <div className="start-credit">
            {CREDITS.map((g) => (
              <section key={g.heading}>
                <h3>{g.heading}</h3>
                <ul>
                  {g.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </StartDialog>
      )}

      {/* 利用規約 */}
      {termsOpen && (
        <StartDialog
          title={t.terms}
          meta={TERMS.date}
          wide
          closeLabel={c.close}
          onClose={() => setTermsOpen(false)}
        >
          <div className="start-terms">
            {TERMS.preamble.map((l, i) => (
              <TermsLine key={i} line={l} />
            ))}
            {TERMS.articles.map((a) => (
              <section key={a.no} className="start-terms-article">
                <div className="start-terms-article-head">
                  <span className="start-terms-article-no">{a.no}</span>
                  <h3>{a.title}</h3>
                </div>
                {a.lines.map((l, i) => (
                  <TermsLine key={i} line={l} />
                ))}
              </section>
            ))}
          </div>
        </StartDialog>
      )}
    </>
  )
}

interface StartDialogProps {
  title: string
  meta?: string
  wide?: boolean
  closeLabel: string
  onClose: () => void
  children: ReactNode
}

// クレジット・利用規約
function StartDialog({ title, meta, wide, closeLabel, onClose, children }: StartDialogProps) {
  return (
    <div className="start-dialog fade-in">
      <div className="start-dialog-backdrop" onClick={onClose} />
      <div className="start-dialog-safe">
        <section className={`start-dialog-box${wide ? ' is-wide' : ''}`}>
          <header className="start-dialog-head">
            <h2>{title}</h2>
            {meta && <span className="start-dialog-meta">{meta}</span>}
          </header>
          <div className="start-dialog-main">{children}</div>
          <footer className="start-dialog-foot">
            <button type="button" className="start-dialog-close" onClick={onClose}>
              {closeLabel}
            </button>
          </footer>
        </section>
      </div>
    </div>
  )
}

function TermsLine({ line }: { line: DocLine }) {
  if (!line.n) return <p className="start-terms-line">{line.text}</p>
  return (
    <p className="start-terms-line is-item">
      <span className="start-terms-num">{line.n === '・' ? '・' : `${line.n}.`}</span>
      <span>{line.text}</span>
    </p>
  )
}
