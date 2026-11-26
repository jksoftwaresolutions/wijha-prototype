/**
 * Service layer: every change to the demo database is a pure function
 * `(db, input) => db`. The store wires them to React; the unit tests call
 * them directly. Swapping to a real backend means replacing these bodies
 * with API calls that return the same shapes.
 */

import { computeResult, missingRequired } from '@/domain/scoring'
import { deriveStatus, toggleTask as toggleTaskRule } from '@/domain/plan'
import { editQuestions } from '@/domain/versioning'
import type {
  Assessment,
  AssessmentAttempt,
  AssessmentCategory,
  AssessmentQuestion,
  AssessmentVersion,
  BeneficiaryProfile,
  CareerGoal,
  CareerRecommendation,
  CounselingSession,
  DemoDatabase,
  GoalStatus,
  ID,
  Priority,
  RecommendationCategory,
  SessionMode,
  Text,
  User,
} from '@/domain/types'
import { AGREEMENT_SCALE } from '@/data/catalog'

export interface Ctx {
  now: string
  newId: (prefix: string) => ID
}

export const liveCtx = (): Ctx => ({
  now: new Date().toISOString(),
  newId: (prefix) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`,
})

const replace = <T extends { id: ID }>(list: T[], item: T): T[] =>
  list.map((x) => (x.id === item.id ? item : x))

/* ---------- profile ---------- */

export function saveProfile(
  db: DemoDatabase,
  userId: ID,
  patch: Partial<Omit<BeneficiaryProfile, 'userId' | 'createdAt'>> & { name?: Text },
  ctx: Ctx,
): DemoDatabase {
  const { name, ...profilePatch } = patch
  return {
    ...db,
    users: db.users.map((u) =>
      u.id === userId
        ? { ...u, name: name ?? u.name, category: profilePatch.category ?? u.category, lastActiveAt: ctx.now }
        : u,
    ),
    beneficiaryProfiles: db.beneficiaryProfiles.map((p) =>
      p.userId === userId ? { ...p, ...profilePatch, updatedAt: ctx.now } : p,
    ),
  }
}

export function updateUser(db: DemoDatabase, userId: ID, patch: Partial<Pick<User, 'name' | 'status'>>): DemoDatabase {
  return { ...db, users: db.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)) }
}

/* ---------- attempts ---------- */

/**
 * Returns the attempt to continue, creating one when needed. An unfinished
 * attempt on an older version is dropped: a new run always uses the current
 * questions.
 */
export function startAttempt(
  db: DemoDatabase,
  assessmentId: ID,
  beneficiaryId: ID,
  ctx: Ctx,
): { db: DemoDatabase; attemptId: ID | null } {
  const assessment = db.assessments.find((a) => a.id === assessmentId)
  if (!assessment || assessment.status !== 'active') return { db, attemptId: null }

  const open = db.attempts.find(
    (a) => a.assessmentId === assessmentId && a.beneficiaryId === beneficiaryId && a.status === 'in_progress',
  )
  if (open && open.versionId === assessment.currentVersionId) return { db, attemptId: open.id }

  const attempt: AssessmentAttempt = {
    id: ctx.newId('at'),
    assessmentId,
    versionId: assessment.currentVersionId,
    titleSnapshot: assessment.title,
    beneficiaryId,
    status: 'in_progress',
    answers: [],
    startedAt: ctx.now,
  }
  return {
    db: { ...db, attempts: [...db.attempts.filter((a) => a.id !== open?.id), attempt] },
    attemptId: attempt.id,
  }
}

export function answerQuestion(db: DemoDatabase, attemptId: ID, questionId: ID, value: number): DemoDatabase {
  return {
    ...db,
    attempts: db.attempts.map((a) =>
      a.id === attemptId && a.status === 'in_progress'
        ? { ...a, answers: [...a.answers.filter((x) => x.questionId !== questionId), { questionId, value }] }
        : a,
    ),
  }
}

/** Scores and closes an attempt. Refuses while required questions are open. */
export function submitAttempt(db: DemoDatabase, attemptId: ID, ctx: Ctx): { db: DemoDatabase; ok: boolean } {
  const attempt = db.attempts.find((a) => a.id === attemptId)
  const version = db.assessmentVersions.find((v) => v.id === attempt?.versionId)
  if (!attempt || !version || attempt.status !== 'in_progress') return { db, ok: false }
  if (missingRequired(version.questions, attempt.answers).length > 0) return { db, ok: false }

  // Keep only answers to questions that exist in this version.
  const ids = new Set(version.questions.map((q) => q.id))
  const answers = attempt.answers.filter((a) => ids.has(a.questionId))
  const done: AssessmentAttempt = {
    ...attempt,
    answers,
    status: 'completed',
    completedAt: ctx.now,
    result: computeResult(version, answers, db.careers),
  }
  return {
    db: {
      ...db,
      attempts: replace(db.attempts, done),
      users: db.users.map((u) => (u.id === attempt.beneficiaryId ? { ...u, lastActiveAt: ctx.now } : u)),
    },
    ok: true,
  }
}

export function shareAttempt(db: DemoDatabase, attemptId: ID, ctx: Ctx): DemoDatabase {
  return {
    ...db,
    attempts: db.attempts.map((a) =>
      a.id === attemptId && a.status === 'completed' && !a.sharedWithCounselorAt
        ? { ...a, sharedWithCounselorAt: ctx.now }
        : a,
    ),
  }
}

export function markAttemptReviewed(db: DemoDatabase, attemptId: ID, ctx: Ctx): DemoDatabase {
  return {
    ...db,
    attempts: db.attempts.map((a) =>
      a.id === attemptId && a.sharedWithCounselorAt && !a.reviewedByCounselorAt
        ? { ...a, reviewedByCounselorAt: ctx.now }
        : a,
    ),
  }
}

/* ---------- counselor: recommendations, notes ---------- */

export interface RecommendationInput {
  id?: ID
  beneficiaryId: ID
  counselorId: ID
  text: string
  category: RecommendationCategory
  priority: Priority
}

export function saveRecommendation(db: DemoDatabase, input: RecommendationInput, ctx: Ctx): DemoDatabase {
  const existing = input.id ? db.recommendations.find((r) => r.id === input.id) : undefined
  if (existing) {
    const updated: CareerRecommendation = {
      ...existing,
      text: input.text,
      category: input.category,
      priority: input.priority,
      updatedAt: ctx.now,
      seenAt: undefined,
    }
    return { ...db, recommendations: replace(db.recommendations, updated) }
  }
  const created: CareerRecommendation = {
    id: ctx.newId('rec'),
    beneficiaryId: input.beneficiaryId,
    counselorId: input.counselorId,
    text: input.text,
    category: input.category,
    priority: input.priority,
    createdAt: ctx.now,
    updatedAt: ctx.now,
  }
  return { ...db, recommendations: [created, ...db.recommendations] }
}

export function deleteRecommendation(db: DemoDatabase, id: ID): DemoDatabase {
  return { ...db, recommendations: db.recommendations.filter((r) => r.id !== id) }
}

export function markRecommendationsSeen(db: DemoDatabase, beneficiaryId: ID, ctx: Ctx): DemoDatabase {
  if (!db.recommendations.some((r) => r.beneficiaryId === beneficiaryId && !r.seenAt)) return db
  return {
    ...db,
    recommendations: db.recommendations.map((r) =>
      r.beneficiaryId === beneficiaryId && !r.seenAt ? { ...r, seenAt: ctx.now } : r,
    ),
  }
}

export function addNote(db: DemoDatabase, beneficiaryId: ID, counselorId: ID, text: string, ctx: Ctx): DemoDatabase {
  return {
    ...db,
    notes: [{ id: ctx.newId('note'), beneficiaryId, counselorId, text, createdAt: ctx.now }, ...db.notes],
  }
}

/* ---------- career plan ---------- */

export interface GoalInput {
  id?: ID
  beneficiaryId: ID
  counselorId: ID
  title: string
  description: string
  durationWeeks: number
  skills: string[]
  resources: string[]
  priority: Priority
  status: GoalStatus
  /** Existing tasks keep their id and done state; new ones have no id. */
  tasks: { id?: ID; title: Text }[]
}

export function saveGoal(db: DemoDatabase, input: GoalInput, ctx: Ctx): DemoDatabase {
  const existing = input.id ? db.goals.find((g) => g.id === input.id) : undefined
  const tasks = input.tasks.map((t) => {
    const prior = existing?.tasks.find((x) => x.id === t.id)
    return prior ? { ...prior, title: t.title } : { id: ctx.newId('task'), title: t.title, done: false }
  })
  const base: CareerGoal = {
    id: existing?.id ?? ctx.newId('goal'),
    beneficiaryId: input.beneficiaryId,
    counselorId: input.counselorId,
    title: input.title,
    description: input.description,
    durationWeeks: input.durationWeeks,
    startDate: existing?.startDate ?? ctx.now,
    skills: input.skills,
    resources: input.resources,
    priority: input.priority,
    status: input.status,
    tasks,
    createdAt: existing?.createdAt ?? ctx.now,
    updatedAt: ctx.now,
  }
  // A paused goal stays paused; any other status follows the tasks.
  const goal: CareerGoal = { ...base, status: deriveStatus(base) }
  return { ...db, goals: existing ? replace(db.goals, goal) : [...db.goals, goal] }
}

export function deleteGoal(db: DemoDatabase, id: ID): DemoDatabase {
  return { ...db, goals: db.goals.filter((g) => g.id !== id) }
}

export function toggleTask(db: DemoDatabase, goalId: ID, taskId: ID, ctx: Ctx): DemoDatabase {
  return { ...db, goals: db.goals.map((g) => (g.id === goalId ? toggleTaskRule(g, taskId, ctx.now) : g)) }
}

/* ---------- sessions ---------- */

export interface SessionInput {
  beneficiaryId: ID
  counselorId: ID
  startsAt: string
  mode: SessionMode
  topic: string
}

export function bookSession(db: DemoDatabase, input: SessionInput, ctx: Ctx): DemoDatabase {
  const session: CounselingSession = { id: ctx.newId('ses'), durationMinutes: 45, status: 'scheduled', ...input }
  return { ...db, sessions: [...db.sessions, session] }
}

export function cancelSession(db: DemoDatabase, id: ID): DemoDatabase {
  return { ...db, sessions: db.sessions.map((s) => (s.id === id ? { ...s, status: 'cancelled' } : s)) }
}

/* ---------- admin: assessments ---------- */

export function createAssessment(
  db: DemoDatabase,
  input: { title: string; description: string; category: AssessmentCategory; estimatedMinutes: number },
  ctx: Ctx,
): { db: DemoDatabase; assessmentId: ID } {
  const id = ctx.newId('as')
  const versionId = `${id}-v1`
  const assessment: Assessment = {
    id,
    ...input,
    // Inactive until it has questions and the admin switches it on.
    status: 'inactive',
    currentVersionId: versionId,
    createdAt: ctx.now,
    updatedAt: ctx.now,
  }
  const version: AssessmentVersion = {
    id: versionId,
    assessmentId: id,
    number: 1,
    questions: [],
    options: AGREEMENT_SCALE,
    createdAt: ctx.now,
  }
  return {
    db: { ...db, assessments: [...db.assessments, assessment], assessmentVersions: [...db.assessmentVersions, version] },
    assessmentId: id,
  }
}

export function updateAssessmentMeta(
  db: DemoDatabase,
  id: ID,
  patch: Partial<Pick<Assessment, 'title' | 'description' | 'estimatedMinutes' | 'status' | 'category'>>,
  ctx: Ctx,
): DemoDatabase {
  return {
    ...db,
    assessments: db.assessments.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: ctx.now } : a)),
  }
}

function changeQuestions(
  db: DemoDatabase,
  assessmentId: ID,
  change: (questions: AssessmentQuestion[]) => AssessmentQuestion[],
  ctx: Ctx,
): { db: DemoDatabase; forked: boolean } {
  const assessment = db.assessments.find((a) => a.id === assessmentId)
  if (!assessment) return { db, forked: false }
  const edit = editQuestions(assessment, db.assessmentVersions, db.attempts, change, {
    now: ctx.now,
    newVersionId: ctx.newId(`${assessmentId}-v`),
  })
  return {
    db: { ...db, assessments: replace(db.assessments, edit.assessment), assessmentVersions: edit.versions },
    forked: edit.forked,
  }
}

export type QuestionInput = Omit<AssessmentQuestion, 'id'> & { id?: ID }

export function saveQuestion(
  db: DemoDatabase,
  assessmentId: ID,
  input: QuestionInput,
  ctx: Ctx,
): { db: DemoDatabase; forked: boolean } {
  return changeQuestions(
    db,
    assessmentId,
    (questions) =>
      input.id
        ? questions.map((q) => (q.id === input.id ? { ...q, ...input, id: q.id } : q))
        : [...questions, { ...input, id: ctx.newId('q') }],
    ctx,
  )
}

export function deleteQuestion(db: DemoDatabase, assessmentId: ID, questionId: ID, ctx: Ctx): { db: DemoDatabase; forked: boolean } {
  return changeQuestions(db, assessmentId, (questions) => questions.filter((q) => q.id !== questionId), ctx)
}

export function updateScaleLabels(
  db: DemoDatabase,
  assessmentId: ID,
  labels: { value: number; text: string; lang: 'ar' | 'en' }[],
  ctx: Ctx,
): DemoDatabase {
  // Scale labels are wording only; they never change a score, so the current
  // version is relabelled in place.
  const assessment = db.assessments.find((a) => a.id === assessmentId)
  if (!assessment) return db
  return {
    ...db,
    assessments: replace(db.assessments, { ...assessment, updatedAt: ctx.now }),
    assessmentVersions: db.assessmentVersions.map((v) =>
      v.id === assessment.currentVersionId
        ? {
            ...v,
            options: v.options.map((o) => {
              const next = labels.find((x) => x.value === o.value)
              return next ? { ...o, label: { ...o.label, [next.lang]: next.text } } : o
            }),
          }
        : v,
    ),
  }
}
