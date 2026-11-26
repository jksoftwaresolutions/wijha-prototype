import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronUp, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, IconButton, cn } from '@/components/ui'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { useSettings } from '@/store/settings'
import { TOUR_STEPS } from './tour'

/** Highlights the current step's target wherever it appears on the page. */
function useTourHighlight(target: string | undefined, active: boolean) {
  const { pathname } = useLocation()
  useEffect(() => {
    if (!active || !target) return
    let current: Element | null = null
    const apply = () => {
      const next = document.querySelector(`[data-tour="${target}"]`)
      if (next === current) return
      current?.classList.remove('tour-target')
      next?.classList.add('tour-target')
      current = next
    }
    apply()
    // The target may render after a route change or a state update.
    const timer = window.setInterval(apply, 400)
    return () => {
      window.clearInterval(timer)
      current?.classList.remove('tour-target')
    }
  }, [target, active, pathname])
}

export function TourPanel() {
  const { t, dir } = useI18n()
  const step = useSettings((s) => s.tourStep)
  const setStep = useSettings((s) => s.setTourStep)
  const setRole = useSettings((s) => s.setRole)
  const db = useDb((s) => s.db)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(false)

  const active = step !== null
  const current = active ? TOUR_STEPS[step] : undefined
  useTourHighlight(current?.target, active && !collapsed)

  if (step === null || !current) return null

  const copy = t.tour.steps[step]
  const done = current.done(db, pathname)
  const isLast = step === TOUR_STEPS.length - 1
  const destination = current.path(db)
  const onTargetPage = pathname === destination
  const Forward = dir === 'rtl' ? ArrowLeft : ArrowRight
  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft

  const go = () => {
    setRole(current.role)
    navigate(destination)
  }

  return (
    <aside
      aria-label={t.tour.title}
      className="no-print fixed inset-x-3 bottom-3 z-40 rounded-xl bg-navy text-white shadow-[0_20px_50px_-12px_rgb(9_21_41/0.55)] sm:inset-x-auto sm:end-5 sm:bottom-5 sm:w-[380px]"
    >
      <div className="flex items-center gap-2 ps-4 pe-2 pt-2.5">
        <p className="min-w-0 flex-1 text-[13px] text-white/75">
          {t.tour.title} · <span className="num">{t.tour.progress(step + 1, TOUR_STEPS.length)}</span>
        </p>
        <IconButton
          label={collapsed ? t.tour.expand : t.tour.collapse}
          onClick={() => setCollapsed((v) => !v)}
          className="text-white/75 hover:bg-white/10 hover:text-white"
        >
          {collapsed ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
        </IconButton>
        <IconButton
          label={t.tour.exit}
          onClick={() => setStep(null)}
          className="text-white/75 hover:bg-white/10 hover:text-white"
        >
          <X size={18} aria-hidden="true" />
        </IconButton>
      </div>

      <div className="flex gap-1 px-4 pt-1" aria-hidden="true">
        {TOUR_STEPS.map((_, i) => (
          <span
            key={i}
            className={cn(
              'h-1 flex-1 rounded-full',
              i < step || (i === step && done) ? 'bg-teal-bright' : i === step ? 'bg-white' : 'bg-white/20',
            )}
          />
        ))}
      </div>

      {collapsed ? (
        <p className="px-4 pt-2 pb-3 text-[14px] font-medium">{copy?.title}</p>
      ) : (
        <div className="px-4 pt-3 pb-4">
          <p className="text-[13px] text-teal-bright">{t.enums.role[current.role]}</p>
          <h2 className="mt-0.5 text-[17px] font-semibold">{copy?.title}</h2>
          <p className="mt-1.5 text-[14px] text-white/80">{copy?.body}</p>

          {done ? (
            <p className="mt-3 flex items-center gap-2 text-[13px] text-teal-bright" role="status">
              <Check size={15} strokeWidth={3} aria-hidden="true" />
              {t.tour.stepDone}
            </p>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {!done && !onTargetPage ? (
              <Button size="sm" className="bg-white text-navy hover:bg-white/90" onClick={go}>
                {t.tour.takeMeThere}
              </Button>
            ) : null}
            {isLast ? (
              <Button
                size="sm"
                className={cn(done ? 'bg-teal-bright text-navy hover:bg-white' : 'border border-white/30 bg-transparent text-white hover:bg-white/10')}
                onClick={() => setStep(null)}
              >
                {t.tour.finish}
              </Button>
            ) : (
              <Button
                size="sm"
                className={cn(done ? 'bg-teal-bright text-navy hover:bg-white' : 'border border-white/30 bg-transparent text-white hover:bg-white/10')}
                iconEnd={<Forward size={15} aria-hidden="true" />}
                onClick={() => setStep(step + 1)}
              >
                {done ? t.tour.next : t.tour.skip}
              </Button>
            )}
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="ms-auto inline-flex min-h-8 items-center gap-1 rounded-md px-2 text-[13px] text-white/75 hover:bg-white/10 hover:text-white"
              >
                <Back size={14} aria-hidden="true" />
                {t.tour.back}
              </button>
            ) : null}
          </div>
        </div>
      )}
    </aside>
  )
}
