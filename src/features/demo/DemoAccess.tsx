import { ArrowLeft, ArrowRight, PlayCircle, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DEMO_USER, ROLES, ROLE_HOME } from '@/app/session'
import { Brand } from '@/components/brand'
import { Avatar, Button, ConfirmDialog } from '@/components/ui'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { userById } from '@/store/selectors'
import { useSettings } from '@/store/settings'

/** Demo access: pick a role, no password. Switching never clears the data. */
export function DemoAccess() {
  const { t, tx, lang, dir } = useI18n()
  const navigate = useNavigate()
  const db = useDb((s) => s.db)
  const resetDemo = useDb((s) => s.resetDemo)
  const { setRole, setTourStep, setLang, toast } = useSettings()
  const [confirmReset, setConfirmReset] = useState(false)
  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight

  const startTour = () => {
    setRole('beneficiary')
    setTourStep(0)
    navigate(ROLE_HOME.beneficiary)
  }

  return (
    <div className="min-h-dvh bg-ground">
      <header className="mx-auto flex max-w-[1080px] items-center justify-between gap-4 px-5 pt-5 sm:px-8 sm:pt-7">
        <Link to="/" className="rounded-md" aria-label={t.common.backToSite}>
          <Brand />
        </Link>
        <button
          type="button"
          lang={lang === 'ar' ? 'en' : 'ar'}
          onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
          className="inline-flex min-h-11 items-center rounded-md px-3 text-muted hover:bg-active hover:text-ink"
        >
          {t.common.otherLanguage}
        </button>
      </header>

      <main className="page-in mx-auto max-w-[1080px] px-5 pt-10 pb-20 sm:px-8 sm:pt-16">
        <h1 className="max-w-[20ch] text-[clamp(30px,4vw,48px)] leading-tight font-bold tracking-tight">{t.demo.title}</h1>
        <p className="mt-3 max-w-[60ch] text-[17px] text-muted">{t.demo.lead}</p>

        <ul className="mt-9 overflow-hidden rounded-card border border-line bg-surface">
          {ROLES.map((role, i) => {
            const user = userById(db, DEMO_USER[role])
            return (
              <li key={role} className={i > 0 ? 'border-t border-rule' : undefined}>
                <Link
                  to={ROLE_HOME[role]}
                  onClick={() => setRole(role)}
                  className="group grid w-full items-center gap-x-6 gap-y-2 px-5 py-5 text-start transition-colors hover:bg-raised sm:grid-cols-[220px_minmax(0,1fr)_auto] sm:px-7 sm:py-6"
                >
                  <span className="flex items-center gap-3">
                    {user ? <Avatar user={user} size={44} /> : null}
                    <span className="leading-tight">
                      <span className="block text-[19px] font-semibold">{t.enums.role[role]}</span>
                      <span className="block text-[13px] text-muted">{tx(user?.name)}</span>
                    </span>
                  </span>
                  <span className="text-muted">{t.demo.roleBody[role]}</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-teal">
                    {t.demo.enter}
                    <Arrow size={17} aria-hidden="true" className="transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>

        <div className="mt-6 grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <section className="rounded-card bg-navy p-6 text-white sm:p-7">
            <h2 className="text-[22px] font-semibold">{t.tour.start}</h2>
            <p className="mt-2 max-w-[52ch] text-white/80">{t.demo.tourBody}</p>
            <Button
              size="lg"
              className="mt-5 bg-teal-bright text-navy hover:bg-white"
              icon={<PlayCircle size={20} aria-hidden="true" />}
              onClick={startTour}
            >
              {t.demo.tourCta}
            </Button>
          </section>
          <section className="rounded-card border border-line bg-surface p-6 sm:p-7">
            <h2 className="text-[17px] font-semibold">{t.demo.aboutTitle}</h2>
            <p className="mt-2 text-muted">{t.demo.aboutBody}</p>
            <Button className="mt-4" icon={<RotateCcw size={16} aria-hidden="true" />} onClick={() => setConfirmReset(true)}>
              {t.demo.reset}
            </Button>
          </section>
        </div>
      </main>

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
          toast(t.demo.resetDone)
        }}
      />
    </div>
  )
}
