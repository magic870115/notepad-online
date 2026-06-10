import { useState, useEffect, useRef } from 'react'
import { X, Link, Copy, Check, Globe, MessageSquare, Pencil, Mail, ExternalLink } from 'lucide-react'
import { useT } from '../../i18n/LocaleContext'
import { showToast } from './Toast'

type Permission = 'view' | 'comment' | 'edit'
type LinkStatus = 'idle' | 'loading' | 'ready'

interface ShareDialogProps {
  open: boolean
  onClose: () => void
  onPreviewShare?: (permission: Permission) => void
  documentId?: string
}

const permissionOptions: { value: Permission; labelKey: string; icon: typeof Globe }[] = [
  { value: 'view', labelKey: 'share.canView', icon: Globe },
  { value: 'comment', labelKey: 'share.canComment', icon: MessageSquare },
  { value: 'edit', labelKey: 'share.canEdit', icon: Pencil },
]

export default function ShareDialog({ open, onClose, onPreviewShare, documentId }: ShareDialogProps) {
  const { t } = useT()
  const [linkStatus, setLinkStatus] = useState<LinkStatus>('idle')
  const [permission, setPermission] = useState<Permission>('edit')
  const [copied, setCopied] = useState(false)
  const [email, setEmail] = useState('')
  const [invited, setInvited] = useState<string[]>([])
  const emailInputRef = useRef<HTMLInputElement>(null)
  
  const [isShared, setIsShared] = useState(false)
  const [shareToken, setShareToken] = useState('')

  // Fetch share status on open
  useEffect(() => {
    if (open && documentId) {
      setLinkStatus('idle')
      setCopied(false)
      setEmail('')
      setInvited([])
      
      fetch(`/api/files/${documentId}/share`)
        .then(res => res.json())
        .then(data => {
          if (data && !data.error) {
            setIsShared(data.isShared)
            setShareToken(data.shareToken || '')
            setPermission(data.shareRole === 'EDITOR' ? 'edit' : data.shareRole === 'COMMENTER' ? 'comment' : 'view')
            if (data.isShared && data.shareToken) {
              setLinkStatus('ready')
            }
          }
        })
        .catch(err => console.error("Failed to load share settings", err))
    }
  }, [open, documentId])

  // Close on Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (open) document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  const handleGenerateLink = async () => {
    if (!documentId) return
    setLinkStatus('loading')
    try {
      const res = await fetch(`/api/files/${documentId}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isShared: true,
          shareRole: permission === 'edit' ? 'EDITOR' : permission === 'comment' ? 'COMMENTER' : 'VIEWER'
        })
      })
      const data = await res.json()
      if (res.ok && !data.error) {
        setIsShared(true)
        setShareToken(data.shareToken)
        setLinkStatus('ready')
        showToast("Share link generated!", "success")
      } else {
        setLinkStatus('idle')
        showToast("Failed to generate link", "error")
      }
    } catch (err) {
      console.error(err)
      setLinkStatus('idle')
      showToast("Failed to generate link", "error")
    }
  }

  const handlePermissionChange = async (newPermission: Permission) => {
    setPermission(newPermission)
    if (!documentId || linkStatus !== 'ready') return
    try {
      await fetch(`/api/files/${documentId}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isShared: true,
          shareRole: newPermission === 'edit' ? 'EDITOR' : newPermission === 'comment' ? 'COMMENTER' : 'VIEWER'
        })
      })
    } catch (err) {
      console.error("Failed to update permission", err)
    }
  }

  const handleCopyLink = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
    const shareUrl = `${origin}/share/${shareToken}`
    navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    showToast(t('toast.copied'), 'success')
    setTimeout(() => setCopied(false), 2000)
  }

  const handleInvite = () => {
    if (!email.trim() || !email.includes('@')) return
    setInvited((prev) => [...prev, email.trim()])
    setEmail('')
    emailInputRef.current?.focus()
  }

  const handleInviteKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleInvite()
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/8 transition-opacity duration-300 ease-out"
        onClick={onClose}
      />

      {/* Dialog */}
      <div
        className="
          relative z-10 w-full max-w-[440px]
          bg-nd-surface
          border border-nd-border
          rounded-xl shadow-nd-xl
          animate-[scaleIn_200ms_ease-out]
        "
        role="dialog"
        aria-modal="true"
        aria-label={t('share.title')}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2 className="text-[17px] font-semibold text-nd-text-primary">
            {t('share.title')}
          </h2>
          <button
            onClick={onClose}
            className="
              p-1.5 rounded-md
              text-nd-text-secondary hover:text-nd-text-primary
              hover:bg-nd-hover
              transition-all duration-200 ease-out
              active:scale-95
            "
            aria-label={t('share.close')}
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-6 pb-6 flex flex-col gap-5">
          {/* Generate link section */}
          <div className="bg-nd-bg rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <Link size={15} className="text-nd-text-tertiary" />
              <span className="text-[14px] font-medium text-nd-text-primary">
                {t('share.title')}
              </span>
            </div>

            {linkStatus === 'ready' ? (
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={typeof window !== 'undefined' ? `${window.location.origin}/share/${shareToken}` : ''}
                  className="
                    flex-1 px-3 py-2 text-[13px]
                    text-nd-text-primary bg-nd-surface
                    border border-nd-border rounded-lg
                    outline-none
                  "
                />
                <button
                  onClick={handleCopyLink}
                  className={`
                    shrink-0 flex items-center gap-1.5 px-3 py-2
                    text-[13px] font-medium
                    rounded-lg
                    transition-all duration-200 ease-out
                    hover:translate-y-[-1px]
                    active:scale-95
                    ${copied
                      ? 'bg-emerald-500 text-white'
                      : 'bg-nd-accent text-white hover:bg-nd-accent-hover'}
                  `}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  <span className="hidden sm:inline">{copied ? t('share.copied') : t('share.copyLink')}</span>
                </button>
              </div>
            ) : (
              <button
                onClick={handleGenerateLink}
                disabled={linkStatus === 'loading'}
                className="
                  w-full py-2 px-4
                  text-[14px] font-medium text-white
                  bg-nd-accent hover:bg-nd-accent-hover
                  rounded-lg
                  transition-all duration-200 ease-out
                  hover:translate-y-[-1px]
                  active:scale-95
                  disabled:opacity-80
                "
              >
                {linkStatus === 'loading'
                  ? t('share.generating')
                  : t('share.generateLink')}
              </button>
            )}
          </div>

          {/* Preview as guest button */}
          {linkStatus === 'ready' && onPreviewShare && (
            <button
              onClick={() => onPreviewShare(permission)}
              className="
                w-full flex items-center justify-center gap-2
                py-2 px-4
                text-[14px] font-medium
                text-nd-text-secondary hover:text-nd-text-primary
                bg-nd-bg hover:bg-nd-hover
                border border-nd-border
                rounded-lg
                transition-all duration-200 ease-out
                hover:translate-y-[-1px]
                active:scale-95
              "
            >
              <ExternalLink size={14} />
              {t('share.previewGuest' as never)}
            </button>
          )}

          {/* Permission selector */}
          <div>
            <label className="text-caption font-medium text-nd-text-secondary mb-2 block">
              {t('share.permission')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {permissionOptions.map(({ value, labelKey, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => handlePermissionChange(value)}
                  className={`
                    flex-1 flex items-center justify-center gap-1.5
                    py-2.5 px-1.5 sm:px-3 text-[12px] sm:text-[13px] font-medium
                    rounded-lg border
                    transition-all duration-200 ease-out
                    ${permission === value
                      ? 'border-nd-accent bg-nd-accent-muted/10 text-nd-accent'
                      : 'border-nd-border text-nd-text-secondary hover:border-nd-border hover:text-nd-text-primary hover:bg-nd-hover'}
                  `}
                >
                  <Icon size={14} className="shrink-0" />
                  <span className="truncate">{t(labelKey as never)}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Invite people */}
          <div>
            <label className="text-caption font-medium text-nd-text-secondary mb-2 block">
              {t('share.invitePeople')}
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Mail
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-nd-text-tertiary"
                />
                <input
                  ref={emailInputRef}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={handleInviteKeyDown}
                  placeholder={t('share.emailPlaceholder')}
                  className="
                    w-full pl-9 pr-3 py-2
                    text-[14px] text-nd-text-primary
                    bg-nd-bg border border-nd-border rounded-lg
                    outline-none
                    transition-all duration-200 ease-out
                    focus:border-nd-accent focus:ring-1 focus:ring-nd-accent
                    placeholder:text-nd-text-tertiary
                  "
                />
              </div>
              <button
                onClick={handleInvite}
                disabled={!email.trim()}
                className="
                  shrink-0 px-4 py-2
                  text-[14px] font-medium text-white
                  bg-nd-accent hover:bg-nd-accent-hover
                  rounded-lg
                  transition-all duration-200 ease-out
                  hover:translate-y-[-1px]
                  active:scale-95
                  disabled:opacity-50 disabled:cursor-not-allowed
                "
              >
                {t('share.invite')}
              </button>
            </div>

            {/* Invited emails */}
            {invited.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {invited.map((em) => (
                  <span
                    key={em}
                    className="
                      inline-flex items-center gap-1
                      px-2.5 py-1 rounded-full
                      text-[12px] font-medium
                      bg-emerald-50 text-emerald-600
                      border border-emerald-200
                    "
                  >
                    <Check size={11} />
                    {em}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
