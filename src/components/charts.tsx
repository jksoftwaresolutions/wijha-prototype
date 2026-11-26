import { useMemo } from 'react'
import { DIMENSION_ORDER } from '@/domain/scoring'
import type { DimensionKey, DimensionScore } from '@/domain/types'
import { DIMENSIONS } from '@/data/catalog'
import { useI18n } from '@/i18n'
import { cn } from './ui'

const INK = '#0e1f3c'
const TEAL = '#0b7a75'
const GRID = '#dfe3e9'
const MUTED = '#4d5870'

/**
 * The six-dimension profile as a hexagon. Hand-drawn SVG so the labels can
 * follow the page direction and the same drawing prints cleanly.
 *
 * `compare` draws a second, grey outline (an earlier attempt) behind the
 * current one.
 */
export function ProfileHexagon({
  scores,
  compare,
  size = 320,
  showValues = true,
  className,
  title,
}: {
  scores: readonly Pick<DimensionScore, 'dimension' | 'score'>[]
  compare?: readonly Pick<DimensionScore, 'dimension' | 'score'>[]
  size?: number
  showValues?: boolean
  className?: string
  title: string
}) {
  const { lang } = useI18n()
  const pad = showValues ? 62 : 8
  const box = size + pad * 2
  const c = box / 2
  const r = size / 2

  const geometry = useMemo(() => {
    const point = (index: number, ratio: number): [number, number] => {
      const angle = -Math.PI / 2 + (index * 2 * Math.PI) / DIMENSION_ORDER.length
      return [c + r * ratio * Math.cos(angle), c + r * ratio * Math.sin(angle)]
    }
    const ring = (ratio: number) => DIMENSION_ORDER.map((_, i) => point(i, ratio).join(',')).join(' ')
    const shape = (list: readonly Pick<DimensionScore, 'dimension' | 'score'>[]) =>
      DIMENSION_ORDER.map((key, i) => {
        const score = list.find((s) => s.dimension === key)?.score ?? 0
        return point(i, Math.max(0.04, score / 100)).join(',')
      }).join(' ')
    return { point, ring, shape }
  }, [c, r])

  const byKey = new Map(scores.map((s) => [s.dimension, s.score]))

  return (
    <svg
      viewBox={`0 0 ${box} ${box}`}
      role="img"
      aria-label={title}
      className={cn('h-auto w-full', className)}
      style={{ maxWidth: box }}
    >
      {[0.25, 0.5, 0.75, 1].map((ratio) => (
        <polygon key={ratio} points={geometry.ring(ratio)} fill="none" stroke={GRID} strokeWidth="1" />
      ))}
      {DIMENSION_ORDER.map((key, i) => {
        const [x, y] = geometry.point(i, 1)
        return <line key={key} x1={c} y1={c} x2={x} y2={y} stroke={GRID} strokeWidth="1" />
      })}
      {compare ? (
        <polygon points={geometry.shape(compare)} fill="none" stroke="#8a93a5" strokeWidth="1.5" strokeDasharray="4 3" />
      ) : null}
      <polygon points={geometry.shape(scores)} fill={TEAL} fillOpacity="0.14" stroke={TEAL} strokeWidth="2" strokeLinejoin="round" />
      {DIMENSION_ORDER.map((key, i) => {
        const score = byKey.get(key)
        if (score === null || score === undefined) return null
        const [x, y] = geometry.point(i, Math.max(0.04, score / 100))
        return <circle key={key} cx={x} cy={y} r="3.5" fill="#fff" stroke={TEAL} strokeWidth="2" />
      })}
      {showValues
        ? DIMENSION_ORDER.map((key, i) => {
            const [x, y] = geometry.point(i, 1)
            const dx = x - c
            const dy = y - c
            const anchor = Math.abs(dx) < 4 ? 'middle' : dx > 0 ? 'start' : 'end'
            const lx = x + (Math.abs(dx) < 4 ? 0 : dx > 0 ? 10 : -10)
            const ly = y + (dy < -4 ? -24 : dy > 4 ? 20 : -6)
            const score = byKey.get(key)
            return (
              <g key={key} textAnchor={anchor} direction={lang === 'ar' ? 'rtl' : 'ltr'}>
                <text x={lx} y={ly} fontSize="13" fill={MUTED}>
                  {DIMENSIONS[key].short[lang]}
                </text>
                <text x={lx} y={ly + 18} fontSize="15" fontWeight="600" fill={INK} direction="ltr">
                  {score === null || score === undefined ? '—' : score}
                </text>
              </g>
            )
          })
        : null}
    </svg>
  )
}

/** Ranked horizontal bars: one row per dimension, highest first. */
export function DimensionBars({
  scores,
  highlight = 3,
  className,
}: {
  scores: readonly DimensionScore[]
  highlight?: number
  className?: string
}) {
  const { lang, t } = useI18n()
  const ranked = [...scores].sort((a, b) => a.rank - b.rank)
  return (
    <ul className={cn('flex flex-col gap-3', className)}>
      {ranked.map((s) => {
        const top = s.rank <= highlight && s.score !== null
        return (
          <li key={s.dimension}>
            <div className="flex items-baseline justify-between gap-3">
              <span className={cn('text-[14px]', top ? 'font-medium text-ink' : 'text-muted')}>
                {DIMENSIONS[s.dimension].name[lang]}
              </span>
              <span className={cn('num text-[14px]', top ? 'font-semibold' : 'text-muted')}>
                {s.score === null ? (
                  <>
                    <span aria-hidden="true">—</span>
                    <span className="sr-only">{t.report.notMeasured}</span>
                  </>
                ) : (
                  s.score
                )}
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-active" aria-hidden="true">
              <div
                className={cn('h-full rounded-full', top ? 'bg-teal' : 'bg-control')}
                style={{ width: `${s.score ?? 0}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export const dimensionName = (key: DimensionKey, lang: 'ar' | 'en') => DIMENSIONS[key].name[lang]

export const CHART = { INK, TEAL, GRID, MUTED }
