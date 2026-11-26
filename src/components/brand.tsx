import { cn } from './ui'
import { useI18n } from '@/i18n'

/**
 * The mark: the six-sided profile every report draws, with a bearing needle.
 * The same hexagon is the product's signature chart.
 */
export function BrandMark({ size = 28, onDark = false }: { size?: number; onDark?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="flex-none">
      <rect width="32" height="32" rx="7" fill={onDark ? '#ffffff' : '#0e1f3c'} />
      <path
        d="M16 5.5 25.1 10.75v10.5L16 26.5 6.9 21.25v-10.5Z"
        fill="none"
        stroke={onDark ? '#0e1f3c' : '#ffffff'}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M16 16 22 10.5 18.4 18.6Z" fill={onDark ? '#0b7a75' : '#2bb5a6'} />
      <circle cx="16" cy="16" r="1.7" fill={onDark ? '#0e1f3c' : '#ffffff'} />
    </svg>
  )
}

export function Brand({ onDark = false, className }: { onDark?: boolean; className?: string }) {
  const { t } = useI18n()
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <BrandMark onDark={onDark} />
      <span className={cn('text-[19px] leading-none font-bold tracking-tight', onDark ? 'text-white' : 'text-ink')}>
        {t.common.brand}
      </span>
    </span>
  )
}
