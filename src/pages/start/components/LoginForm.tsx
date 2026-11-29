import { useState, type FormEvent } from 'react'
import { login, register } from '../../../api/actions/auth'
import {
  AUTH_ERROR,
  NAME_MAX,
  NAME_MIN,
  PASSWORD_MAX,
  PASSWORD_MIN,
} from '../../../features/auth/auth'
import { fill, useTranslations } from '../../../i18n'
import StartDrawer from './StartDrawer'

type Mode = 'login' | 'register'

interface LoginFormProps {
  onDone: (registered: boolean) => void // registered: 新規登録だった
  onClose: () => void
}

// ログイン／新規登録。ログインのユーザー名欄には引き継ぎコードも入れられる
export default function LoginForm({ onDone, onClose }: LoginFormProps) {
  const t = useTranslations('start', {
    login: 'login',
    register: 'register',
    name: 'name',
    nameOrCode: 'nameOrCode',
    password: 'password',
    lengthHint: 'lengthHint',
    errorNameLength: 'errorNameLength',
    errorPasswordLength: 'errorPasswordLength',
    errorNameTaken: 'errorNameTaken',
    errorBadCredentials: 'errorBadCredentials',
    errorTooManyAttempts: 'errorTooManyAttempts',
    errorUnknown: 'errorUnknown',
  })

  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  // サーバーが返したエラーコード。表示直前に文言へ変換する
  const [errorCode, setErrorCode] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (pending) return

    setPending(true)
    setErrorCode(null)
    try {
      await (mode === 'login' ? login(name, password) : register(name, password))
      onDone(mode === 'register')
    } catch (e) {
      setErrorCode(e instanceof Error ? e.message : '')
    } finally {
      setPending(false)
    }
  }

  // 知らないコード（通信断やサーバーエラー）はまとめて通信失敗にする
  const errorText = (code: string) => {
    switch (code) {
      case AUTH_ERROR.nameLength:
        return fill(t.errorNameLength, NAME_MIN, NAME_MAX)
      case AUTH_ERROR.passwordLength:
        return fill(t.errorPasswordLength, PASSWORD_MIN, PASSWORD_MAX)
      case AUTH_ERROR.nameTaken:
        return t.errorNameTaken
      case AUTH_ERROR.badCredentials:
        return t.errorBadCredentials
      case AUTH_ERROR.tooManyAttempts:
        return t.errorTooManyAttempts
      default:
        return t.errorUnknown
    }
  }

  const switchMode = (next: Mode) => {
    setMode(next)
    setErrorCode(null)
  }

  return (
    <StartDrawer title={mode === 'login' ? t.login : t.register} onClose={onClose}>
      <form className="start-login" onSubmit={submit}>
        <div className="start-login-modes">
          {(['login', 'register'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={m === mode ? 'is-active' : ''}
              onClick={() => switchMode(m)}
            >
              {m === 'login' ? t.login : t.register}
            </button>
          ))}
        </div>

        <label className="start-login-field">
          <span className="start-login-label">
            <span>{mode === 'login' ? t.nameOrCode : t.name}</span>
            {mode === 'register' && <span>{fill(t.lengthHint, NAME_MIN, NAME_MAX)}</span>}
          </span>
          <input
            type="text"
            value={name}
            autoComplete="username"
            maxLength={mode === 'register' ? NAME_MAX : undefined}
            minLength={mode === 'register' ? NAME_MIN : undefined}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>

        <label className="start-login-field">
          <span className="start-login-label">
            <span>{t.password}</span>
            {mode === 'register' && <span>{fill(t.lengthHint, PASSWORD_MIN, PASSWORD_MAX)}</span>}
          </span>
          <input
            type="password"
            value={password}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            maxLength={PASSWORD_MAX}
            minLength={mode === 'register' ? PASSWORD_MIN : undefined}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        {errorCode !== null && (
          <p className="start-login-error">
            <i />
            {errorText(errorCode)}
          </p>
        )}

        <button type="submit" className="start-login-submit" disabled={pending}>
          {mode === 'login' ? t.login : t.register}
        </button>
      </form>
    </StartDrawer>
  )
}
