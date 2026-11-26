import { Link } from 'react-router-dom'
import { DEMO_USER } from '@/app/session'
import { Avatar, EmptyState, PageHeader, Panel, PanelHeader, Pill, ProgressBar, StatStrip } from '@/components/ui'
import { DIMENSIONS } from '@/data/catalog'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { caseload, upcomingSessions, userById } from '@/store/selectors'

export function CounselorDashboard() {
  const { t, tx, fmt, lang } = useI18n()
  const db = useDb((s) => s.db)
  const counselorId = DEMO_USER.counselor
  const rows = caseload(db, counselorId)
  const reviewQueue = rows
    .flatMap((row) => row.toReview.map((attempt) => ({ row, attempt })))
    .sort((a, b) => (b.attempt.sharedWithCounselorAt ?? '').localeCompare(a.attempt.sharedWithCounselorAt ?? ''))
  const sessions = upcomingSessions(db, { counselorId })
  const weekAhead = new Date(Date.now() + 7 * 86_400_000).toISOString()
  const sessionsThisWeek = sessions.filter((s) => s.startsAt <= weekAhead)
  const withPlan = rows.filter((r) => r.goals.length > 0)
  const noResult = rows.filter((r) => !r.latest)
  const tasksDone = withPlan.reduce((n, r) => n + r.progress.done, 0)
  const tasksTotal = withPlan.reduce((n, r) => n + r.progress.total, 0)

  const lead =
    reviewQueue.length > 0
      ? t.counselor.leadReview(reviewQueue.length)
      : sessionsThisWeek.length > 0
        ? t.counselor.leadSessions(sessionsThisWeek.length)
        : t.counselor.leadClear

  return (
    <>
      <PageHeader title={t.counselor.title} lead={lead} />

      <StatStrip
        className="mb-4"
        items={[
          { label: t.counselor.kpiCaseload, value: fmt.number(rows.length), note: t.counselor.kpiCaseloadNote(noResult.length) },
          { label: t.counselor.kpiReview, value: fmt.number(reviewQueue.length), note: t.counselor.kpiReviewNote },
          { label: t.counselor.kpiSessions, value: fmt.number(sessionsThisWeek.length), note: t.counselor.kpiSessionsNote },
          {
            label: t.counselor.kpiPlans,
            value: fmt.number(withPlan.length),
            note: tasksTotal > 0 ? t.counselor.kpiPlansNote(tasksDone, tasksTotal) : undefined,
          },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-7">
          <PanelHeader title={t.counselor.reviewTitle} hint={t.counselor.reviewHint} />
          {reviewQueue.length === 0 ? (
            <div className="p-5">
              <EmptyState title={t.counselor.reviewEmpty} />
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-rule px-5 pb-2">
              {reviewQueue.slice(0, 5).map(({ row, attempt }) => {
                const top = attempt.result?.topDimensions[0]
                return (
                  <li key={attempt.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar user={row.user} size={36} />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{tx(row.user.name)}</p>
                        <p className="truncate text-[13px] text-muted">
                          {tx(attempt.titleSnapshot)}
                          {top ? ` · ${t.assess.topIs(DIMENSIONS[top].short[lang])}` : ''} ·{' '}
                          {fmt.relative(attempt.sharedWithCounselorAt ?? attempt.completedAt ?? '')}
                        </p>
                      </div>
                    </div>
                    <Link
                      to={`/app/counselor/reports/${attempt.id}`}
                      className="inline-flex min-h-9 flex-none items-center rounded-control bg-navy px-3.5 text-[13px] font-medium text-white hover:bg-navy-deep"
                    >
                      {t.counselor.reviewCta}
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        <Panel className="lg:col-span-5">
          <PanelHeader
            title={t.counselor.sessionsTitle}
            action={
              <Link to="/app/counselor/sessions" className="inline-flex min-h-9 items-center text-[14px] font-medium text-teal underline-offset-4 hover:underline">
                {t.common.viewAll}
              </Link>
            }
          />
          {sessions.length === 0 ? (
            <div className="p-5">
              <EmptyState title={t.dash.noSession} />
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-rule px-5 pb-2">
              {sessions.slice(0, Math.max(3, Math.min(5, reviewQueue.length))).map((s) => {
                const who = userById(db, s.beneficiaryId)
                return (
                  <li key={s.id} className="grid grid-cols-[76px_minmax(0,1fr)] items-center gap-3 py-3">
                    <div className="leading-tight">
                      <p className="font-medium">{fmt.dateShort(s.startsAt)}</p>
                      <p className="num text-[13px] text-muted">{fmt.time(s.startsAt)}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{tx(who?.name)}</p>
                      <p className="truncate text-[13px] text-muted">
                        {tx(s.topic)} · {t.enums.sessionMode[s.mode]}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        <Panel className="lg:col-span-12">
          <PanelHeader title={t.counselor.caseloadTitle} hint={t.counselor.caseloadHint(rows.length)} />
          <div className="mt-3 border-t border-rule">
            <div
              aria-hidden="true"
              className="hidden grid-cols-[minmax(0,2.2fr)_minmax(0,1.3fr)_minmax(0,1.4fr)_minmax(0,1.1fr)_110px] gap-4 px-5 py-2.5 text-[12px] text-muted lg:grid"
            >
              <span>{t.counselor.colBeneficiary}</span>
              <span>{t.counselor.colTop}</span>
              <span>{t.counselor.colPlan}</span>
              <span>{t.counselor.colNext}</span>
              <span>{t.counselor.colState}</span>
            </div>
            <ul className="divide-y divide-rule">
              {rows.map((row) => {
                const top = row.latest?.result?.topDimensions[0]
                const state = row.toReview.length > 0 ? 'review' : !row.latest ? 'waiting' : row.goals.length === 0 ? 'noplan' : 'ontrack'
                return (
                  <li key={row.user.id}>
                    <Link
                      to={`/app/counselor/beneficiaries/${row.user.id}`}
                      data-tour={`case-${row.user.id}`}
                      className="grid items-center gap-x-4 gap-y-2 px-5 py-3.5 transition-colors hover:bg-raised max-lg:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.3fr)_minmax(0,1.4fr)_minmax(0,1.1fr)_110px]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar user={row.user} size={36} />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{tx(row.user.name)}</p>
                          <p className="truncate text-[13px] text-muted">{t.enums.category[row.profile.category]}</p>
                        </div>
                      </div>
                      <p className="max-lg:hidden">{top ? DIMENSIONS[top].name[lang] : <span className="text-faint">—</span>}</p>
                      <div className="max-lg:col-span-2 max-lg:row-start-2">
                        {row.goals.length > 0 ? (
                          <div className="flex items-center gap-2.5">
                            <ProgressBar value={row.progress.percent} label={t.counselor.planOf(tx(row.user.name))} className="max-w-[140px]" />
                            <span className="num text-[13px] text-muted">{fmt.percent(row.progress.percent)}</span>
                          </div>
                        ) : (
                          <span className="text-[13px] text-faint">{t.counselor.noPlanYet}</span>
                        )}
                      </div>
                      <p className="text-[13px] text-muted max-lg:hidden">
                        {row.next ? `${fmt.dateShort(row.next.startsAt)} · ${fmt.time(row.next.startsAt)}` : <span className="text-faint">—</span>}
                      </p>
                      <div className="max-lg:col-start-2 max-lg:row-start-1 max-lg:justify-self-end">
                        <Pill tone={state === 'review' ? 'negative' : state === 'ontrack' ? 'positive' : state === 'noplan' ? 'warning' : 'neutral'}>
                          {t.counselor.state[state]}
                        </Pill>
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        </Panel>
      </div>
    </>
  )
}
