import { useEffect } from 'react'
import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { BeneficiaryDetail } from '@/features/counselor/BeneficiaryDetail'
import { CounselorDashboard } from '@/features/counselor/Dashboard'
import { Opportunities, Roadmap, Sessions } from '@/features/previews/Previews'
import { ReportView } from '@/features/report/ReportView'
import { useDb } from '@/store/db'

/** Opening a shared report is what marks it as reviewed. */
function Report() {
  const { attemptId = '' } = useParams()
  const attempt = useDb((s) => s.db.attempts.find((a) => a.id === attemptId))
  const markReviewed = useDb((s) => s.markAttemptReviewed)
  useEffect(() => {
    markReviewed(attemptId)
  }, [attemptId, markReviewed])

  // A counselor only reads results the beneficiary chose to share.
  if (attempt && !attempt.sharedWithCounselorAt) return <Navigate to="/app/counselor" replace />
  return (
    <ReportView
      attemptId={attemptId}
      viewer="counselor"
      backTo={attempt ? `/app/counselor/beneficiaries/${attempt.beneficiaryId}` : '/app/counselor'}
    />
  )
}

export function CounselorRoutes() {
  return (
    <Routes>
      <Route index element={<CounselorDashboard />} />
      <Route path="beneficiaries/:id" element={<BeneficiaryDetail />} />
      <Route path="reports/:attemptId" element={<Report />} />
      <Route path="sessions" element={<Sessions role="counselor" />} />
      <Route path="opportunities" element={<Opportunities role="counselor" />} />
      <Route path="roadmap" element={<Roadmap />} />
      <Route path="*" element={<Navigate to="/app/counselor" replace />} />
    </Routes>
  )
}
