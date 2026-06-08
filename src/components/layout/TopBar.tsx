import { useState, useEffect, useRef } from 'react'
import { Search, Menu, Share2, Maximize2, Minimize2, Languages, UserIcon } from 'lucide-react'
import { useUser, useClerk } from '@clerk/nextjs'
import type { Collaborator, FileNode } from '../../types'
import { useT } from '../../i18n/LocaleContext'
import type { Locale } from '../../i18n/LocaleContext'
import AvatarGroup from '../ui/AvatarGroup'
import SyncBadge from '../ui/SyncBadge'
import ThemeToggle from '../ui/ThemeToggle'

interface TopBarProps {
  breadcrumbs: string[]
  collaborators: Collaborator[]
  onToggleSidebar: () => void
  currentFile: FileNode | null
  locale: Locale
  dark: boolean
  theme: 'iris' | 'emerald' | 'amber' | 'crimson' | 'midnight'
  onChangeLocale: (locale: Locale) => void
  onToggleDark: () => void
  onThemeChange: (theme: 'iris' | 'emerald' | 'amber' | 'crimson' | 'midnight') => void
  onShare: () => void
  onSearch: () => void
  onZenMode: () => void
  onBreadcrumbClick: (index: number) => void
  saveStatus: 'synced' | 'saving' | 'saved'
  onRename?: (nodeId: string, newName: string) => void
  zenMode?: boolean
}

export default function TopBar({
  breadcrumbs,
  collaborators,
  onToggleSidebar,
  currentFile,
  locale,
  dark,
  theme,
  onChangeLocale,
  onToggleDark,
  onThemeChange,
  onShare,
  onSearch,
  onZenMode,
  onBreadcrumbClick,
  saveStatus,
  onRename,
  zenMode = false,
}: TopBarProps) {
  const { t } = useT()

  const [isEditingName, setIsEditingName] = useState(false)
  const [editNameValue, setEditNameValue] = useState('')
  const [showLangMenu, setShowLangMenu] = useState(false)
  const { isLoaded, isSignedIn, user } = useUser()
  const { signOut, openUserProfile } = useClerk()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [avatarError, setAvatarError] = useState(false)
  const [avatarLoaded, setAvatarLoaded] = useState(false)
  const prevUserIdRef = useRef<string | undefined>(undefined)

  // Reset states if user changes, but only when user ID actually changes from one valid ID to another
  useEffect(() => {
    if (prevUserIdRef.current && prevUserIdRef.current !== user?.id) {
      setAvatarError(false)
      setAvatarLoaded(false)
    }
    prevUserIdRef.current = user?.id
  }, [user?.id])

  // Dynamic timeout for avatar image loading to prevent network hang/blocking (e.g. Google avatar blocked)
  useEffect(() => {
    if (isSignedIn && user?.imageUrl && !avatarLoaded && !avatarError) {
      const timer = setTimeout(() => {
        if (!avatarLoaded) {
          console.log("[Avatar] Load timed out after 6s, falling back to initials")
          setAvatarError(true)
        }
      }, 6000)
      return () => clearTimeout(timer)
    }
  }, [user?.id, isSignedIn, avatarLoaded, avatarError])

  const handleDropdownLogout = async () => {
    setShowUserMenu(false)
    try {
      // 1. Try window.Clerk first (React SDK might be loading, but JS SDK could be ready)
      if (typeof window !== 'undefined' && (window as any).Clerk) {
        await (window as any).Clerk.signOut()
      }
      // 2. Try React SDK signOut
      else if (isLoaded && typeof signOut === 'function') {
        await signOut()
      }
    } catch (err) {
      console.error("Clerk signOut failed", err)
    }

    // 3. Bulletproof fallback: clear local Clerk cookies to force signed-out state
    if (typeof document !== 'undefined') {
      document.cookie = "__session=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;"
      document.cookie = "__client_uids=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;"
    }

    window.location.href = '/sign-in'
  }

  const handleDropdownProfile = () => {
    setShowUserMenu(false)
    if (isLoaded && typeof openUserProfile === 'function') {
      openUserProfile()
    } else {
      window.location.href = '/sign-in'
    }
  }

  // Sync state if active file changes
  useEffect(() => {
    setIsEditingName(false)
  }, [currentFile?.id])

  const handleRenameSubmit = () => {
    if (currentFile && onRename && editNameValue.trim() && editNameValue.trim() !== currentFile.name) {
      onRename(currentFile.id, editNameValue.trim())
    }
    setIsEditingName(false)
  }

  return (
    <header className="h-12 flex items-center gap-3 px-4 border-b border-nd-border bg-nd-bg select-none shrink-0">
      {/* Mobile menu button */}
      <button
        onClick={onToggleSidebar}
        className="
          lg:hidden p-1.5 -ml-1 rounded-md
          text-nd-text-secondary hover:text-nd-text-primary
          hover:bg-nd-hover
          transition-all duration-200 ease-out active:scale-95
        "
        aria-label="Toggle sidebar"
      >
        <Menu size={17} />
      </button>

      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 min-w-0 flex-1" aria-label="Breadcrumb">
        {breadcrumbs.map((crumb, i) => {
          const isLast = i === breadcrumbs.length - 1
          return (
            <div key={i} className="flex items-center gap-1.5 min-w-0">
              {i > 0 && (
                <span className="text-nd-text-tertiary text-[13px] select-none">/</span>
              )}
              {isLast ? (
                isEditingName ? (
                  <input
                    type="text"
                    value={editNameValue}
                    onChange={(e) => setEditNameValue(e.target.value)}
                    onBlur={handleRenameSubmit}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleRenameSubmit()
                      if (e.key === 'Escape') setIsEditingName(false)
                    }}
                    autoFocus
                    className="
                      text-[13.5px] font-semibold text-nd-text-primary
                      bg-nd-hover border border-nd-accent rounded-lg px-2 py-1
                      outline-none w-[160px] animate-[scaleIn_100ms_ease-out]
                    "
                  />
                ) : (
                  <span
                    onClick={() => {
                      if (currentFile) {
                        setIsEditingName(true)
                        setEditNameValue(currentFile.name)
                      }
                    }}
                    className="
                      text-[13px] truncate max-w-[160px] text-nd-text-primary font-medium
                      hover:bg-nd-hover hover:text-nd-accent rounded px-2 py-1 cursor-text select-text
                      transition-all duration-150 ease-out flex items-center gap-1
                    "
                    title="Click to rename"
                  >
                    <span>{crumb}</span>
                  </span>
                )
              ) : (
                <button
                  onClick={() => onBreadcrumbClick(i)}
                  className="
                    text-[13px] truncate max-w-[160px]
                    text-nd-text-secondary hover:text-nd-text-primary
                    transition-colors duration-200
                    cursor-pointer
                  "
                  title={t('breadcrumb.navigate', { name: crumb })}
                >
                  {crumb}
                </button>
              )}
            </div>
          )
        })}
        {currentFile && (
          <span className="ml-1.5 px-1.5 py-0.5 rounded text-[11px] font-medium bg-nd-hover text-nd-text-tertiary shrink-0">
            {currentFile.fileType?.toUpperCase()}
          </span>
        )}
      </nav>

      {/* Right section */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Zen mode */}
        {currentFile && currentFile.type === 'file' && (
          <button
            onClick={onZenMode}
            className={`
              p-1.5 rounded-md transition-all duration-200 ease-out
              hover:translate-y-[-0.5px] active:scale-95 cursor-pointer
              ${zenMode 
                ? 'text-nd-accent bg-nd-accent/10 border border-nd-accent/20' 
                : 'text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover'}
            `}
            aria-label={zenMode ? t('zen.exit') : t('zen.enter')}
            title={zenMode ? t('zen.exit') : t('zen.enter')}
          >
            {zenMode ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        )}

        {/* Search trigger */}
        <button
          onClick={onSearch}
          className="
            hidden sm:flex items-center gap-2
            px-3 py-1.5 rounded-md
            text-nd-text-secondary hover:text-nd-text-primary
            bg-nd-hover hover:bg-nd-active
            transition-all duration-200 ease-out
            hover:translate-y-[-0.5px] active:scale-[0.98]
          "
          aria-label="Search"
        >
          <Search size={14} />
          <span className="text-[13px] text-nd-text-tertiary">{t('topbar.search')}</span>
          <kbd className="ml-1.5 text-[10px] px-1 py-0.5 rounded bg-nd-border text-nd-text-tertiary font-medium">
            ⌘K
          </kbd>
        </button>

        <div className="w-px h-5 bg-nd-border-light hidden sm:block" />

        {/* Share button */}
        {currentFile && currentFile.type === 'file' && (
          <>
            <button
              onClick={onShare}
              className="
                flex items-center gap-1.5
                px-3 py-1.5 rounded-md
                text-nd-text-secondary hover:text-nd-text-primary
                hover:bg-nd-hover
                transition-all duration-200 ease-out
                hover:translate-y-[-0.5px] active:scale-[0.98]
              "
              aria-label={t('topbar.share')}
            >
              <Share2 size={14} />
              <span className="text-[13px] hidden md:inline">{t('topbar.share')}</span>
            </button>
            <div className="w-px h-5 bg-nd-border-light" />
          </>
        )}

        {/* Color Theme Accent Dots */}
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-nd-hover border border-nd-border-light shrink-0">
          {[
            { key: 'iris', color: 'bg-indigo-500', label: 'Iris (Purple)' },
            { key: 'emerald', color: 'bg-emerald-500', label: 'Sage (Green)' },
            { key: 'amber', color: 'bg-amber-500', label: 'Amber (Gold)' },
            { key: 'crimson', color: 'bg-rose-500', label: 'Rose (Red)' },
            { key: 'midnight', color: 'bg-zinc-700 dark:bg-zinc-300', label: 'Midnight (Pure Flat)' },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => onThemeChange(item.key as any)}
              className={`
                w-3 h-3 rounded-full ${item.color}
                transition-all duration-200 ease-out
                hover:scale-125 active:scale-90 cursor-pointer
                ${theme === item.key ? 'ring-2 ring-offset-1 ring-nd-accent scale-110 shadow-sm' : 'opacity-70 hover:opacity-100'}
              `}
              title={item.label}
              aria-label={`Switch to ${item.label}`}
            />
          ))}
        </div>

        <div className="w-px h-5 bg-nd-border-light" />

        {/* Collaborators with presence */}
        <AvatarGroup collaborators={collaborators} />

        <div className="w-px h-5 bg-nd-border-light" />

        {/* Save status */}
        <SyncBadge status={saveStatus} />

        {/* ThemeToggle */}
        <ThemeToggle dark={dark} onToggle={onToggleDark} />

        <div className="w-px h-5 bg-nd-border-light" />

        {/* Language Selection Dropdown Menu */}
        <div className="relative">
          <button
            onClick={() => setShowLangMenu(!showLangMenu)}
            className={`
              p-1.5 rounded-md flex items-center gap-1
              text-nd-text-secondary hover:text-nd-text-primary
              hover:bg-nd-hover
              transition-all duration-200 ease-out
              hover:translate-y-[-1px]
              active:scale-95 cursor-pointer
              ${showLangMenu ? 'bg-nd-hover text-nd-text-primary' : ''}
            `}
            title="Select Language / 选择语言"
            aria-label="Select Language"
          >
            <Languages size={15} />
            <span className="text-[12px] font-medium hidden sm:inline-block">
              {locale === 'zh' ? '简体中文' : 'English'}
            </span>
          </button>

          {showLangMenu && (
            <div className="absolute right-0 top-full mt-1 z-50">
              {/* Click-away backdrop */}
              <div className="fixed inset-0" onClick={() => setShowLangMenu(false)} />
              <div className="
                relative bg-nd-surface border border-nd-border
                rounded-lg shadow-nd-lg py-1 min-w-[130px]
                animate-[scaleIn_120ms_ease-out]
              ">
                {[
                  { code: 'zh', name: '简体中文', active: locale === 'zh' },
                  { code: 'en', name: 'English', active: locale === 'en' },
                  { code: 'ja', name: '日本語', disabled: true },
                  { code: 'es', name: 'Español', disabled: true },
                ].map((item) => (
                  <button
                    key={item.code}
                    disabled={item.disabled}
                    onClick={() => {
                      if (!item.disabled) {
                        onChangeLocale(item.code as any)
                        setShowLangMenu(false)
                      }
                    }}
                    className={`
                      w-full flex items-center justify-between px-3 py-2 text-[13px] text-left transition-all duration-150
                      ${item.disabled 
                        ? 'text-nd-text-tertiary/40 cursor-not-allowed' 
                        : item.active
                          ? 'text-nd-accent bg-nd-accent/5 font-semibold'
                          : 'text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover cursor-pointer'}
                    `}
                  >
                    <span>{item.name}</span>
                    {item.disabled && (
                      <span className="text-[9px] px-1 py-0.2 rounded bg-nd-hover text-nd-text-tertiary">Soon</span>
                    )}
                    {item.active && !item.disabled && (
                      <div className="h-1 w-1 rounded-full bg-nd-accent" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="w-px h-5 bg-nd-border-light" />

        {/* Clerk User Button with Custom Dropdown & Image Error Fallback */}
        <div className="flex items-center shrink-0">
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="
                h-7 w-7 rounded-full flex items-center justify-center bg-nd-hover text-nd-text-secondary
                overflow-hidden transition-all duration-200 hover:scale-105 active:scale-95 border border-nd-border-light cursor-pointer relative
              "
              title={
                !isLoaded 
                  ? 'Loading Account...' 
                  : isSignedIn 
                    ? (user?.fullName || user?.primaryEmailAddress?.emailAddress || 'User Profile') 
                    : 'Click to Sign In'
              }
            >
              {!isLoaded ? (
                <>
                  <UserIcon size={15} />
                  <div className="absolute inset-0 bg-black/5 flex items-center justify-center">
                    <div className="w-3.5 h-3.5 rounded-full border border-nd-text-tertiary border-t-transparent animate-spin" />
                  </div>
                </>
              ) : isSignedIn && user?.imageUrl && !avatarError ? (
                <img
                  src={user.imageUrl}
                  alt="Avatar"
                  onLoad={() => setAvatarLoaded(true)}
                  onError={() => setAvatarError(true)}
                  className="h-full w-full object-cover"
                />
              ) : isSignedIn ? (
                <span className="text-[12px] font-semibold text-nd-text-primary">
                  {user?.firstName ? user.firstName[0].toUpperCase() : <UserIcon size={15} />}
                </span>
              ) : (
                <UserIcon size={15} />
              )}
            </button>

            {showUserMenu && (
              <div className="absolute right-0 top-full mt-2.5 z-50">
                {/* Click-away backdrop */}
                <div className="fixed inset-0" onClick={() => setShowUserMenu(false)} />
                <div className="
                  relative bg-nd-surface border border-nd-border
                  rounded-lg shadow-nd-lg py-1.5 min-w-[200px]
                  animate-[scaleIn_120ms_ease-out]
                ">
                  {/* User info header */}
                  <div className="px-3 py-2 border-b border-nd-border mb-1">
                    {!isLoaded ? (
                      <>
                        <p className="text-[13px] font-semibold text-nd-text-primary truncate">
                          {locale === 'zh' ? '账号加载中...' : 'Loading account...'}
                        </p>
                        <p className="text-[11px] text-nd-text-tertiary truncate mt-0.5">
                          {locale === 'zh' ? '连接服务中...' : 'Connecting...'}
                        </p>
                      </>
                    ) : isSignedIn ? (
                      <>
                        <p className="text-[13px] font-semibold text-nd-text-primary truncate">
                          {user?.fullName || user?.firstName || 'User'}
                        </p>
                        <p className="text-[11px] text-nd-text-tertiary truncate mt-0.5">
                          {user?.primaryEmailAddress?.emailAddress}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-[13px] font-semibold text-nd-text-primary truncate">
                          {locale === 'zh' ? '未登录' : 'Not Logged In'}
                        </p>
                        <p className="text-[11px] text-nd-text-tertiary truncate mt-0.5">
                          {locale === 'zh' ? '访客模式' : 'Guest Mode'}
                        </p>
                      </>
                    )}
                  </div>

                  {/* Actions */}
                  {!isLoaded ? (
                    <button
                      onClick={handleDropdownLogout}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-[13px] text-red-500 hover:text-red-600 hover:bg-red-500/5 transition-all duration-150 text-left cursor-pointer"
                    >
                      <span>{locale === 'zh' ? '强制退出登录' : 'Force Log Out'}</span>
                    </button>
                  ) : isSignedIn ? (
                    <>
                      <button
                        onClick={handleDropdownProfile}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-[13px] text-nd-text-secondary hover:text-nd-text-primary hover:bg-nd-hover transition-all duration-150 text-left cursor-pointer"
                      >
                        <span>{t('user.profile')}</span>
                      </button>
                      <button
                        onClick={handleDropdownLogout}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-[13px] text-red-500 hover:text-red-600 hover:bg-red-500/5 transition-all duration-150 text-left cursor-pointer"
                      >
                        <span>{t('user.logout')}</span>
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => {
                        setShowUserMenu(false)
                        window.location.href = '/sign-in'
                      }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-[13px] text-nd-accent hover:text-nd-accent-hover hover:bg-nd-accent/5 transition-all duration-150 text-left cursor-pointer"
                    >
                      <span>{locale === 'zh' ? '立即登录' : 'Sign In'}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
