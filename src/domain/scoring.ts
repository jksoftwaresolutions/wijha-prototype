/**
 * Demonstration scoring engine.
 *
 * These are transparent, illustrative rules. They are NOT a validated
 * psychometric instrument, and a score is not a probability of success in any
 * career. The client's own scales and scoring keys replace this module later;
 * the function signatures are the contract the UI depends on.
 *
 * The formula, per dimension d:
 *
 *   raw(d) = Σ  weight(q, d) × (answer(q) − scaleMin)      over answered q linked to d
 *   max(d) = Σ  weight(q, d) × (scaleMax − scaleMin)       over the same questions
 *   score(d) = round( 100 × raw(d) / max(d) )               0-100, null if max(d) = 0
 *
 * Unanswered optional questions are left out of both sums, so skipping one
 * neither raises nor lowers a dimension.
 *
 * Cost: one pass over the questions, O(Q × L) with L links per question
 * (at most 6), then a sort of 6 dimensions and of C careers: O(C log C).
 */

import type {
  AssessmentAnswer,
  AssessmentQuestion,
  AssessmentResult,
  AssessmentVersion,
  Career,
  CareerMatch,
  DimensionKey,
  DimensionScore,
} from './types'

export const DIMENSION_ORDER: readonly DimensionKey[] = [
  'analytical',
  'creative',
  'social',
  'practical',
  'organizational',
  'enterprising',
]

/** How many suggested careers a report shows. */
export const MAX_CAREER_MATCHES = 4
/** A career below this agreement is not suggested at all. */
export const MIN_CAREER_MATCH = 45

export function scaleBounds(version: Pick<AssessmentVersion, 'options'>): {
  min: number
  max: number
} {
  const values = version.options.map((o) => o.value)
  if (values.length === 0) return { min: 0, max: 0 }
  return { min: Math.min(...values), max: Math.max(...values) }
}

export function answerMap(answers: readonly AssessmentAnswer[]): Map<string, number> {
  return new Map(answers.map((a) => [a.questionId, a.value]))
}

/** Required questions that still have no answer. */
export function missingRequired(
  questions: readonly AssessmentQuestion[],
  answers: readonly AssessmentAnswer[],
): AssessmentQuestion[] {
  const given = answerMap(answers)
  return questions.filter((q) => q.required && !given.has(q.id))
}

export function scoreDimensions(
  version: Pick<AssessmentVersion, 'questions' | 'options'>,
  answers: readonly AssessmentAnswer[],
): DimensionScore[] {
  const { min, max } = scaleBounds(version)
  const span = max - min
  const given = answerMap(answers)

  const raw = new Map<DimensionKey, number>()
  const cap = new Map<DimensionKey, number>()

  for (const question of version.questions) {
    const value = given.get(question.id)
    if (value === undefined) continue
    // Clamp so a stale answer from an older scale cannot leave the range.
    const clamped = Math.min(max, Math.max(min, value))
    for (const link of question.links) {
      if (link.weight <= 0) continue
      raw.set(link.dimension, (raw.get(link.dimension) ?? 0) + link.weight * (clamped - min))
      cap.set(link.dimension, (cap.get(link.dimension) ?? 0) + link.weight * span)
    }
  }

  const scores: DimensionScore[] = DIMENSION_ORDER.map((dimension) => {
    const r = raw.get(dimension) ?? 0
    const m = cap.get(dimension) ?? 0
    return {
      dimension,
      raw: r,
      max: m,
      score: m > 0 ? Math.round((100 * r) / m) : null,
      rank: 0,
    }
  })

  // Rank: highest score first; unmeasured dimensions last; ties keep the
  // fixed dimension order so the same answers always give the same ranking.
  const ranked = [...scores].sort((a, b) => {
    if (a.score === null && b.score === null) return 0
    if (a.score === null) return 1
    if (b.score === null) return -1
    if (b.score !== a.score) return b.score - a.score
    return DIMENSION_ORDER.indexOf(a.dimension) - DIMENSION_ORDER.indexOf(b.dimension)
  })
  ranked.forEach((s, i) => {
    s.rank = i + 1
  })
  return scores
}

export function topDimensions(scores: readonly DimensionScore[], count = 3): DimensionKey[] {
  return [...scores]
    .filter((s) => s.score !== null)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, count)
    .map((s) => s.dimension)
}

/**
 * Agreement between a dimension profile and one career's rule row:
 * the weighted mean of the scores of the dimensions that career names.
 */
export function matchCareer(scores: readonly DimensionScore[], career: Career): CareerMatch | null {
  const byKey = new Map(scores.map((s) => [s.dimension, s]))
  let weighted = 0
  let weights = 0
  const contributions: { dimension: DimensionKey; value: number }[] = []

  for (const dimension of DIMENSION_ORDER) {
    const weight = career.profile[dimension] ?? 0
    const score = byKey.get(dimension)?.score
    if (weight <= 0 || score === null || score === undefined) continue
    weighted += weight * score
    weights += weight
    contributions.push({ dimension, value: weight * score })
  }
  if (weights === 0) return null

  contributions.sort((a, b) => b.value - a.value)
  return {
    careerId: career.id,
    match: Math.round(weighted / weights),
    drivers: contributions.slice(0, 2).map((c) => c.dimension),
  }
}

export function matchCareers(
  scores: readonly DimensionScore[],
  careers: readonly Career[],
): CareerMatch[] {
  return careers
    .map((career) => matchCareer(scores, career))
    .filter((m): m is CareerMatch => m !== null && m.match >= MIN_CAREER_MATCH)
    .sort((a, b) => b.match - a.match || a.careerId.localeCompare(b.careerId))
    .slice(0, MAX_CAREER_MATCHES)
}

/** The full result stored on a completed attempt. */
export function computeResult(
  version: Pick<AssessmentVersion, 'questions' | 'options'>,
  answers: readonly AssessmentAnswer[],
  careers: readonly Career[],
): AssessmentResult {
  const scores = scoreDimensions(version, answers)
  const given = answerMap(answers)
  return {
    scores,
    topDimensions: topDimensions(scores),
    careerMatches: matchCareers(scores, careers),
    answeredCount: version.questions.filter((q) => given.has(q.id)).length,
    questionCount: version.questions.length,
  }
}

/** Mean of the measured dimension scores, used only as a quick profile index. */
export function profileSpread(scores: readonly DimensionScore[]): {
  highest: number
  lowest: number
} {
  const measured = scores.map((s) => s.score).filter((s): s is number => s !== null)
  if (measured.length === 0) return { highest: 0, lowest: 0 }
  return { highest: Math.max(...measured), lowest: Math.min(...measured) }
}
