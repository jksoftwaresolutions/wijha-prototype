import { ArrowUpLeft, ArrowUpRight, Pause, Play } from 'lucide-react'
import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Brand, BrandMark } from '@/components/brand'
import { DimensionBars, ProfileHexagon } from '@/components/charts'
import { cn } from '@/components/ui'
import { AGREEMENT_SCALE, CAREERS, DIMENSIONS, INTEREST_QUESTIONS } from '@/data/catalog'
import { DIMENSION_ORDER, computeResult } from '@/domain/scoring'
import type { AssessmentQuestion, DimensionKey } from '@/domain/types'
import { useI18n } from '@/i18n'
import { useSettings } from '@/store/settings'

const ProfileScene = lazy(() => import('./ProfileScene'))

/** Fades a block up once as it enters the viewport. Content is never hidden without script. */
function Reveal({ children, className, delay = 0, as: Tag = 'div' }: { children: ReactNode; className?: string; delay?: number; as?: 'div' | 'li' | 'p' | 'h2' }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return
    el.dataset.reveal = 'pending'
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          el.dataset.reveal = 'in'
          observer.disconnect()
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const props = { ref: ref as never, className: cn('reveal', className), style: { transitionDelay: `${delay}ms` } }
  return <Tag {...props}>{children}</Tag>
}

/** One question per dimension: the smallest assessment the engine can score. */
const MINI_QUESTIONS: AssessmentQuestion[] = DIMENSION_ORDER.map((dimension) => {
  const source = INTEREST_QUESTIONS.find((q) => q.links.length === 1 && q.links[0]?.dimension === dimension)
  return { id: `mini-${dimension}`, text: source?.text ?? '', links: [{ dimension, weight: 1 }], required: true }
})
const MINI_VERSION = { questions: MINI_QUESTIONS, options: AGREEMENT_SCALE }
const SAMPLE_ANSWERS = [5, 3, 2, 3, 4, 2, 5, 2, 3, 2, 5, 3]

/** The audiences as one sentence, one lit at a time. Pauses off screen, on hover and on focus. */
function AudienceSentence() {
  const { t } = useI18n()
  const ref = useRef<HTMLParagraphElement>(null)
  const [lit, setLit] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = t.landing.audiences.length

  useEffect(() => {
    const el = ref.current
    if (!el || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let timer: number | undefined
    const observer = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer)
      if (entry?.isIntersecting) timer = window.setInterval(() => setLit((i) => (i + 1) % count), 2000)
    })
    observer.observe(el)
    return () => {
      observer.disconnect()
      window.clearInterval(timer)
    }
  }, [count, paused])

  return (
    <p
      ref={ref}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      className="mt-5 max-w-[30ch] text-[clamp(24px,2.5vw,36px)] leading-[1.45] font-semibold sm:max-w-[44ch]"
    >
      {t.landing.audiences.map((name, i) => (
        <span key={name} className={cn('transition-colors duration-500', i === lit ? 'text-ink' : 'text-[#6f7a90]')}>
          {name}
          {i < count - 1 ? t.common.comma : '.'}
        </span>
      ))}
    </p>
  )
}

export function Landing() {
  const { t, lang, dir, tx } = useI18n()
  const navigate = useNavigate()
  const { setLang, setRole, setTourStep } = useSettings()
  const Arrow = dir === 'rtl' ? ArrowUpLeft : ArrowUpRight

  const [answers, setAnswers] = useState<Record<DimensionKey, number>>({
    analytical: 5,
    creative: 3,
    social: 2,
    practical: 3,
    organizational: 4,
    enterprising: 2,
  })
  const [webgl, setWebgl] = useState(true)
  const [rotating, setRotating] = useState(true)

  // The same engine the app uses, run on the six sliders.
  const live = useMemo(
    () =>
      computeResult(
        MINI_VERSION,
        DIMENSION_ORDER.map((d) => ({ questionId: `mini-${d}`, value: answers[d] })),
        CAREERS,
      ),
    [answers],
  )
  const liveScores = useMemo(
    () => Object.fromEntries(live.scores.map((s) => [s.dimension, s.score ?? 0])) as Record<DimensionKey, number>,
    [live],
  )

  // The report fragment is a real result computed from sample answers.
  const sample = useMemo(
    () =>
      computeResult(
        { questions: INTEREST_QUESTIONS, options: AGREEMENT_SCALE },
        INTEREST_QUESTIONS.map((q, i) => ({ questionId: q.id, value: SAMPLE_ANSWERS[i] ?? 3 })),
        CAREERS,
      ),
    [],
  )

  const startTour = () => {
    setRole('beneficiary')
    setTourStep(0)
    navigate('/app/beneficiary')
  }

  return (
    <div className="landing bg-ground text-ink">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-navy"
      >
        {t.common.skipToContent}
      </a>

      {/* ---------- Hero: words on a navy field, the name cropped by the fold ---------- */}
      <header className="relative flex min-h-[100svh] flex-col overflow-hidden bg-navy text-white">
        <nav aria-label={t.nav.primary} className="relative z-10 flex items-center justify-between gap-4 px-5 pt-5 sm:px-8 sm:pt-7">
          <Link to="/" aria-label={t.common.brand} className="rounded-md">
            <Brand onDark />
          </Link>
          <div className="flex items-center gap-1 text-[15px] sm:gap-2">
            <a href="#how" className="hidden min-h-11 items-center rounded-md px-3 text-white/85 hover:text-white md:inline-flex">
              {t.landing.navHow}
            </a>
            <a href="#try" className="hidden min-h-11 items-center rounded-md px-3 text-white/85 hover:text-white md:inline-flex">
              {t.landing.navTry}
            </a>
            <a href="#report" className="hidden min-h-11 items-center rounded-md px-3 text-white/85 hover:text-white md:inline-flex">
              {t.landing.navReport}
            </a>
            <button
              type="button"
              lang={lang === 'ar' ? 'en' : 'ar'}
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="inline-flex min-h-11 items-center rounded-md px-3 text-white/85 hover:text-white"
            >
              {t.common.otherLanguage}
            </button>
            <Link to="/demo" className="inline-flex min-h-11 items-center rounded-control bg-white px-4 font-medium text-navy transition-colors hover:bg-teal-soft">
              {t.landing.navDemo}
            </Link>
          </div>
        </nav>

        <div id="content" className="relative z-10 px-5 pt-[9svh] sm:px-8 sm:pt-[11svh]">
          <h1 className="hero-rise max-w-[16ch] text-[clamp(38px,5.6vw,84px)] leading-[1.12] font-bold tracking-tight">{t.landing.h1}</h1>
          <p className="hero-rise mt-6 max-w-[46ch] text-[clamp(17px,1.5vw,21px)] leading-relaxed text-white/85" style={{ animationDelay: '90ms' }}>
            {t.landing.sub}
          </p>
          <div className="hero-rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: '180ms' }}>
            <Link
              to="/app/beneficiary"
              onClick={() => setRole('beneficiary')}
              className="inline-flex min-h-13 items-center rounded-control bg-teal-bright px-7 text-[17px] font-semibold text-navy transition-[background-color,transform] hover:bg-white active:scale-[0.98]"
            >
              {t.landing.ctaStart}
            </Link>
            <Link
              to="/demo"
              className="inline-flex min-h-13 items-center rounded-control bg-white/12 px-7 text-[17px] font-semibold text-white transition-[background-color,transform] hover:bg-white/20 active:scale-[0.98]"
            >
              {t.landing.ctaExplore}
            </Link>
          </div>
          <p className="hero-rise mt-5 text-[14px] text-white/70" style={{ animationDelay: '240ms' }}>
            {t.landing.demoNote}
          </p>
        </div>

        <p aria-hidden="true" className="hero-word pointer-events-none mt-auto select-none px-2 text-teal-bright" lang={lang}>
          {t.landing.word}
        </p>
      </header>

      <main>
        {/* ---------- How it works: an itinerary on a slip ---------- */}
        <section id="how" className="px-5 py-[clamp(80px,9vw,132px)] sm:px-8">
          <div className="mx-auto grid max-w-[1320px] gap-x-12 gap-y-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Reveal as="h2" className="max-w-[14ch] text-[clamp(34px,4.4vw,64px)] leading-[1.15] font-bold tracking-tight">
                {t.landing.howTitle}
              </Reveal>
              <Reveal as="p" delay={80} className="mt-6 max-w-[40ch] text-[18px] leading-relaxed text-muted">
                {t.landing.howBody}
              </Reveal>
            </div>
            <Reveal delay={140} className="lg:col-span-5 lg:col-start-8">
              <div className="slip bg-surface px-6 pt-7 pb-12 text-[16px] sm:px-8" data-ui>
                {t.landing.slip.map((group) => (
                  <div key={group.heading} className="mb-6 last:mb-0">
                    <h3 className="font-bold">{group.heading}</h3>
                    <ul className="mt-2 flex flex-col gap-1.5">
                      {group.rows.map((row) => (
                        <li key={row.what} className="flex items-baseline gap-2">
                          <span>{row.what}</span>
                          <span aria-hidden="true" className="slip-dots min-w-6 flex-1" />
                          <span className="num flex-none text-muted">{row.time}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <p className="-mx-6 mt-7 flex min-h-12 items-center justify-between gap-4 bg-navy px-6 py-2.5 font-semibold text-white sm:-mx-8 sm:px-8">
                  <span>{t.landing.slipTotal}</span>
                  <span className="num flex-none">{t.landing.slipTotalTime}</span>
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ---------- Try it: the engine, live, in three dimensions ---------- */}
        <section id="try" className="bg-navy px-5 py-[clamp(88px,11vw,160px)] text-white sm:px-8">
          <div className="mx-auto grid max-w-[1320px] items-center gap-x-12 gap-y-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Reveal as="h2" className="max-w-[13ch] text-[clamp(34px,4.4vw,64px)] leading-[1.15] font-bold tracking-tight">
                {t.landing.tryTitle}
              </Reveal>
              <Reveal as="p" delay={80} className="mt-5 max-w-[40ch] text-[18px] leading-relaxed text-white/80">
                {t.landing.tryBody}
              </Reveal>

              <Reveal delay={140} className="mt-8 flex flex-col gap-4">
                {DIMENSION_ORDER.map((dimension) => {
                  const question = MINI_QUESTIONS.find((q) => q.id === `mini-${dimension}`)
                  return (
                    <label key={dimension} className="block">
                      <span className="flex items-baseline justify-between gap-4 text-[15px]">
                        <span>{tx(question?.text)}</span>
                        <span className="num flex-none font-semibold text-teal-bright">{liveScores[dimension]}</span>
                      </span>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={1}
                        value={answers[dimension]}
                        aria-valuetext={tx(AGREEMENT_SCALE.find((o) => o.value === answers[dimension])?.label)}
                        onChange={(e) => setAnswers({ ...answers, [dimension]: Number(e.target.value) })}
                        className="live-range mt-2 w-full"
                      />
                    </label>
                  )
                })}
              </Reveal>
            </div>

            <div className="lg:col-span-7">
              <div className="mx-auto aspect-[5/4] w-full max-w-[720px]">
                {webgl ? (
                  <Suspense fallback={null}>
                    <ProfileScene scores={liveScores} label={t.landing.sceneLabel} rotating={rotating} onUnavailable={() => setWebgl(false)} />
                  </Suspense>
                ) : (
                  <div className="chart-ltr mx-auto flex h-full max-w-[420px] items-center rounded-card bg-surface p-4">
                    <ProfileHexagon scores={live.scores} size={220} title={t.landing.sceneLabel} />
                  </div>
                )}
              </div>
              <div className="mt-2 grid gap-x-8 gap-y-4 sm:grid-cols-[auto_minmax(0,1fr)]" aria-live="polite">
                <div>
                  <p className="text-[14px] text-white/70">{t.landing.tryTop}</p>
                  <p className="mt-1 text-[22px] font-semibold">
                    {live.topDimensions
                      .slice(0, 2)
                      .map((d) => DIMENSIONS[d].short[lang])
                      .join(t.landing.and)}
                  </p>
                </div>
                <div>
                  <p className="text-[14px] text-white/70">{t.landing.tryCareers}</p>
                  <p className="mt-1 text-[22px] font-semibold">
                    {live.careerMatches.length > 0
                      ? live.careerMatches
                          .slice(0, 3)
                          .map((m) => CAREERS.find((c) => c.id === m.careerId)?.title[lang])
                          .join(t.common.comma)
                      : t.landing.tryNone}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                <p className="text-[14px] text-white/70">{t.landing.tryNote}</p>
                {webgl ? (
                  <button
                    type="button"
                    aria-pressed={!rotating}
                    onClick={() => setRotating((value) => !value)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-control px-3 text-[14px] text-white/85 hover:bg-white/10 hover:text-white"
                  >
                    {rotating ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                    {rotating ? t.landing.pauseRotation : t.landing.resumeRotation}
                  </button>
                ) : null}
              </div>
              {webgl ? <p className="mt-1 text-[13px] text-white/60">{t.landing.sceneKeys}</p> : null}
            </div>
          </div>
        </section>

        {/* ---------- Services: a line-up at one size ---------- */}
        <section id="services" className="px-5 py-[clamp(88px,12vw,180px)] sm:px-8">
          <div className="mx-auto max-w-[1320px]">
            <Reveal as="h2" className="max-w-[18ch] text-[clamp(34px,4.4vw,64px)] leading-[1.15] font-bold tracking-tight">
              {t.landing.servicesTitle}
            </Reveal>
            <div className="mt-12 grid gap-x-16 gap-y-14 lg:grid-cols-2">
              {t.landing.services.map((group, g) => (
                <Reveal key={group.heading} delay={g * 90}>
                  <h3 className="text-[clamp(20px,1.9vw,26px)] font-bold text-teal">{group.heading}</h3>
                  <ul className="mt-5 flex flex-col">
                    {group.items.map((item) => (
                      <li key={item.name} className="grid gap-x-8 gap-y-1 py-3 sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                        <span className="text-[clamp(18px,1.55vw,22px)] font-semibold">{item.name}</span>
                        <span className="text-[17px] text-muted">{item.body}</span>
                      </li>
                    ))}
                  </ul>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- The report: a real fragment of the product ---------- */}
        <section id="report" className="bg-teal-soft px-5 py-[clamp(88px,11vw,160px)] sm:px-8">
          <div className="mx-auto grid max-w-[1320px] items-start gap-x-12 gap-y-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Reveal as="h2" className="max-w-[12ch] text-[clamp(34px,4.4vw,64px)] leading-[1.15] font-bold tracking-tight">
                {t.landing.reportTitle}
              </Reveal>
              <Reveal as="p" delay={80} className="mt-5 max-w-[36ch] text-[18px] leading-relaxed text-teal-ink">
                {t.landing.reportBody}
              </Reveal>
              <Reveal delay={140}>
                <ul className="mt-7 flex flex-col gap-2.5 text-[17px]">
                  {t.landing.reportPoints.map((point) => (
                    <li key={point} className="flex gap-3">
                      <span aria-hidden="true" className="mt-[0.62em] size-2 flex-none rounded-full bg-teal" />
                      {point}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
            <Reveal delay={120} className="lg:col-span-8">
              <div data-ui className="report-sheet overflow-hidden rounded-card bg-surface text-[15px]">
                <div className="flex items-center justify-between gap-4 px-6 pt-6 sm:px-9 sm:pt-8">
                  <span className="inline-flex items-center gap-2.5">
                    <BrandMark size={24} />
                    <span className="text-[16px] font-bold">{t.common.brand}</span>
                  </span>
                  <span className="text-[13px] text-muted">{t.report.docType}</span>
                </div>
                <div className="px-6 pt-6 sm:px-9">
                  <p className="text-[26px] leading-tight font-semibold">{t.landing.sampleName}</p>
                  <p className="text-muted">{t.landing.sampleAssessment}</p>
                </div>
                <div className="grid items-center gap-x-8 gap-y-4 px-6 py-6 sm:px-9 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
                  <div className="chart-ltr mx-auto w-full max-w-[340px]">
                    <ProfileHexagon scores={sample.scores} size={170} title={t.landing.sampleChart} />
                  </div>
                  <DimensionBars scores={sample.scores} />
                </div>
                <div className="bg-raised px-6 py-5 sm:px-9">
                  <p className="font-semibold">{t.report.careersTitle}</p>
                  <ul className="mt-2 grid gap-x-8 gap-y-2 sm:grid-cols-2">
                    {sample.careerMatches.slice(0, 4).map((m) => (
                      <li key={m.careerId} className="flex items-baseline justify-between gap-4">
                        <span>{CAREERS.find((c) => c.id === m.careerId)?.title[lang]}</span>
                        <span className="num text-muted">
                          <span className="font-semibold text-ink">{m.match}</span> /100
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ---------- What makes it different: plain sentences ---------- */}
        <section className="px-5 py-[clamp(88px,12vw,180px)] sm:px-8">
          <div className="mx-auto max-w-[1320px]">
            <Reveal as="h2" className="max-w-[18ch] text-[clamp(34px,4.4vw,64px)] leading-[1.15] font-bold tracking-tight">
              {t.landing.featuresTitle}
            </Reveal>
            <ul className="mt-12 grid gap-x-16 gap-y-10 md:grid-cols-2">
              {t.landing.features.map((feature, i) => (
                <Reveal as="li" key={feature.claim} delay={(i % 2) * 90}>
                  <p className="text-[clamp(22px,2.1vw,30px)] leading-snug font-semibold">{feature.claim}</p>
                  <p className="mt-2 max-w-[46ch] text-[17px] text-muted">{feature.proof}</p>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- Who it is for: one sentence, one name lit at a time ---------- */}
        <section className="bg-raised px-5 py-[clamp(88px,10vw,150px)] sm:px-8">
          <div className="mx-auto max-w-[1320px]">
            <h2 className="text-[clamp(20px,1.9vw,26px)] font-bold text-teal">{t.landing.audienceTitle}</h2>
            <AudienceSentence />
          </div>
        </section>

        {/* ---------- The call: the whole band is the button ---------- */}
        <section aria-label={t.landing.ctaStart}>
          <Link
            to="/app/beneficiary"
            onClick={() => setRole('beneficiary')}
            className="cta-band group relative block min-h-[52svh] w-full overflow-hidden bg-teal-bright px-5 pt-7 text-start text-navy transition-colors duration-200 hover:bg-navy hover:text-teal-bright focus-visible:bg-navy focus-visible:text-teal-bright sm:px-8 sm:pt-9"
          >
            <span className="flex items-start justify-between gap-6">
              <span className="max-w-[30ch] text-[clamp(17px,1.5vw,21px)] font-medium">{t.landing.ctaSentence}</span>
              <Arrow size={48} strokeWidth={1.6} aria-hidden="true" className="flex-none transition-transform duration-300 group-hover:-translate-y-1 max-sm:size-8" />
            </span>
            <span className="cta-word mt-auto block font-bold">{t.landing.ctaWord}</span>
          </Link>
        </section>
      </main>

      <footer className="bg-navy px-5 pt-10 pb-8 text-white sm:px-8">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-12">
          <div className="grid gap-x-12 gap-y-6 text-[15px] md:grid-cols-12">
            <div className="md:col-span-5">
              <Brand onDark />
              <p className="mt-4 max-w-[38ch] text-white/75">{t.landing.footerAbout}</p>
            </div>
            <ul className="flex flex-col gap-1 md:col-span-3">
              <li>
                <a href="#how" className="inline-flex min-h-9 items-center text-white/85 underline-offset-4 hover:text-white hover:underline">
                  {t.landing.navHow}
                </a>
              </li>
              <li>
                <a href="#try" className="inline-flex min-h-9 items-center text-white/85 underline-offset-4 hover:text-white hover:underline">
                  {t.landing.navTry}
                </a>
              </li>
              <li>
                <a href="#services" className="inline-flex min-h-9 items-center text-white/85 underline-offset-4 hover:text-white hover:underline">
                  {t.landing.navServices}
                </a>
              </li>
              <li>
                <a href="#report" className="inline-flex min-h-9 items-center text-white/85 underline-offset-4 hover:text-white hover:underline">
                  {t.landing.navReport}
                </a>
              </li>
            </ul>
            <ul className="flex flex-col gap-1 md:col-span-4">
              <li>
                <Link to="/demo" className="inline-flex min-h-9 items-center text-white/85 underline-offset-4 hover:text-white hover:underline">
                  {t.landing.ctaExplore}
                </Link>
              </li>
              <li>
                <button type="button" onClick={startTour} className="inline-flex min-h-9 items-center text-start text-white/85 underline-offset-4 hover:text-white hover:underline">
                  {t.tour.start}
                </button>
              </li>
              <li>
                <a href="#content" className="inline-flex min-h-9 items-center text-white/85 underline-offset-4 hover:text-white hover:underline">
                  {t.landing.backToTop}
                </a>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={startTour}
            className="text-start text-[clamp(34px,7.4vw,118px)] leading-[1.1] font-bold tracking-tight text-white underline-offset-[0.12em] transition-colors hover:text-teal-bright hover:underline"
          >
            {t.landing.footerLine}
          </button>

          <div className="flex flex-wrap justify-between gap-x-8 gap-y-2 text-[14px] text-white/70">
            <p>{t.landing.footerDisclaimer}</p>
            <p className="num">{t.landing.footerMeta}</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
