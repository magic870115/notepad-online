import { useState, useCallback, type FormEvent } from 'react'
import { Mail, Lock, User, ArrowRight, Check } from 'lucide-react'
import { useT } from '../../i18n/LocaleContext'

type Tab = 'signin' | 'signup'
type Status = 'idle' | 'loading' | 'success' | 'error'

interface LoginPageProps {
  onLoginSuccess: () => void
}

export default function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const { t } = useT()
  const [tab, setTab] = useState<Tab>('signin')
  const [status, setStatus] = useState<Status>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  // Form fields
  const [name, setName] = useState('')
  const [email, setEmail] = useState('admin@nodepad.com')
  const [password, setPassword] = useState('123456')

  const handleSubmit = useCallback(
    (e: FormEvent) => {
      e.preventDefault()

      // Basic validation
      if (!email.includes('@')) {
        setErrorMessage(t('auth.errorEmail'))
        setStatus('error')
        return
      }
      if (password.length < 6) {
        setErrorMessage(t('auth.errorPassword'))
        setStatus('error')
        return
      }
      if (tab === 'signup' && !name.trim()) {
        setErrorMessage(t('auth.errorName'))
        setStatus('error')
        return
      }

      setStatus('loading')
      setErrorMessage('')

      // Mock auth: succeed after brief delay
      setTimeout(() => {
        setStatus('success')
        setTimeout(() => {
          onLoginSuccess()
        }, 600)
      }, 800)
    },
    [email, password, name, tab, t, onLoginSuccess],
  )

  return (
    <div className="h-screen flex items-center justify-center bg-nd-bg p-4">
      {/* Subtle background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-nd-bg via-nd-surface to-nd-bg opacity-60 pointer-events-none" />

      {/* Card */}
      <div
        className={`
          relative z-10 w-full max-w-[400px]
          bg-nd-surface
          border border-nd-border
          rounded-2xl
          shadow-nd-lg
          overflow-hidden
          transition-all duration-500 ease-out
          ${status === 'success'
            ? 'scale-[1.02] shadow-nd-xl'
            : status === 'error'
              ? 'animate-[shake_400ms_ease-out]'
              : ''}
        `}
      >
        {/* Header with tab switcher */}
        <div className="px-8 pt-8 pb-0">
          <div className="flex bg-nd-hover rounded-lg p-0.5 relative mb-8">
            <div
              className={`
                absolute top-0.5 bottom-0.5 w-[calc(50%-2px)]
                bg-nd-surface rounded-md shadow-nd-sm
                transition-transform duration-300 ease-out
                ${tab === 'signup' ? 'translate-x-full' : 'translate-x-0'}
              `}
            />
            {(['signin', 'signup'] as Tab[]).map((tVal) => (
              <button
                key={tVal}
                type="button"
                onClick={() => {
                  setTab(tVal)
                  setStatus('idle')
                  setErrorMessage('')
                }}
                className={`
                  relative z-10 flex-1 py-2.5 text-[15px] font-medium
                  rounded-md transition-colors duration-200
                  ${tab === tVal
                    ? 'text-nd-text-primary'
                    : 'text-nd-text-secondary hover:text-nd-text-primary'}
                `}
              >
                {tVal === 'signin' ? t('auth.signIn') : t('auth.signUp')}
              </button>
            ))}
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-8 pb-8">
          <div className="flex flex-col gap-4">
            {/* Name field (signup only) */}
            {tab === 'signup' && (
              <div
                className="animate-[expandIn_200ms_ease-out]"
              >
                <label className="block text-caption font-medium text-nd-text-secondary mb-1.5">
                  {t('auth.name')}
                </label>
                <div className="relative">
                  <User
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-nd-text-tertiary"
                  />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Sarah Chen"
                    className="
                      w-full pl-10 pr-3 py-2.5
                      text-[15px] text-nd-text-primary
                      bg-nd-bg border border-nd-border rounded-lg
                      outline-none
                      transition-all duration-200 ease-out
                      focus:border-nd-accent focus:ring-1 focus:ring-nd-accent
                      placeholder:text-nd-text-tertiary
                    "
                    autoFocus={tab === 'signup'}
                  />
                </div>
              </div>
            )}

            {/* Email */}
            <div>
              <label className="block text-caption font-medium text-nd-text-secondary mb-1.5">
                {t('auth.email')}
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-nd-text-tertiary"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="sarah@acme.inc"
                  className="
                    w-full pl-10 pr-3 py-2.5
                    text-[15px] text-nd-text-primary
                    bg-nd-bg border border-nd-border rounded-lg
                    outline-none
                    transition-all duration-200 ease-out
                    focus:border-nd-accent focus:ring-1 focus:ring-nd-accent
                    placeholder:text-nd-text-tertiary
                  "
                  autoFocus={tab === 'signin'}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-caption font-medium text-nd-text-secondary mb-1.5">
                {t('auth.password')}
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-nd-text-tertiary"
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="
                    w-full pl-10 pr-3 py-2.5
                    text-[15px] text-nd-text-primary
                    bg-nd-bg border border-nd-border rounded-lg
                    outline-none
                    transition-all duration-200 ease-out
                    focus:border-nd-accent focus:ring-1 focus:ring-nd-accent
                    placeholder:text-nd-text-tertiary
                  "
                />
              </div>
              
              {/* Premium credentials helper badge */}
              {tab === 'signin' && (
                <div className="mt-2.5 flex items-center gap-1.5 px-3 py-1.5 bg-nd-accent-muted/5 border border-nd-border rounded-lg">
                  <span className="text-[11px] font-bold text-nd-accent uppercase tracking-wider">Default Account</span>
                  <span className="text-[11px] text-nd-text-secondary font-mono">admin@nodepad.com / 123456</span>
                </div>
              )}
            </div>

            {/* Error message */}
            {status === 'error' && errorMessage && (
              <div
                className="
                  text-[14px] text-red-500 bg-red-50
                  px-3 py-2 rounded-lg
                  animate-[expandIn_200ms_ease-out]
                "
              >
                {errorMessage}
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={status === 'loading' || status === 'success'}
              className={`
                mt-2 w-full flex items-center justify-center gap-2
                py-2.5 px-4 rounded-lg
                text-[15px] font-medium text-white
                transition-all duration-300 ease-out
                ${status === 'success'
                  ? 'bg-emerald-500 scale-[1.02]'
                  : 'bg-nd-accent hover:bg-nd-accent-hover'}
                hover:translate-y-[-1px]
                active:scale-[0.98]
                disabled:opacity-80 disabled:cursor-wait
              `}
            >
              {status === 'loading' ? (
                <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              ) : status === 'success' ? (
                <Check size={18} />
              ) : (
                <ArrowRight size={17} />
              )}
              <span>
                {status === 'loading'
                  ? '...'
                  : status === 'success'
                    ? t('auth.welcome')
                    : tab === 'signin'
                      ? t('auth.signInButton')
                      : t('auth.signUpButton')}
              </span>
            </button>
          </div>

          {/* Footer hint */}
          <p className="mt-6 text-center text-caption text-nd-text-tertiary">
            {tab === 'signin' ? (
              <>
                {t('auth.noAccount')}{' '}
                <button
                  type="button"
                  onClick={() => setTab('signup')}
                  className="text-nd-accent hover:underline"
                >
                  {t('auth.signUp')}
                </button>
              </>
            ) : (
              <>
                {t('auth.hasAccount')}{' '}
                <button
                  type="button"
                  onClick={() => setTab('signin')}
                  className="text-nd-accent hover:underline"
                >
                  {t('auth.signIn')}
                </button>
              </>
            )}
          </p>
        </form>
      </div>

      {/* Branding */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-caption text-nd-text-tertiary select-none">
        Nodepad Beta
      </div>
    </div>
  )
}
