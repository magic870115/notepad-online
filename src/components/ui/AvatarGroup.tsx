import type { Collaborator } from '../../types'

interface AvatarGroupProps {
  collaborators: Collaborator[]
  max?: number
  size?: 'sm' | 'md'
}

export default function AvatarGroup({
  collaborators,
  max = 4,
  size = 'sm',
}: AvatarGroupProps) {
  const visible = collaborators.slice(0, max)
  const overflow = collaborators.length - max

  const sizeClasses = size === 'sm'
    ? 'h-6 w-6 text-[10px]'
    : 'h-7 w-7 text-xs'

  return (
    <div className="flex items-center -space-x-1.5" aria-label="Active collaborators">
      {visible.map((c) => (
        <div
          key={c.id}
          className={`
            ${sizeClasses}
            rounded-full flex items-center justify-center
            font-semibold text-white ring-2 ring-nd-bg
            transition-all duration-300 ease-out
            hover:translate-y-[-1px] hover:ring-nd-border
            cursor-default
          `}
          style={{ backgroundColor: c.color }}
          title={c.name}
        >
          {c.avatar}
        </div>
      ))}
      {overflow > 0 && (
        <div
          className={`
            ${sizeClasses}
            rounded-full flex items-center justify-center
            font-medium text-nd-text-secondary
            bg-nd-hover ring-2 ring-nd-bg
            cursor-default
          `}
        >
          +{overflow}
        </div>
      )}
    </div>
  )
}
