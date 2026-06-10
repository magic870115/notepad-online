import { useT } from '../../i18n/LocaleContext'

interface SyncBadgeProps {
  status?: 'synced' | 'saving' | 'saved'
}

export default function SyncBadge({ status = 'synced' }: SyncBadgeProps) {
  const { t } = useT()

  const colorMap = {
    synced: 'bg-emerald-400 animate-sync-pulse',
    saving: 'bg-amber-400 animate-spin',
    saved: 'bg-emerald-400',
  }

  const textMap = {
    synced: t('sync.synced'),
    saving: t('save.saving'),
    saved: t('save.saved'),
  }

  return (
    <div
      className="
        inline-flex items-center gap-1.5 rounded-full
        px-2.5 py-1 text-caption
        text-nd-text-tertiary select-none
        transition-all duration-300 ease-out
      "
      role="status"
      aria-label="Document sync status"
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${colorMap[status]}`}
      />
      <span className="font-medium hidden sm:inline">{textMap[status]}</span>
    </div>
  )
}
