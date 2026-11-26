import { Check } from 'lucide-react'
import { DEMO_USER } from '@/app/session'
import { Checkbox, EmptyState, PageHeader, Panel, Pill, ProgressBar, cn, type Tone } from '@/components/ui'
import { deriveStatus, goalDueDate, goalProgress, isOverdue, planProgress } from '@/domain/plan'
import type { CareerGoal, GoalStatus, ID, Priority } from '@/domain/types'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { goalsOf, profileOf, userById } from '@/store/selectors'
import { useSettings } from '@/store/settings'

export const STATUS_TONE: Record<GoalStatus, Tone> = {
  not_started: 'neutral',
  in_progress: 'accent',
  completed: 'positive',
  paused: 'warning',
}
export const PRIORITY_TONE: Record<Priority, Tone> = { high: 'negative', medium: 'warning', low: 'neutral' }

/**
 * The plan as a roadmap: goals in start order down one rail, each with its
 * tasks. `editable` lets the beneficiary tick tasks; the counselor's copy is
 * read-only and shows the same data.
 */
export function PlanRoadmap({
  goals,
  editable,
  onToggle,
  actions,
}: {
  goals: CareerGoal[]
  editable: boolean
  onToggle?: (goalId: ID, taskId: ID) => void
  actions?: (goal: CareerGoal) => React.ReactNode
}) {
  const { t, tx, fmt } = useI18n()
  const ordered = [...goals].sort((a, b) => a.startDate.localeCompare(b.startDate))
  const now = new Date()

  return (
    <ol className="relative flex flex-col gap-4" data-tour="plan-roadmap">
      {ordered.map((goal, i) => {
        const progress = goalProgress(goal)
        const status = deriveStatus(goal)
        const complete = status === 'completed'
        const overdue = isOverdue(goal, now)
        return (
          <li key={goal.id} className="relative grid grid-cols-[28px_minmax(0,1fr)] gap-x-3 sm:grid-cols-[36px_minmax(0,1fr)] sm:gap-x-4">
            {/* The rail */}
            <div className="relative flex justify-center" aria-hidden="true">
              {i < ordered.length - 1 ? <span className="absolute top-9 -bottom-4 w-px bg-control" /> : null}
              <span
                className={cn(
                  'num relative z-10 mt-5 inline-flex size-7 items-center justify-center rounded-full text-[13px] font-semibold',
                  complete ? 'bg-teal text-white' : status === 'in_progress' ? 'bg-navy text-white' : 'border border-control bg-surface text-muted',
                )}
              >
                {complete ? <Check size={15} strokeWidth={3} /> : i + 1}
              </span>
            </div>

            <Panel as="article" className="min-w-0 p-5">
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[17px] font-semibold">{tx(goal.title)}</h3>
                    <Pill tone={STATUS_TONE[status]}>{t.enums.goalStatus[status]}</Pill>
                    <Pill tone={PRIORITY_TONE[goal.priority]}>{t.plan.priorityLabel(t.enums.priority[goal.priority])}</Pill>
                  </div>
                  {tx(goal.description) ? <p className="mt-1.5 text-muted">{tx(goal.description)}</p> : null}
                </div>
                {actions ? <div className="flex flex-none gap-1">{actions(goal)}</div> : null}
              </div>

              <div className="mt-4 flex items-center gap-3">
                <ProgressBar value={progress.percent} label={t.plan.goalProgress(tx(goal.title))} />
                <span className="num flex-none text-[14px] font-semibold" data-testid={`goal-percent-${goal.id}`}>
                  {fmt.percent(progress.percent)}
                </span>
              </div>
              <p className={cn('mt-1.5 text-[13px]', overdue ? 'text-negative' : 'text-muted')}>
                {t.plan.tasksDone(progress.done, progress.total)} · {t.plan.duration(goal.durationWeeks)} ·{' '}
                {overdue ? t.plan.overdue(fmt.date(goalDueDate(goal))) : t.plan.due(fmt.date(goalDueDate(goal)))}
              </p>

              {goal.tasks.length > 0 ? (
                <ul className="mt-3 border-t border-rule pt-1">
                  {goal.tasks.map((task) =>
                    editable ? (
                      <li key={task.id}>
                        <Checkbox
                          checked={task.done}
                          onChange={() => onToggle?.(goal.id, task.id)}
                          label={tx(task.title)}
                        />
                      </li>
                    ) : (
                      <li key={task.id} className="flex items-start gap-3 py-2">
                        <span
                          aria-hidden="true"
                          className={cn(
                            'mt-0.5 inline-flex size-5 flex-none items-center justify-center rounded-[5px] border',
                            task.done ? 'border-teal bg-teal text-white' : 'border-control',
                          )}
                        >
                          {task.done ? <Check size={14} strokeWidth={3} /> : null}
                        </span>
                        <span className={cn('min-w-0', task.done && 'text-muted')}>
                          {tx(task.title)}
                          <span className="sr-only"> ({task.done ? t.common.done : t.common.notDone})</span>
                          {task.done && task.completedAt ? (
                            <span className="ms-2 text-[13px] text-faint">{fmt.dateShort(task.completedAt)}</span>
                          ) : null}
                        </span>
                      </li>
                    ),
                  )}
                </ul>
              ) : (
                <p className="mt-3 border-t border-rule pt-3 text-[13px] text-faint">{t.plan.noTasks}</p>
              )}

              {goal.skills.length > 0 || goal.resources.length > 0 ? (
                <dl className="mt-3 grid gap-x-8 gap-y-3 border-t border-rule pt-4 text-[14px] sm:grid-cols-2">
                  {goal.skills.length > 0 ? (
                    <div>
                      <dt className="text-[13px] text-muted">{t.plan.skills}</dt>
                      <dd className="mt-1.5 flex flex-wrap gap-1.5">
                        {goal.skills.map((skill) => (
                          <Pill key={tx(skill)}>{tx(skill)}</Pill>
                        ))}
                      </dd>
                    </div>
                  ) : null}
                  {goal.resources.length > 0 ? (
                    <div>
                      <dt className="text-[13px] text-muted">{t.plan.resources}</dt>
                      <dd className="mt-1">
                        <ul className="flex flex-col gap-0.5">
                          {goal.resources.map((resource) => (
                            <li key={tx(resource)}>{tx(resource)}</li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}
            </Panel>
          </li>
        )
      })}
    </ol>
  )
}

export function BeneficiaryPlan() {
  const { t, tx, fmt } = useI18n()
  const db = useDb((s) => s.db)
  const toggleTask = useDb((s) => s.toggleTask)
  const toast = useSettings((s) => s.toast)
  const userId = DEMO_USER.beneficiary
  const goals = goalsOf(db, userId)
  const plan = planProgress(goals)
  const profile = profileOf(db, userId)
  const counselor = profile ? userById(db, profile.counselorId) : undefined

  const onToggle = (goalId: ID, taskId: ID) => {
    const goal = goals.find((g) => g.id === goalId)
    const task = goal?.tasks.find((x) => x.id === taskId)
    toggleTask(goalId, taskId)
    if (goal && task && !task.done) {
      const remaining = goal.tasks.filter((x) => !x.done).length - 1
      toast(remaining === 0 ? t.plan.goalCompleteToast(tx(goal.title)) : t.plan.taskDoneToast(remaining))
    }
  }

  return (
    <>
      <PageHeader title={t.plan.title} lead={goals.length > 0 ? t.plan.lead(tx(counselor?.name)) : undefined} />
      {goals.length === 0 ? (
        <EmptyState title={t.dash.noPlanTitle} body={t.dash.noPlanBody(tx(counselor?.name))} />
      ) : (
        <>
          <Panel as="div" className="mb-5 grid gap-x-8 gap-y-3 p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
            <div>
              <p className="text-[13px] text-muted">{t.plan.overall}</p>
              <p className="num text-[30px] leading-tight font-semibold" data-testid="plan-percent">
                {fmt.percent(plan.percent)}
              </p>
            </div>
            <div>
              <ProgressBar value={plan.percent} label={t.plan.overall} className="h-2.5" />
              <p className="mt-2 text-[13px] text-muted">
                {t.plan.tasksDone(plan.done, plan.total)} · {t.plan.goalCount(goals.length)}
              </p>
            </div>
          </Panel>
          <h2 className="sr-only">{t.plan.goalsHeading}</h2>
          <PlanRoadmap goals={goals} editable onToggle={onToggle} />
        </>
      )}
    </>
  )
}
