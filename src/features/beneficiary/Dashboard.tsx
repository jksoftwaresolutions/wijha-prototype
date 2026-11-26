import { ArrowLeft, ArrowRight, CalendarDays, Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { DEMO_USER } from '@/app/session'
import { ProfileHexagon } from '@/components/charts'
import { Avatar, EmptyState, Panel, PanelHeader, Pill, ProgressBar, cn } from '@/components/ui'
import { DIMENSIONS } from '@/data/catalog'
import { goalProgress, planProgress } from '@/domain/plan'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { completedAttempts, goalsOf, profileCompleteness, profileOf, upcomingSessions, userById } from '@/store/selectors'

function TextLink({ to, children }: { to: string; children: ReactNode }) {
  const { dir } = useI18n()
  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight
  return (
    <Link
      to={to}
      className="inline-flex min-h-9 flex-none items-center gap-1 text-[14px] font-medium text-teal underline-offset-4 hover:underline"
    >
      {children}
      <Arrow size={15} aria-hidden="true" />
    </Link>
  )
}

export function BeneficiaryDashboard() {
  const { t, tx, fmt, lang } = useI18n()
  const db = useDb((s) => s.db)
  const userId = DEMO_USER.beneficiary
  const user = userById(db, userId)
  const profile = profileOf(db, userId)
  const counselor = profile ? userById(db, profile.counselorId) : undefined
  const counselorProfile = db.counselorProfiles.find((c) => c.userId === profile?.counselorId)

  const completeness = profileCompleteness(db, userId)
  const attempts = completedAttempts(db, userId)
  const latest = attempts[0]
  const goals = goalsOf(db, userId)
  const plan = planProgress(goals)
  const nextSession = upcomingSessions(db, { beneficiaryId: userId })[0]
  const recommendations = db.recommendations
    .filter((r) => r.beneficiaryId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const firstName = tx(user?.name).split(/\s+/)[0] ?? ''

  const versionOf = (id: string) => db.assessmentVersions.find((v) => v.id === id)
  const assessments = db.assessments.filter((a) => a.status === 'active' && (versionOf(a.currentVersionId)?.questions.length ?? 0) > 0)
  const takenIds = new Set(attempts.map((a) => a.assessmentId))
  const nextTask = goals.flatMap((g) => g.tasks.filter((task) => !task.done).map((task) => ({ goal: g, task })))[0]

  // The one next step, in order of what unblocks the journey.
  const unshared = attempts.find((a) => !a.sharedWithCounselorAt)
  const step = !latest
    ? { text: t.dash.stepAssess, to: '/app/beneficiary/assessments', cta: t.dash.stepAssessCta }
    : unshared
      ? { text: t.dash.stepShare, to: `/app/beneficiary/reports/${unshared.id}`, cta: t.dash.stepShareCta }
      : nextTask
        ? { text: t.dash.stepTask(tx(nextTask.task.title)), to: '/app/beneficiary/plan', cta: t.dash.stepTaskCta }
        : goals.length === 0
          ? { text: t.dash.stepWait(tx(counselor?.name)), to: '/app/beneficiary/sessions', cta: t.dash.stepWaitCta }
          : { text: t.dash.stepAllDone, to: '/app/beneficiary/plan', cta: t.dash.stepTaskCta }

  // Programs that build the top dimensions of the latest result.
  const topDims = latest?.result?.topDimensions.slice(0, 2) ?? []
  const programs = db.trainingPrograms.filter((p) => p.builds.some((d) => topDims.includes(d))).slice(0, 3)

  return (
    <>
      <div className="mb-6 grid gap-x-8 gap-y-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{t.dash.greeting(firstName)}</h1>
          <p className="mt-1 max-w-2xl text-muted">{step.text}</p>
        </div>
        <Link
          to={step.to}
          className="inline-flex min-h-10 items-center justify-center rounded-control bg-navy px-5 font-medium text-white transition-colors hover:bg-navy-deep active:scale-[0.98] max-lg:w-full sm:max-lg:w-auto"
        >
          {step.cta}
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Latest result: the biggest block, it answers "where do I stand?" */}
        <Panel className="lg:col-span-7">
          <PanelHeader
            title={t.dash.latestTitle}
            hint={latest?.completedAt ? `${tx(latest.titleSnapshot)} · ${fmt.date(latest.completedAt)}` : undefined}
            action={latest ? <TextLink to={`/app/beneficiary/reports/${latest.id}`}>{t.dash.openReport}</TextLink> : undefined}
          />
          {latest?.result ? (
            <div className="grid items-center gap-x-6 gap-y-2 px-5 pt-2 pb-5 sm:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
              <div className="chart-ltr mx-auto w-full max-w-[300px]">
                <ProfileHexagon
                  scores={latest.result.scores}
                  size={150}
                  title={t.report.chartLabel(latest.result.topDimensions.map((d) => DIMENSIONS[d].name[lang]).join(t.common.comma))}
                />
              </div>
              <div>
                <h3 className="text-[13px] text-muted">{t.dash.topThree}</h3>
                <ol className="mt-2 flex flex-col">
                  {latest.result.topDimensions.map((key, i) => {
                    const score = latest.result?.scores.find((s) => s.dimension === key)?.score
                    return (
                      <li key={key} className={cn('flex items-baseline justify-between gap-4 py-2.5', i > 0 && 'border-t border-rule')}>
                        <span className="font-medium">{DIMENSIONS[key].name[lang]}</span>
                        <span className="num text-lg font-semibold text-teal">{score ?? '—'}</span>
                      </li>
                    )
                  })}
                </ol>
                <p className="mt-2 text-[13px] text-faint">{t.dash.scaleNote}</p>
              </div>
            </div>
          ) : (
            <div className="p-5">
              <EmptyState title={t.dash.noResultTitle} body={t.dash.noResultBody} action={<TextLink to="/app/beneficiary/assessments">{t.dash.stepAssessCta}</TextLink>} />
            </div>
          )}
        </Panel>

        <div className="flex flex-col gap-4 lg:col-span-5">
          {/* Counselor and next session */}
          <Panel className="flex-1">
            <PanelHeader title={t.dash.counselorTitle} />
            <div className="px-5 pt-3 pb-5">
              {counselor ? (
                <div className="flex items-center gap-3">
                  <Avatar user={counselor} size={44} />
                  <div className="min-w-0">
                    <p className="font-medium">{tx(counselor.name)}</p>
                    <p className="text-[13px] text-muted">
                      {tx(counselorProfile?.title)}
                      {counselorProfile ? ` · ${t.dash.years(counselorProfile.yearsOfExperience)}` : ''}
                    </p>
                  </div>
                </div>
              ) : null}
              <div className="mt-4 flex items-start gap-3 rounded-control bg-raised px-3.5 py-3">
                <CalendarDays size={18} strokeWidth={1.6} aria-hidden="true" className="mt-0.5 flex-none text-muted" />
                {nextSession ? (
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {fmt.weekday(nextSession.startsAt)}{t.common.comma}{fmt.dateShort(nextSession.startsAt)} · <span className="num">{fmt.time(nextSession.startsAt)}</span>
                    </p>
                    <p className="text-[13px] text-muted">
                      {tx(nextSession.topic)} · {t.enums.sessionMode[nextSession.mode]}
                    </p>
                  </div>
                ) : (
                  <p className="flex-1 text-muted">{t.dash.noSession}</p>
                )}
              </div>
              <div className="mt-2">
                <TextLink to="/app/beneficiary/sessions">{nextSession ? t.dash.allSessions : t.dash.bookSession}</TextLink>
              </div>
            </div>
          </Panel>

          {/* Profile completeness */}
          <Panel>
            <PanelHeader title={t.dash.profileTitle} action={<TextLink to="/app/beneficiary/profile">{t.dash.editProfile}</TextLink>} />
            <div className="px-5 pt-3 pb-5">
              <div className="flex items-center gap-3">
                <ProgressBar value={completeness.percent} label={t.dash.profileTitle} />
                <span className="num flex-none text-[15px] font-semibold">{fmt.percent(completeness.percent)}</span>
              </div>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px]">
                {completeness.items.map((item) => (
                  <li key={item.key} className={cn('inline-flex items-center gap-1.5', item.done ? 'text-muted' : 'text-ink')}>
                    {item.done ? (
                      <Check size={13} strokeWidth={3} aria-hidden="true" className="text-teal" />
                    ) : (
                      <span aria-hidden="true" className="size-2.5 rounded-full border border-control" />
                    )}
                    {t.dash.completeness[item.key]}
                    <span className="sr-only">{item.done ? t.common.done : t.common.notDone}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>
        </div>

        {/* Career plan */}
        <Panel className="lg:col-span-7">
          <PanelHeader
            title={t.dash.planTitle}
            hint={goals.length > 0 ? t.dash.planHint(plan.done, plan.total) : undefined}
            action={goals.length > 0 ? <TextLink to="/app/beneficiary/plan">{t.dash.openPlan}</TextLink> : undefined}
          />
          {goals.length === 0 ? (
            <div className="p-5">
              <EmptyState title={t.dash.noPlanTitle} body={t.dash.noPlanBody(tx(counselor?.name))} />
            </div>
          ) : (
            <div className="px-5 pt-3 pb-5">
              <div className="flex items-center gap-3">
                <ProgressBar value={plan.percent} label={t.dash.planTitle} />
                <span className="num flex-none text-[15px] font-semibold" data-testid="plan-percent">
                  {fmt.percent(plan.percent)}
                </span>
              </div>
              <ul className="mt-4 divide-y divide-rule">
                {goals.slice(0, 4).map((goal) => {
                  const p = goalProgress(goal)
                  return (
                    <li key={goal.id} className="flex items-center justify-between gap-4 py-2.5">
                      <span className="min-w-0 truncate">{tx(goal.title)}</span>
                      <span className="num flex-none text-[13px] text-muted">
                        {p.done}/{p.total}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </Panel>

        {/* Counselor recommendations */}
        <Panel className="lg:col-span-5">
          <PanelHeader
            title={t.dash.recsTitle}
            action={recommendations.length > 0 ? <TextLink to="/app/beneficiary/recommendations">{t.common.viewAll}</TextLink> : undefined}
          />
          {recommendations.length === 0 ? (
            <div className="p-5">
              <EmptyState title={t.dash.noRecsTitle} body={t.dash.noRecsBody} />
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-rule px-5 pb-3">
              {recommendations.slice(0, 3).map((rec) => (
                <li key={rec.id} className="py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone={rec.priority === 'high' ? 'negative' : rec.priority === 'medium' ? 'warning' : 'neutral'}>
                      {t.enums.priority[rec.priority]}
                    </Pill>
                    <span className="text-[13px] text-muted">{t.enums.recCategory[rec.category]}</span>
                    {!rec.seenAt ? <Pill tone="accent">{t.common.new}</Pill> : null}
                  </div>
                  <p className="mt-1.5 line-clamp-2">{tx(rec.text)}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Assessments */}
        <Panel className="lg:col-span-6">
          <PanelHeader title={t.dash.assessTitle} action={<TextLink to="/app/beneficiary/assessments">{t.common.viewAll}</TextLink>} />
          <ul className="mt-2 divide-y divide-rule px-5 pb-3">
            {assessments.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{tx(a.title)}</p>
                  <p className="text-[13px] text-muted">
                    {t.assess.questionCount(versionOf(a.currentVersionId)?.questions.length ?? 0)} · {t.assess.minutes(a.estimatedMinutes)}
                  </p>
                </div>
                {takenIds.has(a.id) ? <Pill tone="positive">{t.assess.statusDone}</Pill> : <Pill>{t.assess.statusNew}</Pill>}
              </li>
            ))}
          </ul>
        </Panel>

        {/* Illustrative learning suggestions */}
        <Panel className="lg:col-span-6">
          <PanelHeader title={t.dash.learnTitle} hint={programs.length > 0 ? t.dash.learnHint(topDims.map((d) => DIMENSIONS[d].short[lang]).join(t.landing.and)) : undefined} />
          {programs.length === 0 ? (
            <div className="p-5">
              <EmptyState title={t.dash.noLearnTitle} body={t.dash.noLearnBody} />
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-rule px-5 pb-3">
              {programs.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.title[lang]}</p>
                    <p className="truncate text-[13px] text-muted">
                      {p.provider[lang]} · {t.enums.programMode[p.mode]}
                    </p>
                  </div>
                  <span className="num flex-none text-[13px] text-muted">{t.common.weeks(p.weeks)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  )
}
