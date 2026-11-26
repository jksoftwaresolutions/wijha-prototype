import { describe, expect, it } from 'vitest'
import { AGREEMENT_SCALE, CAREERS, INTEREST_QUESTIONS } from '@/data/catalog'
import {
  DIMENSION_ORDER,
  computeResult,
  matchCareer,
  matchCareers,
  missingRequired,
  scoreDimensions,
  topDimensions,
} from './scoring'
import type { AssessmentAnswer, AssessmentQuestion, AssessmentVersion, DimensionKey } from './types'

const version: Pick<AssessmentVersion, 'questions' | 'options'> = {
  questions: INTEREST_QUESTIONS,
  options: AGREEMENT_SCALE,
}
const answerAll = (value: number): AssessmentAnswer[] => INTEREST_QUESTIONS.map((q) => ({ questionId: q.id, value }))
const scoreOf = (scores: ReturnType<typeof scoreDimensions>, key: DimensionKey) => scores.find((s) => s.dimension === key)?.score

/** Answers that favour one dimension: 5 where it is the primary link, 1 elsewhere. */
const leaning = (key: DimensionKey): AssessmentAnswer[] =>
  INTEREST_QUESTIONS.map((q) => ({ questionId: q.id, value: q.links[0]?.dimension === key ? 5 : 1 }))

describe('scoreDimensions', () => {
  it('normalises to 0 at the bottom of the scale and 100 at the top', () => {
    for (const s of scoreDimensions(version, answerAll(1))) expect(s.score).toBe(0)
    for (const s of scoreDimensions(version, answerAll(5))) expect(s.score).toBe(100)
  })

  it('puts the middle of the scale at 50', () => {
    for (const s of scoreDimensions(version, answerAll(3))) expect(s.score).toBe(50)
  })

  it('changes the result when the answers change', () => {
    const analytical = scoreDimensions(version, leaning('analytical'))
    const social = scoreDimensions(version, leaning('social'))
    expect(topDimensions(analytical, 1)).toEqual(['analytical'])
    expect(topDimensions(social, 1)).toEqual(['social'])
    expect(scoreOf(analytical, 'analytical')).toBeGreaterThan(scoreOf(social, 'analytical') ?? 0)
  })

  it('applies question weights', () => {
    const questions: AssessmentQuestion[] = [
      { id: 'a', text: 'a', required: true, links: [{ dimension: 'creative', weight: 2 }] },
      { id: 'b', text: 'b', required: true, links: [{ dimension: 'creative', weight: 1 }] },
    ]
    // raw = 2*(5-1) + 1*(1-1) = 8, max = 2*4 + 1*4 = 12, so 67
    const scores = scoreDimensions({ questions, options: AGREEMENT_SCALE }, [
      { questionId: 'a', value: 5 },
      { questionId: 'b', value: 1 },
    ])
    expect(scoreOf(scores, 'creative')).toBe(67)
  })

  it('counts a secondary link at its own weight', () => {
    const questions: AssessmentQuestion[] = [
      {
        id: 'a',
        text: 'a',
        required: true,
        links: [
          { dimension: 'social', weight: 1 },
          { dimension: 'enterprising', weight: 0.5 },
        ],
      },
    ]
    const scores = scoreDimensions({ questions, options: AGREEMENT_SCALE }, [{ questionId: 'a', value: 4 }])
    expect(scoreOf(scores, 'social')).toBe(75)
    expect(scoreOf(scores, 'enterprising')).toBe(75)
  })

  it('leaves a dimension unmeasured (null) when no answered question feeds it', () => {
    const questions: AssessmentQuestion[] = [{ id: 'a', text: 'a', required: true, links: [{ dimension: 'practical', weight: 1 }] }]
    const scores = scoreDimensions({ questions, options: AGREEMENT_SCALE }, [{ questionId: 'a', value: 5 }])
    expect(scoreOf(scores, 'practical')).toBe(100)
    expect(scoreOf(scores, 'analytical')).toBeNull()
    expect(topDimensions(scores)).toEqual(['practical'])
  })

  it('ignores unanswered questions instead of scoring them as zero', () => {
    const questions: AssessmentQuestion[] = [
      { id: 'a', text: 'a', required: true, links: [{ dimension: 'creative', weight: 1 }] },
      { id: 'b', text: 'b', required: false, links: [{ dimension: 'creative', weight: 1 }] },
    ]
    const scores = scoreDimensions({ questions, options: AGREEMENT_SCALE }, [{ questionId: 'a', value: 5 }])
    expect(scoreOf(scores, 'creative')).toBe(100)
  })

  it('clamps out-of-range answers and ignores answers to unknown questions', () => {
    const scores = scoreDimensions(version, [...answerAll(99), { questionId: 'does-not-exist', value: 5 }])
    for (const s of scores) expect(s.score).toBe(100)
  })

  it('returns all six dimensions with unique ranks, and is deterministic on ties', () => {
    const scores = scoreDimensions(version, answerAll(3))
    expect(scores.map((s) => s.dimension)).toEqual([...DIMENSION_ORDER])
    expect([...scores.map((s) => s.rank)].sort()).toEqual([1, 2, 3, 4, 5, 6])
    expect(topDimensions(scores)).toEqual(['analytical', 'creative', 'social'])
  })

  it('handles an assessment with no questions', () => {
    const scores = scoreDimensions({ questions: [], options: AGREEMENT_SCALE }, [])
    for (const s of scores) expect(s.score).toBeNull()
    expect(topDimensions(scores)).toEqual([])
  })
})

describe('missingRequired', () => {
  it('lists required questions without an answer and skips optional ones', () => {
    const questions: AssessmentQuestion[] = [
      { id: 'a', text: 'a', required: true, links: [] },
      { id: 'b', text: 'b', required: false, links: [] },
      { id: 'c', text: 'c', required: true, links: [] },
    ]
    expect(missingRequired(questions, [{ questionId: 'a', value: 3 }]).map((q) => q.id)).toEqual(['c'])
    expect(missingRequired(questions, [])).toHaveLength(2)
  })
})

describe('career matching', () => {
  it('suggests analytical careers for an analytical profile', () => {
    const result = computeResult(version, leaning('analytical'), CAREERS)
    const ids = result.careerMatches.map((m) => m.careerId)
    expect(ids).toContain('c-software-engineer')
    expect(ids).not.toContain('c-nurse')
    expect(result.careerMatches[0]?.drivers[0]).toBe('analytical')
  })

  it('gives different suggestions for a different profile', () => {
    const a = computeResult(version, leaning('analytical'), CAREERS).careerMatches.map((m) => m.careerId)
    const b = computeResult(version, leaning('social'), CAREERS).careerMatches.map((m) => m.careerId)
    expect(a).not.toEqual(b)
    expect(b).toContain('c-career-counselor')
  })

  it('keeps matches sorted, capped at four, and above the threshold', () => {
    const matches = matchCareers(scoreDimensions(version, answerAll(5)), CAREERS)
    expect(matches).toHaveLength(4)
    for (const m of matches) expect(m.match).toBe(100)
    expect(matchCareers(scoreDimensions(version, answerAll(1)), CAREERS)).toEqual([])
  })

  it('computes agreement as the weighted mean of the named dimensions', () => {
    const scores = scoreDimensions(version, leaning('organizational'))
    const accountant = CAREERS.find((c) => c.id === 'c-accountant')
    if (!accountant) throw new Error('missing fixture')
    const org = scoreOf(scores, 'organizational') ?? 0
    const ana = scoreOf(scores, 'analytical') ?? 0
    expect(matchCareer(scores, accountant)?.match).toBe(Math.round((3 * org + 2 * ana) / 5))
  })

  it('returns null when none of the dimensions a career names were measured', () => {
    const scores = scoreDimensions({ questions: [], options: AGREEMENT_SCALE }, [])
    const career = CAREERS[0]
    if (!career) throw new Error('missing fixture')
    expect(matchCareer(scores, career)).toBeNull()
  })

  it('reports how many questions were answered', () => {
    const result = computeResult(version, answerAll(4).slice(0, 7), CAREERS)
    expect(result.answeredCount).toBe(7)
    expect(result.questionCount).toBe(12)
  })
})
