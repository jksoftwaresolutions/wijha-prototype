import { describe, expect, it } from 'vitest'
import { deriveStatus, goalDueDate, goalProgress, isOverdue, planProgress, toggleTask } from './plan'
import type { CareerGoal } from './types'

const NOW = '2026-11-26T10:00:00.000Z'

const goal = (tasks: boolean[], overrides: Partial<CareerGoal> = {}): CareerGoal => ({
  id: 'g1',
  beneficiaryId: 'b1',
  counselorId: 'c1',
  title: 'Develop analytical skills',
  description: '',
  durationWeeks: 4,
  startDate: '2026-11-01T00:00:00.000Z',
  skills: [],
  resources: [],
  priority: 'medium',
  status: 'not_started',
  tasks: tasks.map((done, i) => ({ id: `t${i + 1}`, title: `Task ${i + 1}`, done })),
  createdAt: NOW,
  updatedAt: NOW,
  ...overrides,
})

describe('goalProgress', () => {
  it('is done / total, rounded', () => {
    expect(goalProgress(goal([true, false, false]))).toEqual({ done: 1, total: 3, percent: 33 })
    expect(goalProgress(goal([true, true, false]))).toEqual({ done: 2, total: 3, percent: 67 })
    expect(goalProgress(goal([true, true]))).toEqual({ done: 2, total: 2, percent: 100 })
  })

  it('is 0% for a goal with no tasks, not NaN', () => {
    expect(goalProgress(goal([]))).toEqual({ done: 0, total: 0, percent: 0 })
  })
})

describe('planProgress', () => {
  it('counts tasks across goals so a larger goal weighs more', () => {
    // 1 of 1 and 0 of 3 is 1 of 4 tasks, not the mean of 100% and 0%.
    expect(planProgress([goal([true]), goal([false, false, false])])).toEqual({ done: 1, total: 4, percent: 25 })
  })

  it('is 0% for an empty plan', () => {
    expect(planProgress([])).toEqual({ done: 0, total: 0, percent: 0 })
  })
})

describe('toggleTask', () => {
  it('completes a task, stamps it, and moves the goal to in progress', () => {
    const next = toggleTask(goal([false, false]), 't1', NOW)
    expect(next.tasks[0]).toMatchObject({ done: true, completedAt: NOW })
    expect(next.status).toBe('in_progress')
    expect(goalProgress(next).percent).toBe(50)
  })

  it('marks the goal completed when the last task is done', () => {
    const next = toggleTask(goal([true, false], { status: 'in_progress' }), 't2', NOW)
    expect(next.status).toBe('completed')
    expect(goalProgress(next).percent).toBe(100)
  })

  it('can undo a task and clears its completion date', () => {
    const next = toggleTask(goal([true, true], { status: 'completed' }), 't2', NOW)
    expect(next.tasks[1]?.done).toBe(false)
    expect(next.tasks[1]?.completedAt).toBeUndefined()
    expect(next.status).toBe('in_progress')
  })

  it('returns to not started when every task is undone', () => {
    expect(toggleTask(goal([true], { status: 'completed' }), 't1', NOW).status).toBe('not_started')
  })

  it('keeps a paused goal paused while still recording progress', () => {
    const next = toggleTask(goal([false, false], { status: 'paused' }), 't1', NOW)
    expect(next.status).toBe('paused')
    expect(goalProgress(next).done).toBe(1)
  })

  it('does not mutate the original goal and ignores unknown task ids', () => {
    const original = goal([false])
    const next = toggleTask(original, 'nope', NOW)
    expect(original.tasks[0]?.done).toBe(false)
    expect(next.tasks).toEqual(original.tasks)
  })
})

describe('status and dates', () => {
  it('derives status from tasks', () => {
    expect(deriveStatus(goal([]))).toBe('not_started')
    expect(deriveStatus(goal([false, false]))).toBe('not_started')
    expect(deriveStatus(goal([true, false]))).toBe('in_progress')
    expect(deriveStatus(goal([true, true]))).toBe('completed')
  })

  it('computes the due date and flags overdue goals that are not finished', () => {
    const g = goal([false])
    expect(goalDueDate(g).toISOString().slice(0, 10)).toBe('2026-11-29')
    expect(isOverdue(g, new Date('2026-12-05T00:00:00Z'))).toBe(true)
    expect(isOverdue(g, new Date('2026-11-20T00:00:00Z'))).toBe(false)
    expect(isOverdue(goal([true]), new Date('2026-12-05T00:00:00Z'))).toBe(false)
  })
})
