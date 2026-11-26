/**
 * Career-plan progress rules. Pure functions: the store calls them, the UI
 * reads their results, and the unit tests pin their behaviour.
 */

import type { CareerGoal, GoalStatus, ISODate } from './types'

export interface Progress {
  done: number
  total: number
  /** 0-100, rounded. A goal with no tasks is 0%. */
  percent: number
}

function toProgress(done: number, total: number): Progress {
  return { done, total, percent: total === 0 ? 0 : Math.round((100 * done) / total) }
}

export function goalProgress(goal: Pick<CareerGoal, 'tasks'>): Progress {
  return toProgress(goal.tasks.filter((t) => t.done).length, goal.tasks.length)
}

/** Progress across a whole plan counts tasks, so a large goal weighs more. */
export function planProgress(goals: readonly Pick<CareerGoal, 'tasks'>[]): Progress {
  let done = 0
  let total = 0
  for (const goal of goals) {
    for (const task of goal.tasks) {
      total += 1
      if (task.done) done += 1
    }
  }
  return toProgress(done, total)
}

/**
 * The status a goal should have given its tasks. A paused goal stays paused
 * until the counselor resumes it; everything else follows the tasks.
 */
export function deriveStatus(goal: Pick<CareerGoal, 'tasks' | 'status'>): GoalStatus {
  if (goal.status === 'paused') return 'paused'
  const { done, total } = goalProgress(goal)
  if (total > 0 && done === total) return 'completed'
  if (done > 0) return 'in_progress'
  return 'not_started'
}

export function toggleTask(goal: CareerGoal, taskId: string, now: ISODate): CareerGoal {
  const tasks = goal.tasks.map((task) =>
    task.id === taskId
      ? { ...task, done: !task.done, completedAt: task.done ? undefined : now }
      : task,
  )
  const next = { ...goal, tasks, updatedAt: now }
  return { ...next, status: deriveStatus(next) }
}

export function goalDueDate(goal: Pick<CareerGoal, 'startDate' | 'durationWeeks'>): Date {
  const due = new Date(goal.startDate)
  due.setDate(due.getDate() + goal.durationWeeks * 7)
  return due
}

export function isOverdue(goal: CareerGoal, now: Date): boolean {
  return deriveStatus(goal) !== 'completed' && goalDueDate(goal).getTime() < now.getTime()
}
