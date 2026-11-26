import { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { EmptyState, Toaster } from '@/components/ui'
import { DemoAccess } from '@/features/demo/DemoAccess'
import { Landing } from '@/features/landing/Landing'
import { dirOf, useI18n } from '@/i18n'
import { useSettings } from '@/store/settings'

// The site may be served from a sub-path (GitHub Pages serves /<repo>/).
const BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '')

// Each workspace loads on demand; the landing page ships alone.
const beneficiary = () => import('./routes.beneficiary')
const counselor = () => import('./routes.counselor')
const admin = () => import('./routes.admin')
const BeneficiaryRoutes = lazy(() => beneficiary().then((m) => ({ default: m.BeneficiaryRoutes })))
const CounselorRoutes = lazy(() => counselor().then((m) => ({ default: m.CounselorRoutes })))
const AdminRoutes = lazy(() => admin().then((m) => ({ default: m.AdminRoutes })))

/** Keeps <html lang/dir> and the page title in step with the language. */
function DocumentLanguage() {
  const { lang, t } = useI18n()
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dirOf(lang)
    document.title = t.common.documentTitle
  }, [lang, t])
  return null
}

/** Warm the three workspaces once the first page is idle, so a role switch never shows a blank frame. */
function PreloadWorkspaces() {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void beneficiary()
      void counselor()
      void admin()
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [])
  return null
}

function ScrollToHash() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

function AppIndex() {
  const role = useSettings((s) => s.role)
  return <Navigate to={`/app/${role}`} replace />
}

function NotFound() {
  const { t } = useI18n()
  return (
    <div className="mx-auto max-w-xl px-5 py-24">
      <EmptyState
        title={t.common.notFoundTitle}
        body={t.common.notFoundBody}
        action={
          <Link to="/" className="font-medium text-teal underline-offset-4 hover:underline">
            {t.common.backToSite}
          </Link>
        }
      />
    </div>
  )
}

export function App() {
  return (
    <BrowserRouter basename={BASENAME}>
      <DocumentLanguage />
      <ScrollToHash />
      <PreloadWorkspaces />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/demo" element={<DemoAccess />} />
        <Route path="/app" element={<AppShell />}>
          <Route index element={<AppIndex />} />
          <Route
            path="beneficiary/*"
            element={
              <Suspense fallback={null}>
                <BeneficiaryRoutes />
              </Suspense>
            }
          />
          <Route
            path="counselor/*"
            element={
              <Suspense fallback={null}>
                <CounselorRoutes />
              </Suspense>
            }
          />
          <Route
            path="admin/*"
            element={
              <Suspense fallback={null}>
                <AdminRoutes />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
  )
}
