import { ArrowLeft, ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { DEMO_USER } from '@/app/session'
import { useUrlState } from '@/app/useUrlState'
import { DimensionBars, ProfileHexagon } from '@/components/charts'
import {
  Avatar,
  Button,
  ConfirmDialog,
  EmptyState,
  IconButton,
  Panel,
  PanelHeader,
  Pill,
  ProgressBar,
  Segmented,
  Textarea,
} from '@/components/ui'
import { DIMENSIONS } from '@/data/catalog'
import { planProgress } from '@/domain/plan'
import type { CareerGoal, CareerRecommendation } from '@/domain/types'
import { PRIORITY_TONE, PlanRoadmap } from '@/features/beneficiary/Plan'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { completedAttempts, goalsOf, profileOf, upcomingSessions, userById } from '@/store/selectors'
import { useSettings } from '@/store/settings'
import { GoalDialog, RecommendationDialog } from './forms'

type Tab = 'results' | 'recommendations' | 'plan' | 'notes'
const TABS: readonly Tab[] = ['results', 'recommendations', 'plan', 'notes']

export function BeneficiaryDetail() {
  const { id = '' } = useParams()
  const { t, tx, fmt, lang, dir } = useI18n()
  const db = useDb((s) => s.db)
  const { deleteRecommendation, deleteGoal, addNote, markAttemptReviewed } = useDb()
  const toast = useSettings((s) => s.toast)
  const counselorId = DEMO_USER.counselor

  const [tab, setTab] = useUrlState<Tab>('tab', 'results', TABS)
  const [recOpen, setRecOpen] = useState(false)
  const [recEditing, setRecEditing] = useState<CareerRecommendation | undefined>()
  const [goalOpen, setGoalOpen] = useState(false)
  const [goalEditing, setGoalEditing] = useState<CareerGoal | undefined>()
  const [confirm, setConfirm] = useState<{ kind: 'rec' | 'goal'; id: string; name: string } | null>(null)
  const [note, setNote] = useState('')

  const user = userById(db, id)
  const profile = profileOf(db, id)
  const BackIcon = dir === 'rtl' ? ArrowRight : ArrowLeft

  if (!user || !profile || user.role !== 'beneficiary') {
    return (
      <EmptyState
        title={t.counselor.notFound}
        action={
          <Link to="/app/counselor" className="font-medium text-teal underline-offset-4 hover:underline">
            {t.common.back}
          </Link>
        }
      />
    )
  }

  const attempts = completedAttempts(db, id)
  const shared = attempts.filter((a) => a.sharedWithCounselorAt)
  const latest = shared[0]
  const goals = goalsOf(db, id)
  const plan = planProgress(goals)
  const recommendations = db.recommendations.filter((r) => r.beneficiaryId === id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const notes = db.notes.filter((n) => n.beneficiaryId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const next = upcomingSessions(db, { beneficiaryId: id })[0]
  const unsharedCount = attempts.length - shared.length

  const openRec = (rec?: CareerRecommendation) => {
    setRecEditing(rec)
    setRecOpen(true)
  }
  const openGoal = (goal?: CareerGoal) => {
    setGoalEditing(goal)
    setGoalOpen(true)
  }
  const saveNote = () => {
    const text = note.trim()
    if (text.length < 3) return
    addNote(id, counselorId, text.slice(0, 800))
    setNote('')
    toast(t.counselor.noteSaved)
  }

  return (
    <>
      <Link
        to="/app/counselor"
        className="mb-3 inline-flex min-h-10 items-center gap-1.5 rounded-control px-2 text-[14px] text-muted hover:bg-active hover:text-ink"
      >
        <BackIcon size={16} aria-hidden="true" />
        {t.counselor.backToCaseload}
      </Link>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar user={user} size={56} />
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight">{tx(user.name)}</h1>
            <p className="text-muted">
              {t.enums.category[profile.category]} · {t.enums.level[profile.educationLevel]}
              {tx(profile.stage) ? ` · ${tx(profile.stage)}` : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2" data-tour="counselor-actions">
          <Button variant="primary" icon={<Plus size={16} aria-hidden="true" />} onClick={() => openRec()}>
            {t.counselor.addRec}
          </Button>
          <Button icon={<Plus size={16} aria-hidden="true" />} onClick={() => openGoal()}>
            {t.counselor.addGoal}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* The file: always visible beside the working tabs */}
        <aside className="flex flex-col gap-4 lg:col-span-4">
          <Panel>
            <PanelHeader title={t.counselor.fileTitle} />
            {profile.onboarded ? (
              <dl className="flex flex-col gap-4 px-5 pt-3 pb-5 text-[14px]">
                <div>
                  <dt className="text-[13px] text-muted">{t.profile.goal}</dt>
                  <dd className="mt-0.5">{tx(profile.primaryGoal) || '—'}</dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted">{t.profile.interests}</dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1.5">
                    {profile.interests.length > 0 ? profile.interests.map((k) => <Pill key={k}>{t.enums.interest[k]}</Pill>) : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted">{t.profile.skills}</dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1.5">
                    {profile.skills.length > 0 ? profile.skills.map((s) => <Pill key={tx(s)}>{tx(s)}</Pill>) : '—'}
                  </dd>
                </div>
                {profile.education.length > 0 ? (
                  <div>
                    <dt className="text-[13px] text-muted">{t.profile.education}</dt>
                    <dd className="mt-0.5">
                      {profile.education.map((e) => (
                        <p key={e.id}>
                          {tx(e.field)} · {tx(e.institution)} · <span className="num">{e.year}</span>
                        </p>
                      ))}
                    </dd>
                  </div>
                ) : null}
              </dl>
            ) : (
              <div className="p-5">
                <EmptyState title={t.counselor.notOnboarded} body={t.counselor.notOnboardedBody} />
              </div>
            )}
          </Panel>

          <Panel>
            <PanelHeader title={t.counselor.atAGlance} />
            <dl className="divide-y divide-rule px-5 pb-2 text-[14px]">
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-muted">{t.counselor.planProgress}</dt>
                <dd className="flex items-center gap-2.5">
                  {goals.length > 0 ? (
                    <>
                      <ProgressBar value={plan.percent} label={t.counselor.planProgress} className="w-20" />
                      <span className="num font-semibold" data-testid="counselor-plan-percent">
                        {fmt.percent(plan.percent)}
                      </span>
                    </>
                  ) : (
                    <span className="text-faint">—</span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-muted">{t.counselor.sharedResults}</dt>
                <dd className="num font-semibold">{shared.length}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-muted">{t.counselor.nextSession}</dt>
                <dd>{next ? `${fmt.dateShort(next.startsAt)} · ${fmt.time(next.startsAt)}` : <span className="text-faint">—</span>}</dd>
              </div>
            </dl>
          </Panel>
        </aside>

        <div className="min-w-0 lg:col-span-8">
          <div className="mb-4 overflow-x-auto">
            <Segmented<Tab>
              label={t.counselor.sections}
              value={tab}
              onChange={setTab}
              options={[
                { value: 'results', label: t.counselor.tabResults },
                { value: 'recommendations', label: `${t.counselor.tabRecs} (${recommendations.length})` },
                { value: 'plan', label: `${t.counselor.tabPlan} (${goals.length})` },
                { value: 'notes', label: `${t.counselor.tabNotes} (${notes.length})` },
              ]}
            />
          </div>

          {tab === 'results' ? (
            latest?.result ? (
              <div className="flex flex-col gap-4">
                <Panel>
                  <PanelHeader
                    title={tx(latest.titleSnapshot)}
                    hint={`${fmt.date(latest.completedAt ?? '')} · ${t.assess.version(db.assessmentVersions.find((v) => v.id === latest.versionId)?.number ?? 1)}`}
                    action={
                      <Link
                        to={`/app/counselor/reports/${latest.id}`}
                        className="inline-flex min-h-9 items-center rounded-control border border-control px-3.5 text-[13px] font-medium hover:border-faint hover:bg-raised"
                      >
                        {t.counselor.openReport}
                      </Link>
                    }
                  />
                  <div className="grid items-center gap-x-8 gap-y-4 px-5 pt-2 pb-5 md:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
                    <div className="chart-ltr mx-auto w-full max-w-[320px]">
                      <ProfileHexagon
                        scores={latest.result.scores}
                        size={160}
                        title={t.report.chartLabel(latest.result.topDimensions.map((d) => DIMENSIONS[d].name[lang]).join(t.common.comma))}
                      />
                    </div>
                    <DimensionBars scores={latest.result.scores} />
                  </div>
                </Panel>

                <Panel>
                  <PanelHeader title={t.counselor.allResults} hint={unsharedCount > 0 ? t.counselor.unsharedNote(unsharedCount) : undefined} />
                  <ul className="mt-2 divide-y divide-rule px-5 pb-2">
                    {shared.map((a) => (
                      <li key={a.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                        <div className="min-w-0">
                          <Link id={`result-${a.id}`} to={`/app/counselor/reports/${a.id}`} className="font-medium underline-offset-4 hover:underline">
                            {tx(a.titleSnapshot)}
                          </Link>
                          <p className="text-[13px] text-muted">
                            {fmt.date(a.completedAt ?? '')}
                            {a.result?.topDimensions[0] ? ` · ${t.assess.topIs(DIMENSIONS[a.result.topDimensions[0]].short[lang])}` : ''}
                          </p>
                        </div>
                        {a.reviewedByCounselorAt ? (
                          <Pill>{t.counselor.reviewed}</Pill>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => {
                              markAttemptReviewed(a.id)
                              // The button disappears; move focus to the result it belonged to.
                              window.requestAnimationFrame(() => document.getElementById(`result-${a.id}`)?.focus())
                            }}
                          >
                            {t.counselor.markReviewed}
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                </Panel>
              </div>
            ) : (
              <EmptyState
                title={t.counselor.noSharedTitle}
                body={attempts.length > 0 ? t.counselor.noSharedBodyHas(attempts.length) : t.counselor.noSharedBody}
              />
            )
          ) : null}

          {tab === 'recommendations' ? (
            recommendations.length === 0 ? (
              <EmptyState
                title={t.counselor.noRecs}
                body={t.counselor.noRecsBody}
                action={
                  <Button variant="primary" onClick={() => openRec()}>
                    {t.counselor.addRec}
                  </Button>
                }
              />
            ) : (
              <ul className="flex flex-col gap-3">
                {recommendations.map((rec) => (
                  <li key={rec.id}>
                    <Panel as="article" className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Pill tone={PRIORITY_TONE[rec.priority]}>{t.plan.priorityLabel(t.enums.priority[rec.priority])}</Pill>
                          <Pill>{t.enums.recCategory[rec.category]}</Pill>
                          <span className="text-[13px] text-muted">{rec.seenAt ? t.counselor.seen : t.counselor.notSeen}</span>
                        </div>
                        <div className="-my-1.5 flex flex-none">
                          <IconButton label={t.counselor.editRec} onClick={() => openRec(rec)}>
                            <Pencil size={16} aria-hidden="true" />
                          </IconButton>
                          <IconButton
                            label={t.counselor.deleteRec}
                            onClick={() => setConfirm({ kind: 'rec', id: rec.id, name: tx(rec.text).slice(0, 60) })}
                          >
                            <Trash2 size={16} aria-hidden="true" />
                          </IconButton>
                        </div>
                      </div>
                      <p className="mt-3 whitespace-pre-line">{tx(rec.text)}</p>
                      <p className="mt-2 text-[13px] text-faint">{fmt.date(rec.updatedAt)}</p>
                    </Panel>
                  </li>
                ))}
              </ul>
            )
          ) : null}

          {tab === 'plan' ? (
            goals.length === 0 ? (
              <EmptyState
                title={t.counselor.noGoals}
                body={t.counselor.noGoalsBody}
                action={
                  <Button variant="primary" onClick={() => openGoal()}>
                    {t.counselor.addGoal}
                  </Button>
                }
              />
            ) : (
              <PlanRoadmap
                goals={goals}
                editable={false}
                actions={(goal) => (
                  <>
                    <IconButton label={t.counselor.editGoal} onClick={() => openGoal(goal)}>
                      <Pencil size={16} aria-hidden="true" />
                    </IconButton>
                    <IconButton label={t.counselor.deleteGoal} onClick={() => setConfirm({ kind: 'goal', id: goal.id, name: tx(goal.title) })}>
                      <Trash2 size={16} aria-hidden="true" />
                    </IconButton>
                  </>
                )}
              />
            )
          ) : null}

          {tab === 'notes' ? (
            <div className="flex flex-col gap-4">
              <Panel className="p-5">
                <label htmlFor="new-note" className="text-[13px] font-medium">
                  {t.counselor.newNote}
                </label>
                <p className="text-[13px] text-faint">{t.counselor.notePrivate}</p>
                <Textarea id="new-note" className="mt-2" rows={3} maxLength={800} value={note} onChange={(e) => setNote(e.target.value)} />
                <div className="mt-3 flex justify-end">
                  <Button variant="primary" onClick={saveNote} disabled={note.trim().length < 3}>
                    {t.counselor.saveNote}
                  </Button>
                </div>
              </Panel>
              {notes.length === 0 ? (
                <EmptyState title={t.counselor.noNotes} />
              ) : (
                <ul className="flex flex-col gap-3">
                  {notes.map((n) => (
                    <li key={n.id}>
                      <Panel as="article" className="p-5">
                        <p className="whitespace-pre-line">{tx(n.text)}</p>
                        <p className="mt-2 text-[13px] text-faint">{fmt.date(n.createdAt)}</p>
                      </Panel>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </div>
      </div>

      <RecommendationDialog open={recOpen} onOpenChange={setRecOpen} beneficiaryId={id} counselorId={counselorId} editing={recEditing} />
      <GoalDialog open={goalOpen} onOpenChange={setGoalOpen} beneficiaryId={id} counselorId={counselorId} editing={goalEditing} />
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={confirm?.kind === 'goal' ? t.counselor.deleteGoal : t.counselor.deleteRec}
        description={t.counselor.deleteConfirm(confirm?.name ?? '')}
        confirmLabel={t.common.delete}
        danger
        onConfirm={() => {
          if (!confirm) return
          if (confirm.kind === 'goal') deleteGoal(confirm.id)
          else deleteRecommendation(confirm.id)
          toast(t.common.deleted)
        }}
      />
    </>
  )
}
