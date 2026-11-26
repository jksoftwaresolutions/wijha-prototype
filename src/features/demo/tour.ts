import type { DemoDatabase, Role } from '@/domain/types'
import { DEMO_BENEFICIARY_ID } from '@/data/seed'
import { profileOf } from '@/store/selectors'

export interface TourStep {
  role: Role
  /** Where "Take me there" goes. A function when it depends on the data. */
  path: (db: DemoDatabase) => string
  /** `data-tour` value of the element to highlight on that page. */
  target?: string
  /** True once the client has actually done the step. */
  done: (db: DemoDatabase, pathname: string) => boolean
}

const demoAttempts = (db: DemoDatabase) => db.attempts.filter((a) => a.beneficiaryId === DEMO_BENEFICIARY_ID)

/** The eleven steps of "try the whole journey". Copy lives in the dictionaries. */
export const TOUR_STEPS: TourStep[] = [
  {
    role: 'beneficiary',
    path: () => '/app/beneficiary',
    target: 'role-switcher',
    done: (_db, path) => path.startsWith('/app/beneficiary'),
  },
  {
    role: 'beneficiary',
    path: () => '/app/beneficiary/onboarding',
    target: 'onboarding',
    done: (db) => !!profileOf(db, DEMO_BENEFICIARY_ID)?.onboarded,
  },
  {
    role: 'beneficiary',
    path: () => '/app/beneficiary/assessments',
    target: 'assessment-as-interests',
    done: (db) => demoAttempts(db).length > 0,
  },
  {
    role: 'beneficiary',
    path: (db) => {
      const done = demoAttempts(db).find((a) => a.status === 'completed')
      return done ? `/app/beneficiary/reports/${done.id}` : '/app/beneficiary/assessments'
    },
    target: 'share-result',
    done: (db) => demoAttempts(db).some((a) => !!a.sharedWithCounselorAt),
  },
  {
    role: 'counselor',
    path: () => '/app/counselor',
    target: 'role-switcher',
    done: (_db, path) => path.startsWith('/app/counselor'),
  },
  {
    role: 'counselor',
    path: () => '/app/counselor',
    target: `case-${DEMO_BENEFICIARY_ID}`,
    done: (_db, path) => path === `/app/counselor/beneficiaries/${DEMO_BENEFICIARY_ID}`,
  },
  {
    role: 'counselor',
    path: () => `/app/counselor/beneficiaries/${DEMO_BENEFICIARY_ID}`,
    target: 'counselor-actions',
    done: (db) =>
      db.recommendations.some((r) => r.beneficiaryId === DEMO_BENEFICIARY_ID) &&
      db.goals.some((g) => g.beneficiaryId === DEMO_BENEFICIARY_ID),
  },
  {
    role: 'beneficiary',
    path: () => '/app/beneficiary',
    target: 'role-switcher',
    done: (_db, path) => path.startsWith('/app/beneficiary'),
  },
  {
    role: 'beneficiary',
    path: () => '/app/beneficiary/plan',
    target: 'plan-roadmap',
    done: (db) => db.goals.some((g) => g.beneficiaryId === DEMO_BENEFICIARY_ID && g.tasks.some((t) => t.done)),
  },
  {
    role: 'admin',
    path: () => '/app/admin',
    target: 'role-switcher',
    done: (_db, path) => path.startsWith('/app/admin'),
  },
  {
    role: 'admin',
    path: () => '/app/admin/assessments/as-interests',
    target: 'question-list',
    done: (db) => db.assessmentVersions.filter((v) => v.assessmentId === 'as-interests').length > 1,
  },
]
