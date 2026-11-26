import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { Assessments } from '@/features/beneficiary/Assessments'
import { BeneficiaryDashboard } from '@/features/beneficiary/Dashboard'
import { Onboarding } from '@/features/beneficiary/Onboarding'
import { BeneficiaryPlan } from '@/features/beneficiary/Plan'
import { Profile } from '@/features/beneficiary/Profile'
import { Recommendations } from '@/features/beneficiary/Recommendations'
import { TakeAssessment } from '@/features/beneficiary/TakeAssessment'
import { Assistant, Opportunities, Roadmap, Sessions } from '@/features/previews/Previews'
import { ReportView } from '@/features/report/ReportView'
import { useDb } from '@/store/db'
import { profileOf } from '@/store/selectors'
import { DEMO_USER } from './session'

/** A beneficiary who has not built a profile yet goes to onboarding first. */
function RequireOnboarding({ children }: { children: ReactNode }) {
  const onboarded = useDb((s) => profileOf(s.db, DEMO_USER.beneficiary)?.onboarded ?? false)
  return onboarded ? children : <Navigate to="/app/beneficiary/onboarding" replace />
}

function Report() {
  const { attemptId = '' } = useParams()
  return <ReportView attemptId={attemptId} viewer="beneficiary" backTo="/app/beneficiary/assessments" />
}

export function BeneficiaryRoutes() {
  const guard = (node: ReactNode) => <RequireOnboarding>{node}</RequireOnboarding>
  return (
    <Routes>
      <Route index element={guard(<BeneficiaryDashboard />)} />
      <Route path="onboarding" element={<Onboarding />} />
      <Route path="assessments" element={guard(<Assessments />)} />
      <Route path="assessments/:assessmentId/take" element={guard(<TakeAssessment />)} />
      <Route path="reports/:attemptId" element={guard(<Report />)} />
      <Route path="plan" element={guard(<BeneficiaryPlan />)} />
      <Route path="recommendations" element={guard(<Recommendations />)} />
      <Route path="profile" element={guard(<Profile />)} />
      <Route path="sessions" element={guard(<Sessions role="beneficiary" />)} />
      <Route path="opportunities" element={guard(<Opportunities role="beneficiary" />)} />
      <Route path="assistant" element={guard(<Assistant />)} />
      <Route path="roadmap" element={<Roadmap />} />
      <Route path="*" element={<Navigate to="/app/beneficiary" replace />} />
    </Routes>
  )
}
