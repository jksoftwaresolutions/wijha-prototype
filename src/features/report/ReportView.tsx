import { ArrowLeft, ArrowRight, Check, Printer, Send } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/brand'
import { DimensionBars, ProfileHexagon } from '@/components/charts'
import { Button, EmptyState, Pill } from '@/components/ui'
import { DIMENSIONS } from '@/data/catalog'
import { profileSpread } from '@/domain/scoring'
import type { ID } from '@/domain/types'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { profileOf, userById } from '@/store/selectors'
import { useSettings } from '@/store/settings'

/**
 * The career report. One component serves the beneficiary (who can share and
 * print it) and the counselor (who reads it), so both always see the same
 * document, rendered from the stored attempt.
 */
export function ReportView({ attemptId, viewer, backTo }: { attemptId: ID; viewer: 'beneficiary' | 'counselor'; backTo: string }) {
  const { t, tx, fmt, lang, dir } = useI18n()
  const db = useDb((s) => s.db)
  const shareAttempt = useDb((s) => s.shareAttempt)
  const toast = useSettings((s) => s.toast)
  const sharedRef = useRef<HTMLSpanElement>(null)

  const attempt = db.attempts.find((a) => a.id === attemptId)
  const result = attempt?.result
  const BackIcon = dir === 'rtl' ? ArrowRight : ArrowLeft

  if (!attempt || !result || attempt.status !== 'completed') {
    return (
      <EmptyState
        title={t.report.missingTitle}
        body={t.report.missingBody}
        action={
          <Link to={backTo} className="font-medium text-teal underline-offset-4 hover:underline">
            {t.common.back}
          </Link>
        }
      />
    )
  }

  const user = userById(db, attempt.beneficiaryId)
  const profile = profileOf(db, attempt.beneficiaryId)
  const counselor = profile ? userById(db, profile.counselorId) : undefined
  const version = db.assessmentVersions.find((v) => v.id === attempt.versionId)
  const assessment = db.assessments.find((a) => a.id === attempt.assessmentId)
  const outdated = assessment && assessment.currentVersionId !== attempt.versionId

  // An earlier run of the same assessment, drawn behind the current profile.
  const previous = db.attempts
    .filter(
      (a) =>
        a.id !== attempt.id &&
        a.beneficiaryId === attempt.beneficiaryId &&
        a.assessmentId === attempt.assessmentId &&
        a.status === 'completed' &&
        (a.completedAt ?? '') < (attempt.completedAt ?? ''),
    )
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))[0]

  const top = result.topDimensions
  const names = top.map((key) => DIMENSIONS[key].name[lang])
  const spread = profileSpread(result.scores)
  const wide = spread.highest - spread.lowest >= 35
  const ranked = [...result.scores].filter((s) => s.score !== null).sort((a, b) => a.rank - b.rank)
  const lowest = ranked[ranked.length - 1]
  const scoreOf = (key: string) => result.scores.find((s) => s.dimension === key)?.score ?? 0

  const share = () => {
    shareAttempt(attempt.id)
    // The button is replaced by a status label; keep focus on it.
    window.requestAnimationFrame(() => sharedRef.current?.focus())
    toast(t.report.sharedToast(tx(counselor?.name)))
  }

  return (
    <div className="mx-auto max-w-[900px]">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backTo}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-control px-2 text-[14px] text-muted hover:bg-active hover:text-ink"
        >
          <BackIcon size={16} aria-hidden="true" />
          {t.common.back}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Button icon={<Printer size={16} aria-hidden="true" />} onClick={() => window.print()}>
            {t.report.print}
          </Button>
          {viewer === 'beneficiary' ? (
            attempt.sharedWithCounselorAt ? (
              <span
                ref={sharedRef}
                tabIndex={-1}
                role="status"
                data-tour="share-result"
                className="inline-flex min-h-10 items-center gap-2 rounded-control bg-teal-soft px-4 font-medium text-teal-ink"
              >
                <Check size={16} strokeWidth={2.5} aria-hidden="true" />
                {t.report.sharedWith(tx(counselor?.name))}
              </span>
            ) : (
              <Button variant="primary" data-tour="share-result" icon={<Send size={16} aria-hidden="true" className="rtl:-scale-x-100" />} onClick={share}>
                {t.report.share}
              </Button>
            )
          ) : null}
        </div>
      </div>

      <article className="print-sheet rounded-card border border-line bg-surface">
        {/* Document head */}
        <header className="border-b border-rule px-6 pt-7 pb-6 sm:px-10 sm:pt-9">
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2.5">
              <BrandMark size={26} />
              <span className="text-[17px] font-bold">{t.common.brand}</span>
            </span>
            <span className="text-[13px] text-muted">{t.report.docType}</span>
          </div>
          <h1 className="mt-7 text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">{tx(user?.name)}</h1>
          <p className="mt-1 text-[17px] text-muted">{tx(attempt.titleSnapshot)}</p>
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 text-[14px] sm:grid-cols-4">
            <div>
              <dt className="text-[13px] text-muted">{t.report.date}</dt>
              <dd className="mt-0.5 font-medium">{attempt.completedAt ? fmt.date(attempt.completedAt) : '—'}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted">{t.report.category}</dt>
              <dd className="mt-0.5 font-medium">{profile ? t.enums.category[profile.category] : '—'}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted">{t.report.counselor}</dt>
              <dd className="mt-0.5 font-medium">{tx(counselor?.name) || '—'}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted">{t.report.version}</dt>
              <dd className="mt-0.5 font-medium">
                <span className="num">{t.assess.version(version?.number ?? 1)}</span> ·{' '}
                <span className="num">{t.report.answered(result.answeredCount, result.questionCount)}</span>
              </dd>
            </div>
          </dl>
          {outdated ? (
            <p className="no-print mt-5 rounded-control bg-raised px-4 py-2.5 text-[13px] text-muted">{t.report.outdated}</p>
          ) : null}
        </header>

        {/* Summary + the profile */}
        <section className="grid gap-x-10 gap-y-6 border-b border-rule px-6 py-7 sm:px-10 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)] md:items-center">
          <div>
            <h2 className="text-lg font-semibold">{t.report.summaryTitle}</h2>
            <p className="mt-2 text-[16px] leading-relaxed">
              {names.length >= 3 ? t.report.summaryLead(names[0] ?? '', names[1] ?? '', names[2] ?? '') : t.report.summaryShort}
            </p>
            <p className="mt-2 text-muted">{wide ? t.report.spreadWide : t.report.spreadNarrow}</p>
            {previous?.result ? <p className="mt-2 text-[13px] text-muted">{t.report.compareNote(fmt.date(previous.completedAt ?? ''))}</p> : null}
            {profile && profile.interests.length > 0 ? (
              <div className="mt-5">
                <h3 className="text-[13px] font-medium text-muted">{t.report.declaredInterests}</h3>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {profile.interests.map((key) => (
                    <li key={key}>
                      <Pill>{t.enums.interest[key]}</Pill>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          <div className="chart-ltr mx-auto w-full max-w-[400px]">
            <ProfileHexagon scores={result.scores} compare={previous?.result?.scores} size={210} title={t.report.chartLabel(names.join(t.common.comma))} />
          </div>
        </section>

        {/* Top three */}
        <section className="print-avoid-break border-b border-rule px-6 py-7 sm:px-10">
          <h2 className="text-lg font-semibold">{t.report.topTitle}</h2>
          <ol className="mt-4 grid gap-x-8 gap-y-5 md:grid-cols-3">
            {top.map((key, i) => (
              <li key={key} className="border-s-2 border-teal ps-4">
                <p className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold">{DIMENSIONS[key].name[lang]}</span>
                  <span className="num text-[22px] font-semibold text-teal">{scoreOf(key)}</span>
                </p>
                <p className="mt-1 text-[14px] text-muted">{DIMENSIONS[key].description[lang]}</p>
                <span className="sr-only">{t.report.rank(i + 1)}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* All dimensions */}
        <section className="print-avoid-break grid gap-x-10 gap-y-5 border-b border-rule px-6 py-7 sm:px-10 md:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
          <div>
            <h2 className="text-lg font-semibold">{t.report.allTitle}</h2>
            <p className="mt-2 text-[14px] text-muted">{t.report.scaleNote}</p>
          </div>
          <DimensionBars scores={result.scores} />
        </section>

        {/* Suggested fields, with the rule behind each */}
        <section className="border-b border-rule px-6 py-7 sm:px-10">
          <h2 className="text-lg font-semibold">{t.report.careersTitle}</h2>
          <p className="mt-1 text-[14px] text-muted">{t.report.careersHint}</p>
          {result.careerMatches.length === 0 ? (
            <EmptyState className="mt-4" title={t.report.noCareers} />
          ) : (
            <ul className="mt-3 divide-y divide-rule">
              {result.careerMatches.map((match) => {
                const career = db.careers.find((c) => c.id === match.careerId)
                if (!career) return null
                const drivers = match.drivers.map((d) => DIMENSIONS[d].name[lang])
                const specs = career.specializationIds
                  .map((id) => db.specializations.find((s) => s.id === id))
                  .filter((s) => s !== undefined)
                return (
                  <li key={match.careerId} className="print-avoid-break grid gap-x-6 gap-y-2 py-4 sm:grid-cols-[minmax(0,1fr)_120px]">
                    <div className="min-w-0">
                      <h3 className="font-semibold">{career.title[lang]}</h3>
                      <p className="text-[14px] text-muted">{career.summary[lang]}</p>
                      <p className="mt-2 text-[14px]">
                        <span className="font-medium">{t.report.why} </span>
                        {drivers.length > 1
                          ? t.report.reasonTwo(drivers[0] ?? '', scoreOf(match.drivers[0] ?? ''), drivers[1] ?? '', scoreOf(match.drivers[1] ?? ''))
                          : t.report.reasonOne(drivers[0] ?? '', scoreOf(match.drivers[0] ?? ''))}
                      </p>
                      {specs.length > 0 ? (
                        <p className="mt-1 text-[13px] text-muted">
                          {t.report.relatedMajors} {specs.map((s) => s.title[lang]).join(t.common.comma)}
                        </p>
                      ) : null}
                    </div>
                    <div className="sm:text-end">
                      <p className="num text-[22px] leading-none font-semibold">
                        {match.match}
                        <span className="text-[13px] font-normal text-muted"> /100</span>
                      </p>
                      <p className="mt-1 text-[12px] text-muted">{t.report.matchLabel}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* Talking points */}
        <section className="print-avoid-break border-b border-rule px-6 py-7 sm:px-10">
          <h2 className="text-lg font-semibold">{t.report.discussTitle}</h2>
          <ul className="mt-3 flex flex-col gap-2.5">
            {top.map((key) => (
              <li key={key} className="flex gap-3">
                <span aria-hidden="true" className="mt-[0.65em] size-1.5 flex-none rounded-full bg-teal" />
                <span>
                  <span className="font-medium">{DIMENSIONS[key].short[lang]}: </span>
                  {DIMENSIONS[key].discussionPrompt[lang]}
                </span>
              </li>
            ))}
            {lowest && !top.includes(lowest.dimension) ? (
              <li className="flex gap-3">
                <span aria-hidden="true" className="mt-[0.65em] size-1.5 flex-none rounded-full bg-control" />
                <span>{t.report.discussLowest(DIMENSIONS[lowest.dimension].name[lang])}</span>
              </li>
            ) : null}
          </ul>
        </section>

        <footer className="px-6 py-6 text-[13px] text-muted sm:px-10">
          <p>
            <span className="font-medium text-ink">{t.report.disclaimerTitle} </span>
            {t.report.disclaimer}
          </p>
        </footer>
      </article>
    </div>
  )
}
