import { describe, expect, it } from 'vitest'
import { MemoryRepository, loadOrSeed } from '@/data/repository'
import { DEMO_BENEFICIARY_ID, DEMO_COUNSELOR_ID, createSeedDatabase } from '@/data/seed'
import { planProgress } from '@/domain/plan'
import type { CareerGoal, DemoDatabase } from '@/domain/types'
import * as A from './actions'

const NOW = '2026-11-26T10:00:00.000Z'
const ctx = (): A.Ctx => {
  let n = 0
  return { now: NOW, newId: (prefix) => `${prefix}-test${++n}` }
}
const seed = () => createSeedDatabase(new Date(NOW))

function takeInterests(db: DemoDatabase, value: (index: number) => number, c: A.Ctx) {
  const started = A.startAttempt(db, 'as-interests', DEMO_BENEFICIARY_ID, c)
  const attemptId = started.attemptId
  if (!attemptId) throw new Error('attempt did not start')
  let next = started.db
  const assessment = next.assessments.find((a) => a.id === 'as-interests')
  const version = next.assessmentVersions.find((v) => v.id === assessment?.currentVersionId)
  version?.questions.forEach((q, i) => {
    next = A.answerQuestion(next, attemptId, q.id, value(i))
  })
  const submitted = A.submitAttempt(next, attemptId, c)
  return { db: submitted.db, ok: submitted.ok, attemptId }
}

const demoGoals = (db: DemoDatabase): CareerGoal[] => db.goals.filter((g) => g.beneficiaryId === DEMO_BENEFICIARY_ID)

describe('seed', () => {
  it('computes every seeded result with the engine and keeps references intact', () => {
    const db = seed()
    expect(db.attempts.length).toBeGreaterThan(10)
    for (const attempt of db.attempts) {
      expect(attempt.result?.scores).toHaveLength(6)
      expect(db.assessmentVersions.some((v) => v.id === attempt.versionId)).toBe(true)
      expect(db.users.some((u) => u.id === attempt.beneficiaryId)).toBe(true)
    }
    for (const goal of db.goals) expect(db.users.some((u) => u.id === goal.beneficiaryId)).toBe(true)
  })

  it('is deterministic for a given date', () => {
    expect(seed()).toEqual(seed())
  })
})

describe('repository', () => {
  it('seeds once, then returns what was saved', () => {
    const repo = new MemoryRepository()
    const first = loadOrSeed(repo)
    repo.save(A.saveProfile(first, DEMO_BENEFICIARY_ID, { onboarded: true, name: 'Test' }, ctx()))
    expect(loadOrSeed(repo).users.find((u) => u.id === DEMO_BENEFICIARY_ID)?.name).toBe('Test')
  })
})

describe('attempts', () => {
  it('refuses to submit while required questions are unanswered', () => {
    const c = ctx()
    const started = A.startAttempt(seed(), 'as-interests', DEMO_BENEFICIARY_ID, c)
    const result = A.submitAttempt(started.db, started.attemptId ?? '', c)
    expect(result.ok).toBe(false)
    expect(result.db.attempts.find((a) => a.id === started.attemptId)?.status).toBe('in_progress')
  })

  it('resumes the open attempt instead of creating a second one', () => {
    const c = ctx()
    const first = A.startAttempt(seed(), 'as-interests', DEMO_BENEFICIARY_ID, c)
    const second = A.startAttempt(first.db, 'as-interests', DEMO_BENEFICIARY_ID, c)
    expect(second.attemptId).toBe(first.attemptId)
    expect(second.db.attempts).toHaveLength(first.db.attempts.length)
  })

  it('scores a finished attempt and the score follows the answers', () => {
    const high = takeInterests(seed(), (i) => (i % 6 === 0 ? 5 : 1), ctx())
    const low = takeInterests(seed(), (i) => (i % 6 === 2 ? 5 : 1), ctx())
    expect(high.ok).toBe(true)
    expect(high.db.attempts.find((x) => x.id === high.attemptId)?.result?.topDimensions[0]).toBe('analytical')
    expect(low.db.attempts.find((x) => x.id === low.attemptId)?.result?.topDimensions[0]).toBe('social')
  })

  it('does not start an inactive assessment', () => {
    const c = ctx()
    const db = A.updateAssessmentMeta(seed(), 'as-values', { status: 'inactive' }, c)
    expect(A.startAttempt(db, 'as-values', DEMO_BENEFICIARY_ID, c).attemptId).toBeNull()
  })

  it('shares a result once and lets the counselor mark it reviewed', () => {
    const c = ctx()
    const taken = takeInterests(seed(), () => 4, c)
    let db = A.markAttemptReviewed(taken.db, taken.attemptId, c)
    expect(db.attempts.find((a) => a.id === taken.attemptId)?.reviewedByCounselorAt).toBeUndefined()
    db = A.shareAttempt(db, taken.attemptId, c)
    db = A.markAttemptReviewed(db, taken.attemptId, c)
    const attempt = db.attempts.find((a) => a.id === taken.attemptId)
    expect(attempt?.sharedWithCounselorAt).toBe(NOW)
    expect(attempt?.reviewedByCounselorAt).toBe(NOW)
  })
})

describe('assessment versioning', () => {
  it('forks a new version when the current one has attempts, and keeps old results', () => {
    const c = ctx()
    const taken = takeInterests(seed(), (i) => (i % 6 === 0 ? 5 : 1), c)
    const before = taken.db.attempts.find((a) => a.id === taken.attemptId)
    const firstQuestion = taken.db.assessmentVersions.find((v) => v.id === before?.versionId)?.questions[0]
    if (!firstQuestion) throw new Error('missing fixture')

    const edited = A.saveQuestion(
      taken.db,
      'as-interests',
      { ...firstQuestion, text: 'Edited question', links: [{ dimension: 'creative', weight: 2 }] },
      c,
    )
    expect(edited.forked).toBe(true)

    const assessment = edited.db.assessments.find((a) => a.id === 'as-interests')
    const versions = edited.db.assessmentVersions.filter((v) => v.assessmentId === 'as-interests')
    expect(versions.map((v) => v.number)).toEqual([1, 2])
    expect(assessment?.currentVersionId).toBe(versions[1]?.id)
    expect(versions[0]?.questions[0]?.text).toEqual(firstQuestion.text)
    expect(versions[1]?.questions[0]?.text).toBe('Edited question')

    // The historical attempt still points at v1 and its result is untouched.
    const after = edited.db.attempts.find((a) => a.id === taken.attemptId)
    expect(after?.versionId).toBe(before?.versionId)
    expect(after?.result).toEqual(before?.result)
  })

  it('edits in place while the current version has no attempts', () => {
    const c = ctx()
    const created = A.createAssessment(seed(), { title: 'New', description: '', category: 'skills', estimatedMinutes: 3 }, c)
    const one = A.saveQuestion(created.db, created.assessmentId, { text: 'Q1', required: true, links: [{ dimension: 'social', weight: 1 }] }, c)
    const two = A.saveQuestion(one.db, created.assessmentId, { text: 'Q2', required: true, links: [{ dimension: 'social', weight: 1 }] }, c)
    expect(one.forked).toBe(false)
    expect(two.forked).toBe(false)
    const versions = two.db.assessmentVersions.filter((v) => v.assessmentId === created.assessmentId)
    expect(versions).toHaveLength(1)
    expect(versions[0]?.questions.map((q) => q.text)).toEqual(['Q1', 'Q2'])
  })

  it('scores a retake on the new version', () => {
    const c = ctx()
    const first = takeInterests(seed(), () => 3, c)
    const added = A.saveQuestion(first.db, 'as-interests', { text: 'Extra', required: true, links: [{ dimension: 'practical', weight: 2 }] }, c)
    const second = takeInterests(added.db, (i) => (i === 12 ? 5 : 3), c)
    const attempt = second.db.attempts.find((a) => a.id === second.attemptId)
    expect(attempt?.versionId).not.toBe(first.db.attempts.find((a) => a.id === first.attemptId)?.versionId)
    expect(attempt?.result?.questionCount).toBe(13)
    expect(attempt?.result?.topDimensions[0]).toBe('practical')
  })

  it('deleting a question on a frozen version also forks', () => {
    const c = ctx()
    const db = seed()
    const question = db.assessmentVersions.find((v) => v.id === 'as-skills-v1')?.questions[0]
    const removed = A.deleteQuestion(db, 'as-skills', question?.id ?? '', c)
    expect(removed.forked).toBe(true)
    expect(removed.db.assessmentVersions.find((v) => v.id === 'as-skills-v1')?.questions).toHaveLength(10)
    const current = removed.db.assessments.find((a) => a.id === 'as-skills')?.currentVersionId
    expect(removed.db.assessmentVersions.find((v) => v.id === current)?.questions).toHaveLength(9)
  })
})

describe('counselor to beneficiary sync', () => {
  it('saves a recommendation the beneficiary can see, and editing marks it unread again', () => {
    const c = ctx()
    let db = A.saveRecommendation(
      seed(),
      { beneficiaryId: DEMO_BENEFICIARY_ID, counselorId: DEMO_COUNSELOR_ID, text: 'Take the spreadsheet course', category: 'skills', priority: 'high' },
      c,
    )
    const mine = () => db.recommendations.filter((r) => r.beneficiaryId === DEMO_BENEFICIARY_ID)
    expect(mine()).toHaveLength(1)
    db = A.markRecommendationsSeen(db, DEMO_BENEFICIARY_ID, c)
    expect(mine()[0]?.seenAt).toBe(NOW)

    db = A.saveRecommendation(
      db,
      { id: mine()[0]?.id, beneficiaryId: DEMO_BENEFICIARY_ID, counselorId: DEMO_COUNSELOR_ID, text: 'Updated text', category: 'skills', priority: 'low' },
      c,
    )
    expect(mine()).toHaveLength(1)
    expect(mine()[0]?.text).toBe('Updated text')
    expect(mine()[0]?.priority).toBe('low')
    expect(mine()[0]?.seenAt).toBeUndefined()
  })

  it('builds a plan, and completing tasks moves the progress both roles read', () => {
    const c = ctx()
    let db = A.saveGoal(
      seed(),
      {
        beneficiaryId: DEMO_BENEFICIARY_ID,
        counselorId: DEMO_COUNSELOR_ID,
        title: 'Develop analytical skills',
        description: '',
        durationWeeks: 8,
        skills: ['SQL'],
        resources: [],
        priority: 'high',
        status: 'not_started',
        tasks: [{ title: 'Complete a course' }, { title: 'Build a project' }, { title: 'Review with counselor' }],
      },
      c,
    )
    expect(planProgress(demoGoals(db)).percent).toBe(0)
    const goal = demoGoals(db)[0]
    if (!goal) throw new Error('goal was not created')
    expect(goal.status).toBe('not_started')
    const [t1, t2, t3] = goal.tasks.map((t) => t.id)

    db = A.toggleTask(db, goal.id, t1 ?? '', c)
    expect(planProgress(demoGoals(db)).percent).toBe(33)
    expect(demoGoals(db)[0]?.status).toBe('in_progress')

    db = A.toggleTask(db, goal.id, t2 ?? '', c)
    db = A.toggleTask(db, goal.id, t3 ?? '', c)
    expect(planProgress(demoGoals(db)).percent).toBe(100)
    expect(demoGoals(db)[0]?.status).toBe('completed')
  })

  it('keeps task completion when the counselor edits a goal', () => {
    const c = ctx()
    const db = seed()
    const goal = db.goals.find((g) => g.id === 'goal-1')
    if (!goal) throw new Error('missing fixture')
    const edited = A.saveGoal(
      db,
      {
        id: goal.id,
        beneficiaryId: goal.beneficiaryId,
        counselorId: goal.counselorId,
        title: 'Renamed',
        description: '',
        durationWeeks: goal.durationWeeks,
        skills: [],
        resources: [],
        priority: goal.priority,
        status: goal.status,
        tasks: [...goal.tasks.map((t) => ({ id: t.id, title: t.title })), { title: 'A new step' }],
      },
      c,
    )
    const next = edited.goals.find((g) => g.id === 'goal-1')
    expect(next?.tasks.filter((t) => t.done)).toHaveLength(2)
    expect(next?.tasks).toHaveLength(5)
    expect(next?.startDate).toBe(goal.startDate)
  })
})
