import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminAssessments, AssessmentEditor } from '@/features/admin/Assessments'
import { DesignSystem } from '@/features/admin/DesignSystem'
import { AdminOverview } from '@/features/admin/Overview'
import { AdminContent, AdminUsers } from '@/features/admin/UsersContent'
import { Roadmap } from '@/features/previews/Previews'

export function AdminRoutes() {
  return (
    <Routes>
      <Route index element={<AdminOverview />} />
      <Route path="assessments" element={<AdminAssessments />} />
      <Route path="assessments/:id" element={<AssessmentEditor />} />
      <Route path="users" element={<AdminUsers />} />
      <Route path="content" element={<AdminContent />} />
      <Route path="design-system" element={<DesignSystem />} />
      <Route path="roadmap" element={<Roadmap />} />
      <Route path="*" element={<Navigate to="/app/admin" replace />} />
    </Routes>
  )
}
