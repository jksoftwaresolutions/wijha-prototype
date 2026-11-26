import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CHART } from '@/components/charts'
import { Avatar, PageHeader, Panel, PanelHeader, Segmented, StatStrip } from '@/components/ui'
import { DIMENSIONS } from '@/data/catalog'
import { planProgress } from '@/domain/plan'
import type { BeneficiaryCategory } from '@/domain/types'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { topDimensionDistribution, userById, weeklyActivity } from '@/store/selectors'

type Metric = 'assessments' | 'sessions'

/** A ranked list where each row carries a thin proportional bar. */
function BarList({ rows, unit }: { rows: { label: string; value: number }[]; unit: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="flex flex-col gap-3.5 px-5 pt-3 pb-5">
      {rows.map((row, i) => (
        <li key={row.label}>
          <div className="flex items-baseline justify-between gap-4 text-[14px]">
            <span className={i === 0 ? 'font-medium' : ''}>{row.label}</span>
            <span className="num text-muted">{unit(row.value)}</span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-active" aria-hidden="true">
            <div className={i === 0 ? 'h-full rounded-full bg-teal' : 'h-full rounded-full bg-control'} style={{ width: `${(100 * row.value) / max}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function AdminOverview() {
  const { t, tx, fmt, lang, dir } = useI18n()
  const db = useDb((s) => s.db)
  const [metric, setMetric] = useState<Metric>('assessments')
  const rtl = dir === 'rtl'

  const beneficiaries = db.users.filter((u) => u.role === 'beneficiary')
  const activeBeneficiaries = beneficiaries.filter((u) => u.status === 'active')
  const counselors = db.users.filter((u) => u.role === 'counselor')
  const completed = db.attempts.filter((a) => a.status === 'completed')
  const sessionsHeld = db.sessions.filter((s) => s.status === 'completed')
  const sessionsAhead = db.sessions.filter((s) => s.status === 'scheduled')
  const plan = planProgress(db.goals)
  const withPlan = new Set(db.goals.map((g) => g.beneficiaryId)).size
  const withResult = new Set(completed.map((a) => a.beneficiaryId)).size

  const weeks = weeklyActivity(db, 8)
  const data = weeks.map((w) => ({ label: fmt.dateShort(w.start), value: w[metric] }))
  const windowTotal = data.reduce((n, d) => n + d.value, 0)
  const maxValue = Math.max(...data.map((d) => d.value), 1)
  const yMax = Math.max(4, Math.ceil((maxValue + 1) / 2) * 2)

  const distribution = topDimensionDistribution(db).map((d) => ({ label: DIMENSIONS[d.dimension].name[lang], value: d.count }))

  const byCategory = new Map<BeneficiaryCategory, number>()
  for (const u of beneficiaries) if (u.category) byCategory.set(u.category, (byCategory.get(u.category) ?? 0) + 1)
  const categories = [...byCategory.entries()].map(([key, value]) => ({ label: t.enums.category[key], value })).sort((a, b) => b.value - a.value)

  const recent = [...completed].sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')).slice(0, 4)

  return (
    <>
      <PageHeader title={t.admin.overviewTitle} lead={t.admin.overviewLead(withResult, activeBeneficiaries.length)} />

      <StatStrip
        className="mb-4"
        items={[
          { label: t.admin.kpiBeneficiaries, value: fmt.number(beneficiaries.length), note: t.admin.kpiBeneficiariesNote(activeBeneficiaries.length) },
          { label: t.admin.kpiCounselors, value: fmt.number(counselors.length), note: t.admin.kpiCounselorsNote(counselors.filter((c) => c.status === 'active').length) },
          { label: t.admin.kpiAssessments, value: fmt.number(completed.length), note: t.admin.kpiAssessmentsNote(db.assessments.filter((a) => a.status === 'active').length) },
          { label: t.admin.kpiSessions, value: fmt.number(sessionsHeld.length), note: t.admin.kpiSessionsNote(sessionsAhead.length) },
          { label: t.admin.kpiPlans, value: fmt.number(withPlan), note: t.admin.kpiPlansNote(fmt.percent(plan.percent)) },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-8">
          <PanelHeader
            title={t.admin.activityTitle}
            hint={t.admin.activityHint(windowTotal, t.admin.metric[metric])}
            action={
              <Segmented<Metric>
                label={t.admin.metricLabel}
                value={metric}
                onChange={setMetric}
                options={[
                  { value: 'assessments', label: t.admin.metric.assessments },
                  { value: 'sessions', label: t.admin.metric.sessions },
                ]}
              />
            }
          />
          <div className="chart-ltr h-[318px] px-3 pt-4 pb-3" role="img" aria-label={t.admin.activityAria(windowTotal, t.admin.metric[metric])}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 12 }} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke={CHART.GRID} />
                <XAxis dataKey="label" reversed={rtl} tickLine={false} axisLine={{ stroke: '#b9c0cb' }} tick={{ fontSize: 12, fill: CHART.MUTED }} interval={0} tickMargin={8} />
                <YAxis
                  orientation={rtl ? 'right' : 'left'}
                  allowDecimals={false}
                  domain={[0, yMax]}
                  tickCount={5}
                  width={28}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 12, fill: CHART.MUTED }}
                />
                <Tooltip
                  cursor={{ fill: 'rgb(14 31 60 / 0.05)' }}
                  isAnimationActive={false}
                  content={({ active, payload, label }) =>
                    active && payload?.[0] ? (
                      <div dir={dir} className="rounded-md border border-line bg-surface px-3 py-1.5 text-[13px] shadow-[0_8px_24px_-8px_rgb(9_21_41/0.3)]">
                        {t.admin.weekOf(String(label))} · <span className="num font-semibold">{String(payload[0].value)}</span>
                      </div>
                    ) : null
                  }
                />
                <Bar dataKey="value" fill={CHART.TEAL} radius={[3, 3, 0, 0]} maxBarSize={44} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="lg:col-span-4">
          <PanelHeader title={t.admin.topDimTitle} hint={t.admin.topDimHint} />
          <BarList rows={distribution} unit={(n) => fmt.number(n)} />
        </Panel>

        <Panel className="lg:col-span-5">
          <PanelHeader title={t.admin.categoryTitle} hint={t.admin.categoryHint(beneficiaries.length)} />
          <BarList rows={categories} unit={(n) => fmt.number(n)} />
        </Panel>

        <Panel className="lg:col-span-7">
          <PanelHeader title={t.admin.recentTitle} />
          <ul className="mt-2 divide-y divide-rule px-5 pb-2">
            {recent.map((a) => {
              const who = userById(db, a.beneficiaryId)
              return (
                <li key={a.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {who ? <Avatar user={who} size={32} /> : null}
                    <div className="min-w-0">
                      <p className="truncate font-medium">{tx(who?.name)}</p>
                      <p className="truncate text-[13px] text-muted">{tx(a.titleSnapshot)}</p>
                    </div>
                  </div>
                  <span className="flex-none text-[13px] text-muted">{fmt.relative(a.completedAt ?? '')}</span>
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>
    </>
  )
}
