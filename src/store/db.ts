import { create } from 'zustand'
import type { DemoDatabase, ID } from '@/domain/types'
import { LocalStorageRepository, loadOrSeed } from '@/data/repository'
import { createSeedDatabase } from '@/data/seed'
import * as A from './actions'

const repository = new LocalStorageRepository()

interface DbState {
  db: DemoDatabase
  resetDemo: () => void
  saveProfile: (userId: ID, patch: Parameters<typeof A.saveProfile>[2]) => void
  updateUser: (userId: ID, patch: Parameters<typeof A.updateUser>[2]) => void
  startAttempt: (assessmentId: ID, beneficiaryId: ID) => ID | null
  answerQuestion: (attemptId: ID, questionId: ID, value: number) => void
  submitAttempt: (attemptId: ID) => boolean
  shareAttempt: (attemptId: ID) => void
  markAttemptReviewed: (attemptId: ID) => void
  saveRecommendation: (input: A.RecommendationInput) => void
  deleteRecommendation: (id: ID) => void
  markRecommendationsSeen: (beneficiaryId: ID) => void
  addNote: (beneficiaryId: ID, counselorId: ID, text: string) => void
  saveGoal: (input: A.GoalInput) => void
  deleteGoal: (id: ID) => void
  toggleTask: (goalId: ID, taskId: ID) => void
  bookSession: (input: A.SessionInput) => void
  cancelSession: (id: ID) => void
  createAssessment: (input: Parameters<typeof A.createAssessment>[1]) => ID
  updateAssessmentMeta: (id: ID, patch: Parameters<typeof A.updateAssessmentMeta>[2]) => void
  /** Both return true when the edit opened a new version. */
  saveQuestion: (assessmentId: ID, input: A.QuestionInput) => boolean
  deleteQuestion: (assessmentId: ID, questionId: ID) => boolean
  updateScaleLabels: (assessmentId: ID, labels: Parameters<typeof A.updateScaleLabels>[2]) => void
}

export const useDb = create<DbState>((set, get) => {
  const apply = (fn: (db: DemoDatabase, ctx: A.Ctx) => DemoDatabase) =>
    set((state) => ({ db: fn(state.db, A.liveCtx()) }))

  return {
    db: loadOrSeed(repository),
    resetDemo: () => set({ db: createSeedDatabase() }),
    saveProfile: (userId, patch) => apply((db, ctx) => A.saveProfile(db, userId, patch, ctx)),
    updateUser: (userId, patch) => apply((db) => A.updateUser(db, userId, patch)),
    startAttempt: (assessmentId, beneficiaryId) => {
      const result = A.startAttempt(get().db, assessmentId, beneficiaryId, A.liveCtx())
      set({ db: result.db })
      return result.attemptId
    },
    answerQuestion: (attemptId, questionId, value) =>
      apply((db) => A.answerQuestion(db, attemptId, questionId, value)),
    submitAttempt: (attemptId) => {
      const result = A.submitAttempt(get().db, attemptId, A.liveCtx())
      set({ db: result.db })
      return result.ok
    },
    shareAttempt: (attemptId) => apply((db, ctx) => A.shareAttempt(db, attemptId, ctx)),
    markAttemptReviewed: (attemptId) => apply((db, ctx) => A.markAttemptReviewed(db, attemptId, ctx)),
    saveRecommendation: (input) => apply((db, ctx) => A.saveRecommendation(db, input, ctx)),
    deleteRecommendation: (id) => apply((db) => A.deleteRecommendation(db, id)),
    markRecommendationsSeen: (beneficiaryId) =>
      apply((db, ctx) => A.markRecommendationsSeen(db, beneficiaryId, ctx)),
    addNote: (beneficiaryId, counselorId, text) =>
      apply((db, ctx) => A.addNote(db, beneficiaryId, counselorId, text, ctx)),
    saveGoal: (input) => apply((db, ctx) => A.saveGoal(db, input, ctx)),
    deleteGoal: (id) => apply((db) => A.deleteGoal(db, id)),
    toggleTask: (goalId, taskId) => apply((db, ctx) => A.toggleTask(db, goalId, taskId, ctx)),
    bookSession: (input) => apply((db, ctx) => A.bookSession(db, input, ctx)),
    cancelSession: (id) => apply((db) => A.cancelSession(db, id)),
    createAssessment: (input) => {
      const result = A.createAssessment(get().db, input, A.liveCtx())
      set({ db: result.db })
      return result.assessmentId
    },
    updateAssessmentMeta: (id, patch) => apply((db, ctx) => A.updateAssessmentMeta(db, id, patch, ctx)),
    saveQuestion: (assessmentId, input) => {
      const result = A.saveQuestion(get().db, assessmentId, input, A.liveCtx())
      set({ db: result.db })
      return result.forked
    },
    deleteQuestion: (assessmentId, questionId) => {
      const result = A.deleteQuestion(get().db, assessmentId, questionId, A.liveCtx())
      set({ db: result.db })
      return result.forked
    },
    updateScaleLabels: (assessmentId, labels) => apply((db, ctx) => A.updateScaleLabels(db, assessmentId, labels, ctx)),
  }
})

// Persist every change. The repository is the only place that touches storage.
useDb.subscribe((state, previous) => {
  if (state.db !== previous.db) repository.save(state.db)
})
