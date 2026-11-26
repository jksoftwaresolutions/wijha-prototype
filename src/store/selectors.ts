/** Read-side helpers. Each takes the database and returns derived data. */

import { planProgress } from '@/domain/plan'
import type {
  AssessmentAttempt,
  BeneficiaryProfile,
  CareerGoal,
  CounselingSession,
  DemoDatabase,
  DimensionKey,
  ID,
  User,
} from '@/domain/types'

export const userById = (db: DemoDatabase, id: ID): User | undefined => db.users.find((u) => u.id === id)

export const profileOf = (db: DemoDatabase, userId: ID): BeneficiaryProfile | undefined =>
  db.beneficiaryProfiles.find((p) => p.userId === userId)

export function completedAttempts(db: DemoDatabase, beneficiaryId: ID): AssessmentAttempt[] {
  return db.attempts
    .filter((a) => a.beneficiaryId === beneficiaryId && a.status === 'completed')
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
}

export const latestAttempt = (db: DemoDatabase, beneficiaryId: ID): AssessmentAttempt | undefined =>
  completedAttempts(db, beneficiaryId)[0]

export const goalsOf = (db: DemoDatabase, beneficiaryId: ID): CareerGoal[] =>
  db.goals.filter((g) => g.beneficiaryId === beneficiaryId)

export function upcomingSessions(db: DemoDatabase, filter: { beneficiaryId?: ID; counselorId?: ID }, now = new Date()): CounselingSession[] {
  const t = now.toISOString()
  return db.sessions
    .filter(
      (s) =>
        s.status === 'scheduled' &&
        s.startsAt >= t &&
        (!filter.beneficiaryId || s.beneficiaryId === filter.beneficiaryId) &&
        (!filter.counselorId || s.counselorId === filter.counselorId),
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}

export interface CompletenessItem {
  key: 'name' | 'stage' | 'interests' | 'goal' | 'skills' | 'education' | 'assessment'
  done: boolean
}

/** Seven equal checks. The percentage is done / 7, rounded. */
export function profileCompleteness(db: DemoDatabase, userId: ID): { percent: number; items: CompletenessItem[] } {
  const profile = profileOf(db, userId)
  const user = userById(db, userId)
  const filled = (v: unknown) => (typeof v === 'string' ? v.trim().length > 0 : v != null)
  const items: CompletenessItem[] = [
    { key: 'name', done: !!profile?.onboarded && filled(user?.name) },
    { key: 'stage', done: !!profile && filled(profile.stage) },
    { key: 'interests', done: (profile?.interests.length ?? 0) > 0 },
    { key: 'goal', done: !!profile && filled(profile.primaryGoal) },
    { key: 'skills', done: (profile?.skills.length ?? 0) > 0 },
    { key: 'education', done: (profile?.education.length ?? 0) > 0 },
    { key: 'assessment', done: completedAttempts(db, userId).length > 0 },
  ]
  const done = items.filter((i) => i.done).length
  return { percent: Math.round((100 * done) / items.length), items }
}

export interface CaseRow {
  user: User
  profile: BeneficiaryProfile
  latest?: AssessmentAttempt
  /** Shared results the counselor has not opened yet. */
  toReview: AssessmentAttempt[]
  goals: CareerGoal[]
  progress: ReturnType<typeof planProgress>
  next?: CounselingSession
}

export function caseload(db: DemoDatabase, counselorId: ID): CaseRow[] {
  return db.beneficiaryProfiles
    .filter((p) => p.counselorId === counselorId)
    .flatMap((profile) => {
      const user = userById(db, profile.userId)
      if (!user || user.status !== 'active') return []
      const done = completedAttempts(db, profile.userId)
      const goals = goalsOf(db, profile.userId)
      return [
        {
          user,
          profile,
          latest: done[0],
          toReview: done.filter((a) => a.sharedWithCounselorAt && !a.reviewedByCounselorAt),
          goals,
          progress: planProgress(goals),
          next: upcomingSessions(db, { beneficiaryId: profile.userId })[0],
        },
      ]
    })
}

/** How many beneficiaries have each dimension as their top interest. */
export function topDimensionDistribution(db: DemoDatabase): { dimension: DimensionKey; count: number }[] {
  const counts = new Map<DimensionKey, number>()
  const seen = new Set<ID>()
  const interests = db.attempts
    .filter((a) => a.status === 'completed' && a.assessmentId === 'as-interests')
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
  for (const attempt of interests) {
    if (seen.has(attempt.beneficiaryId)) continue
    seen.add(attempt.beneficiaryId)
    const top = attempt.result?.topDimensions[0]
    if (top) counts.set(top, (counts.get(top) ?? 0) + 1)
  }
  return [...counts.entries()].map(([dimension, count]) => ({ dimension, count })).sort((a, b) => b.count - a.count)
}

export interface WeekBucket {
  start: Date
  assessments: number
  sessions: number
}

/** The last `weeks` calendar weeks, oldest first, counted from the rows. */
export function weeklyActivity(db: DemoDatabase, weeks = 8, now = new Date()): WeekBucket[] {
  const startOfWeek = new Date(now)
  startOfWeek.setHours(0, 0, 0, 0)
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay())
  const WEEK = 7 * 24 * 60 * 60 * 1000
  const buckets: WeekBucket[] = Array.from({ length: weeks }, (_, i) => ({
    start: new Date(startOfWeek.getTime() - (weeks - 1 - i) * WEEK),
    assessments: 0,
    sessions: 0,
  }))
  const first = buckets[0]?.start.getTime() ?? 0
  const indexOf = (iso: string) => Math.floor((new Date(iso).getTime() - first) / WEEK)
  for (const a of db.attempts) {
    if (a.status !== 'completed' || !a.completedAt) continue
    const bucket = buckets[indexOf(a.completedAt)]
    if (bucket) bucket.assessments += 1
  }
  for (const s of db.sessions) {
    if (s.status !== 'completed') continue
    const bucket = buckets[indexOf(s.startsAt)]
    if (bucket) bucket.sessions += 1
  }
  return buckets
}
