import { useEffect, useRef } from 'react'
import { DEMO_USER } from '@/app/session'
import { Avatar, EmptyState, PageHeader, Panel, Pill } from '@/components/ui'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { userById } from '@/store/selectors'
import { PRIORITY_TONE } from './Plan'

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 } as const

export function Recommendations() {
  const { t, tx, fmt } = useI18n()
  const db = useDb((s) => s.db)
  const markSeen = useDb((s) => s.markRecommendationsSeen)
  const userId = DEMO_USER.beneficiary

  const list = db.recommendations
    .filter((r) => r.beneficiaryId === userId)
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || b.updatedAt.localeCompare(a.updatedAt))

  // Remember which ones were new when the page opened, then mark them read.
  const freshIds = useRef<Set<string> | null>(null)
  if (freshIds.current === null) freshIds.current = new Set(list.filter((r) => !r.seenAt).map((r) => r.id))
  useEffect(() => {
    markSeen(userId)
  }, [markSeen, userId, list.length])

  return (
    <>
      <PageHeader title={t.recs.title} lead={t.recs.lead} />
      {list.length === 0 ? (
        <EmptyState title={t.dash.noRecsTitle} body={t.dash.noRecsBody} />
      ) : (
        <ul className="flex max-w-3xl flex-col gap-4">
          {list.map((rec) => {
            const counselor = userById(db, rec.counselorId)
            const edited = rec.updatedAt !== rec.createdAt
            return (
              <li key={rec.id}>
                <Panel as="article" className="p-5" data-testid="recommendation">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone={PRIORITY_TONE[rec.priority]}>{t.plan.priorityLabel(t.enums.priority[rec.priority])}</Pill>
                    <Pill>{t.enums.recCategory[rec.category]}</Pill>
                    {freshIds.current?.has(rec.id) || !rec.seenAt ? <Pill tone="accent">{t.common.new}</Pill> : null}
                  </div>
                  <p className="mt-3 text-[16px] leading-relaxed whitespace-pre-line">{tx(rec.text)}</p>
                  {counselor ? (
                    <footer className="mt-4 flex items-center gap-2.5 border-t border-rule pt-3 text-[13px] text-muted">
                      <Avatar user={counselor} size={24} />
                      <span>
                        {tx(counselor.name)} · {fmt.date(rec.updatedAt)}
                        {edited ? ` · ${t.recs.edited}` : ''}
                      </span>
                    </footer>
                  ) : null}
                </Panel>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
