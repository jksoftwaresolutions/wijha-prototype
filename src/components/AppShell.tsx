import * as Dialog from '@radix-ui/react-dialog'
import {
  BookOpen,
  Bot,
  Briefcase,
  CalendarDays,
  ClipboardList,
  Compass,
  Languages,
  LayoutDashboard,
  Lightbulb,
  Map,
  Menu,
  Palette,
  PlayCircle,
  RotateCcw,
  Route,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { DEMO_USER, ROLES, ROLE_HOME, roleFromPath } from '@/app/session'
import type { Role } from '@/domain/types'
import { TourPanel } from '@/features/demo/TourPanel'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { userById } from '@/store/selectors'
import { useSettings } from '@/store/settings'
import { Brand } from './brand'
import { Avatar, ConfirmDialog, IconButton, Segmented, cn } from './ui'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  count?: number
  future?: boolean
}

function useNav(role: Role): { main: NavItem[]; more: NavItem[] } {
  const { t } = useI18n()
  const db = useDb((s) => s.db)
  const base = ROLE_HOME[role]

  if (role === 'beneficiary') {
    const unseen = db.recommendations.filter((r) => r.beneficiaryId === DEMO_USER.beneficiary && !r.seenAt).length
    return {
      main: [
        { to: base, label: t.nav.dashboard, icon: LayoutDashboard, end: true },
        { to: `${base}/assessments`, label: t.nav.assessments, icon: ClipboardList },
        { to: `${base}/plan`, label: t.nav.plan, icon: Route },
        { to: `${base}/recommendations`, label: t.nav.recommendations, icon: Lightbulb, count: unseen },
        { to: `${base}/profile`, label: t.nav.profile, icon: UserRound },
      ],
      more: [
        { to: `${base}/sessions`, label: t.nav.sessions, icon: CalendarDays },
        { to: `${base}/opportunities`, label: t.nav.opportunities, icon: Briefcase },
        { to: `${base}/assistant`, label: t.nav.assistant, icon: Bot, future: true },
        { to: `${base}/roadmap`, label: t.nav.roadmap, icon: Map },
      ],
    }
  }
  if (role === 'counselor') {
    const toReview = db.attempts.filter((a) => {
      if (!a.sharedWithCounselorAt || a.reviewedByCounselorAt) return false
      return db.beneficiaryProfiles.some((p) => p.userId === a.beneficiaryId && p.counselorId === DEMO_USER.counselor)
    }).length
    return {
      main: [
        { to: base, label: t.nav.caseload, icon: Users, end: true, count: toReview },
        { to: `${base}/sessions`, label: t.nav.sessions, icon: CalendarDays },
      ],
      more: [
        { to: `${base}/opportunities`, label: t.nav.opportunities, icon: Briefcase },
        { to: `${base}/roadmap`, label: t.nav.roadmap, icon: Map },
      ],
    }
  }
  return {
    main: [
      { to: base, label: t.nav.overview, icon: LayoutDashboard, end: true },
      { to: `${base}/assessments`, label: t.nav.assessmentAdmin, icon: ClipboardList },
      { to: `${base}/users`, label: t.nav.users, icon: Users },
      { to: `${base}/content`, label: t.nav.content, icon: BookOpen },
    ],
    more: [
      { to: `${base}/design-system`, label: t.nav.designSystem, icon: Palette },
      { to: `${base}/roadmap`, label: t.nav.roadmap, icon: Map },
    ],
  }
}

function NavList({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const { t } = useI18n()
  return (
    <ul className="flex flex-col gap-0.5">
      {items.map((item) => (
        <li key={item.to}>
          <NavLink
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex min-h-9 items-center gap-2.5 rounded-control px-2.5 text-[14px] transition-colors max-lg:min-h-11',
                isActive ? 'bg-active font-medium text-ink' : 'text-muted hover:bg-active/60 hover:text-ink',
              )
            }
          >
            <item.icon size={17} strokeWidth={1.6} aria-hidden="true" className="flex-none" />
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {item.count ? (
              <span className="num inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-negative px-1.5 text-[11px] font-semibold text-white">
                {item.count}
              </span>
            ) : null}
            {item.future ? <span className="text-[11px] text-faint">{t.common.soon}</span> : null}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

function SidebarBody({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const { t, lang } = useI18n()
  const navigate = useNavigate()
  const db = useDb((s) => s.db)
  const resetDemo = useDb((s) => s.resetDemo)
  const { setLang, setRole, setTourStep, toast } = useSettings()
  const tourStep = useSettings((s) => s.tourStep)
  const nav = useNav(role)
  const user = userById(db, DEMO_USER[role])
  const [confirmReset, setConfirmReset] = useState(false)

  const switchRole = (next: Role) => {
    setRole(next)
    navigate(ROLE_HOME[next])
    onNavigate?.()
  }

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pt-5">
        <Link to="/" onClick={onNavigate} aria-label={t.common.backToSite} className="inline-flex rounded-md">
          <Brand />
        </Link>
      </div>

      <div className="mt-5 px-3" data-tour="role-switcher">
        <p className="px-1 text-[12px] text-faint" id="role-switch-label">
          {t.demo.viewingAs}
        </p>
        <Segmented<Role>
          label={t.demo.viewingAs}
          value={role}
          onChange={switchRole}
          options={ROLES.map((r) => ({ value: r, label: t.enums.roleShort[r] }))}
          className="mt-1.5 w-full [&>button]:flex-1 [&>button]:px-1 max-lg:[&>button]:min-h-10"
        />
        <p className="mt-1.5 px-1 text-[12px] leading-snug text-faint">{t.demo.switchNote}</p>
      </div>

      <nav aria-label={t.nav.primary} className="mt-5 flex-1 overflow-y-auto overscroll-contain px-3 pb-4">
        <NavList items={nav.main} onNavigate={onNavigate} />
        <p className="mt-6 mb-1.5 px-2.5 text-[12px] text-faint">{t.nav.explore}</p>
        <NavList items={nav.more} onNavigate={onNavigate} />
      </nav>

      <div className="border-t border-line px-3 py-3">
        <ul className="flex flex-col gap-0.5">
          <li>
            <button
              type="button"
              onClick={() => {
                setTourStep(tourStep === null ? 0 : null)
                onNavigate?.()
              }}
              className="flex min-h-9 w-full items-center gap-2.5 rounded-control px-2.5 text-start text-[14px] text-ink hover:bg-active/60 max-lg:min-h-11"
            >
              <PlayCircle size={17} strokeWidth={1.6} aria-hidden="true" className="flex-none text-teal" />
              <span className="font-medium">{tourStep === null ? t.tour.start : t.tour.stop}</span>
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              lang={lang === 'ar' ? 'en' : 'ar'}
              className="flex min-h-9 w-full items-center gap-2.5 rounded-control px-2.5 text-start text-[14px] text-muted hover:bg-active/60 hover:text-ink max-lg:min-h-11"
            >
              <Languages size={17} strokeWidth={1.6} aria-hidden="true" className="flex-none" />
              {t.common.switchLanguage}
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex min-h-9 w-full items-center gap-2.5 rounded-control px-2.5 text-start text-[14px] text-muted hover:bg-active/60 hover:text-ink max-lg:min-h-11"
            >
              <RotateCcw size={17} strokeWidth={1.6} aria-hidden="true" className="flex-none" />
              {t.demo.reset}
            </button>
          </li>
        </ul>
        {user ? (
          <div className="mt-3 flex items-center gap-2.5 px-2.5">
            <Avatar user={user} size={32} />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[14px] font-medium">{user.name ? (typeof user.name === 'string' ? user.name : user.name[lang]) : ''}</p>
              <p className="truncate text-[12px] text-faint">{t.enums.role[role]}</p>
            </div>
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title={t.demo.resetTitle}
        description={t.demo.resetBody}
        confirmLabel={t.demo.resetConfirm}
        danger
        onConfirm={() => {
          resetDemo()
          setTourStep(null)
          setRole('beneficiary')
          navigate(ROLE_HOME.beneficiary)
          toast(t.demo.resetDone)
          onNavigate?.()
        }}
      />
    </div>
  )
}

export function AppShell() {
  const { t, dir } = useI18n()
  const { pathname } = useLocation()
  const storedRole = useSettings((s) => s.role)
  const setRole = useSettings((s) => s.setRole)
  const role = roleFromPath(pathname) ?? storedRole
  const [menuOpen, setMenuOpen] = useState(false)

  // The URL is the source of truth for the role; keep the stored one in step.
  useEffect(() => {
    if (role !== storedRole) setRole(role)
  }, [role, storedRole, setRole])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[80] focus:rounded-md focus:bg-navy focus:px-4 focus:py-2 focus:text-white"
      >
        {t.common.skipToContent}
      </a>

      {/* Desktop sidebar: on the page ground, one hairline to the canvas. */}
      <aside
        data-shell-chrome
        className="sticky top-0 hidden h-dvh border-e border-line lg:block"
        aria-label={t.nav.sidebar}
      >
        <SidebarBody role={role} />
      </aside>

      {/* Phone and tablet: a top bar, the navigation in a full-height sheet. */}
      <header
        data-shell-chrome
        className="sticky top-0 z-30 flex h-13 items-center justify-between gap-3 border-b border-line bg-ground px-4 lg:hidden"
      >
        <Link to="/" aria-label={t.common.backToSite} className="inline-flex rounded-md">
          <Brand />
        </Link>
        <div className="flex items-center gap-1">
          <span className="rounded-full bg-active px-2.5 py-1 text-[12px] font-medium">{t.enums.roleShort[role]}</span>
          <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Dialog.Trigger asChild>
              <IconButton label={t.nav.openMenu} className="size-11 text-ink">
                <Menu size={22} aria-hidden="true" />
              </IconButton>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 bg-navy-deep/45" />
              <Dialog.Content
                dir={dir}
                aria-describedby={undefined}
                className="fixed inset-y-0 start-0 z-50 w-[min(320px,88vw)] bg-ground shadow-[0_0_60px_rgb(9_21_41/0.35)]"
              >
                <Dialog.Title className="sr-only">{t.nav.sidebar}</Dialog.Title>
                <Dialog.Close asChild>
                  <IconButton label={t.common.close} className="absolute end-2 top-3 z-10 size-11">
                    <X size={20} aria-hidden="true" />
                  </IconButton>
                </Dialog.Close>
                <SidebarBody role={role} onNavigate={() => setMenuOpen(false)} />
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </header>

      <main id="main" data-shell-main className="min-w-0 px-4 pt-6 pb-28 sm:px-6 lg:px-9 lg:pt-8">
        <div key={pathname} className="page-in mx-auto max-w-[1180px]">
          <Outlet />
        </div>
      </main>

      <TourPanel />
    </div>
  )
}

/** A quiet banner used on preview modules that are not wired to real services. */
export function PreviewNotice({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <p className="mb-5 flex items-start gap-2.5 rounded-card border border-[#f0dca0] bg-warning-bg px-4 py-3 text-[13px] text-warning-ink">
      <span className="mt-0.5 flex-none">{icon ?? <Compass size={16} aria-hidden="true" />}</span>
      <span>{children}</span>
    </p>
  )
}
