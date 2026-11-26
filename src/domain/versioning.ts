/**
 * Simplified assessment versioning.
 *
 * Rule: a version that at least one attempt points at is frozen. The first
 * edit after that copies it into a new version and moves the assessment's
 * `currentVersionId`; later edits change the new version in place until
 * someone takes it. Old attempts keep their version, so their reports and
 * scores never change.
 */

import type {
  Assessment,
  AssessmentAttempt,
  AssessmentQuestion,
  AssessmentVersion,
  ID,
  ISODate,
  Text,
} from './types'

export function isVersionFrozen(versionId: ID, attempts: readonly AssessmentAttempt[]): boolean {
  return attempts.some((a) => a.versionId === versionId)
}

export interface VersionEdit {
  assessment: Assessment
  versions: AssessmentVersion[]
  /** True when the edit had to open a new version. */
  forked: boolean
}

/**
 * Apply a change to an assessment's questions, forking a new version first
 * when the current one already has attempts.
 */
export function editQuestions(
  assessment: Assessment,
  versions: readonly AssessmentVersion[],
  attempts: readonly AssessmentAttempt[],
  change: (questions: AssessmentQuestion[]) => AssessmentQuestion[],
  ctx: { now: ISODate; newVersionId: ID; note?: Text },
): VersionEdit {
  const current = versions.find((v) => v.id === assessment.currentVersionId)
  if (!current) throw new Error(`Assessment ${assessment.id} has no current version`)

  if (!isVersionFrozen(current.id, attempts)) {
    const updated: AssessmentVersion = {
      ...current,
      questions: change(current.questions.map(cloneQuestion)),
      changeNote: ctx.note ?? current.changeNote,
    }
    return {
      assessment: { ...assessment, updatedAt: ctx.now },
      versions: versions.map((v) => (v.id === current.id ? updated : v)),
      forked: false,
    }
  }

  const highest = versions
    .filter((v) => v.assessmentId === assessment.id)
    .reduce((n, v) => Math.max(n, v.number), 0)
  const next: AssessmentVersion = {
    id: ctx.newVersionId,
    assessmentId: assessment.id,
    number: highest + 1,
    questions: change(current.questions.map(cloneQuestion)),
    options: current.options.map((o) => ({ ...o, label: { ...o.label } })),
    createdAt: ctx.now,
    changeNote: ctx.note,
  }
  return {
    assessment: { ...assessment, currentVersionId: next.id, updatedAt: ctx.now },
    versions: [...versions, next],
    forked: true,
  }
}

function cloneQuestion(q: AssessmentQuestion): AssessmentQuestion {
  return { ...q, links: q.links.map((l) => ({ ...l })) }
}
