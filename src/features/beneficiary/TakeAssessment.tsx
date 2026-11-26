import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { DEMO_USER } from '@/app/session'
import { Button, Modal, cn } from '@/components/ui'
import { missingRequired } from '@/domain/scoring'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { useSettings } from '@/store/settings'

export function TakeAssessment() {
  const { assessmentId = '' } = useParams()
  const { t, tx, dir } = useI18n()
  const navigate = useNavigate()
  const db = useDb((s) => s.db)
  const startAttempt = useDb((s) => s.startAttempt)
  const answerQuestion = useDb((s) => s.answerQuestion)
  const submitAttempt = useDb((s) => s.submitAttempt)
  const toast = useSettings((s) => s.toast)

  const [attemptId, setAttemptId] = useState<string | null | undefined>(undefined)
  const [index, setIndex] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [showMissing, setShowMissing] = useState(false)
  const advanceTimer = useRef<number | undefined>(undefined)
  const positioned = useRef(false)
  const fromPointer = useRef(false)
  const legendRef = useRef<HTMLLegendElement>(null)
  const firstQuestion = useRef(true)

  // Open (or resume) the attempt once. startAttempt is idempotent.
  useEffect(() => {
    setAttemptId(startAttempt(assessmentId, DEMO_USER.beneficiary))
    return () => window.clearTimeout(advanceTimer.current)
  }, [assessmentId, startAttempt])

  const attempt = db.attempts.find((a) => a.id === attemptId)
  const version = db.assessmentVersions.find((v) => v.id === attempt?.versionId)
  const questions = useMemo(() => version?.questions ?? [], [version])
  const answers = useMemo(() => new Map(attempt?.answers.map((a) => [a.questionId, a.value])), [attempt])
  const missing = attempt ? missingRequired(questions, attempt.answers) : []

  // When resuming, open on the first unanswered question.
  useEffect(() => {
    if (positioned.current || !attempt || questions.length === 0) return
    positioned.current = true
    const firstOpen = questions.findIndex((q) => !answers.has(q.id))
    setIndex(firstOpen === -1 ? questions.length - 1 : firstOpen)
  }, [attempt, questions, answers])

  const question = questions[index]
  const isLast = index === questions.length - 1
  const answeredCount = questions.filter((q) => answers.has(q.id)).length

  const choose = useCallback(
    (value: number, advance = true) => {
      if (!attempt || !question) return
      const wasEmpty = !answers.has(question.id)
      answerQuestion(attempt.id, question.id, value)
      setShowMissing(false)
      // A first answer by pointer or number key moves on by itself. Arrow keys
      // only browse the options, and changing an answer stays put.
      if (advance && wasEmpty && !isLast) {
        window.clearTimeout(advanceTimer.current)
        advanceTimer.current = window.setTimeout(() => setIndex((i) => Math.min(i + 1, questions.length - 1)), 280)
      }
    },
    [attempt, question, answers, answerQuestion, isLast, questions.length],
  )

  // Move focus to the new question so keyboard and screen-reader users follow it.
  useEffect(() => {
    if (firstQuestion.current) {
      firstQuestion.current = false
      return
    }
    legendRef.current?.focus({ preventScroll: true })
  }, [index])

  // Number keys answer; arrow keys are left to the radio group.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (confirming || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) && (target as HTMLInputElement).type !== 'radio') return
      const option = version?.options.find((o) => String(o.value) === event.key)
      if (option) choose(option.value)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [choose, confirming, version])

  if (attemptId === undefined) return null
  if (attemptId === null || !attempt || !version) return <Navigate to="/app/beneficiary/assessments" replace />
  if (attempt.status === 'completed') return <Navigate to={`/app/beneficiary/reports/${attempt.id}`} replace />
  if (!question) return <Navigate to="/app/beneficiary/assessments" replace />

  const Forward = dir === 'rtl' ? ArrowLeft : ArrowRight
  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft
  const percent = Math.round((100 * answeredCount) / questions.length)
  const selected = answers.get(question.id)

  const tryFinish = () => {
    if (missing.length > 0) {
      setShowMissing(true)
      return
    }
    setConfirming(true)
  }

  const submit = () => {
    if (submitAttempt(attempt.id)) {
      toast(t.take.submitted)
      navigate(`/app/beneficiary/reports/${attempt.id}`)
    }
  }

  return (
    <div className="mx-auto max-w-[760px]">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold">{tx(attempt.titleSnapshot)}</h1>
          <p className="text-[13px] text-muted">{t.take.autosave}</p>
        </div>
        <Link
          to="/app/beneficiary/assessments"
          className="inline-flex min-h-10 flex-none items-center gap-1.5 rounded-control px-3 text-[14px] text-muted hover:bg-active hover:text-ink"
        >
          <X size={16} aria-hidden="true" />
          {t.take.saveAndExit}
        </Link>
      </div>

      <div className="mt-5">
        <div className="flex items-baseline justify-between text-[13px]">
          <p className="num font-medium">{t.take.questionOf(index + 1, questions.length)}</p>
          <p className="num text-muted">{t.take.answered(answeredCount, questions.length)}</p>
        </div>
        <div
          role="progressbar"
          aria-label={t.take.progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-active"
        >
          <div className="bar-fill bg-teal duration-300" style={{ '--p': `${percent}%` } as CSSProperties} />
        </div>
      </div>

      <section className="mt-6 rounded-card border border-line bg-surface p-5 sm:p-8" aria-live="polite">
        <fieldset key={question.id} className="page-in">
          <legend ref={legendRef} tabIndex={-1} className="text-xl leading-relaxed font-semibold outline-none sm:text-[22px]">
            {tx(question.text)}
            {question.required ? null : <span className="ms-2 text-[13px] font-normal text-faint">{t.take.optional}</span>}
          </legend>

          <div className="mt-6 flex flex-col gap-2.5">
            {version.options.map((option) => {
              const checked = selected === option.value
              return (
                <label
                  key={option.value}
                  onPointerDown={() => {
                    fromPointer.current = true
                  }}
                  className={cn(
                    'flex min-h-13 cursor-pointer items-center gap-3.5 rounded-control border px-4 transition-colors',
                    'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal',
                    checked ? 'border-teal bg-teal-soft' : 'border-control hover:border-faint hover:bg-raised',
                  )}
                >
                  <input
                    type="radio"
                    name={question.id}
                    value={option.value}
                    checked={checked}
                    onKeyDown={() => {
                      // Arrow keys browse the options without moving on.
                      fromPointer.current = false
                    }}
                    onChange={() => {
                      choose(option.value, fromPointer.current)
                      fromPointer.current = false
                    }}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      'num inline-flex size-7 flex-none items-center justify-center rounded-full border text-[13px] font-semibold',
                      checked ? 'border-teal bg-teal text-white' : 'border-control text-muted',
                    )}
                  >
                    {option.value}
                  </span>
                  <span className={cn('text-[15px]', checked && 'font-medium text-teal-ink')}>{tx(option.label)}</span>
                </label>
              )
            })}
          </div>
        </fieldset>

        {showMissing && missing.length > 0 ? (
          <div role="alert" className="mt-6 rounded-control bg-negative-bg px-4 py-3 text-negative-ink">
            <p className="font-medium">{t.take.missingTitle(missing.length)}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {missing.map((q) => {
                const n = questions.findIndex((x) => x.id === q.id)
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setIndex(n)
                      setShowMissing(false)
                    }}
                    className="num inline-flex min-h-9 items-center rounded-full bg-surface px-3 text-[13px] font-medium underline-offset-2 hover:underline"
                  >
                    {t.take.goToQuestion(n + 1)}
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-rule pt-5">
          <Button
            variant="ghost"
            disabled={index === 0}
            icon={<Back size={16} aria-hidden="true" />}
            onClick={() => setIndex(index - 1)}
          >
            {t.take.previous}
          </Button>
          {isLast ? (
            <Button variant="primary" onClick={tryFinish}>
              {t.take.finish}
            </Button>
          ) : (
            <Button
              variant={selected === undefined ? 'secondary' : 'primary'}
              iconEnd={<Forward size={16} aria-hidden="true" />}
              onClick={() => setIndex(index + 1)}
            >
              {t.take.next}
            </Button>
          )}
        </div>
      </section>

      {/* Question map: jump anywhere, see what is still open. */}
      <nav aria-label={t.take.map} className="mt-5">
        <ol className="flex flex-wrap gap-1.5">
          {questions.map((q, i) => {
            const done = answers.has(q.id)
            return (
              <li key={q.id}>
                <button
                  type="button"
                  aria-current={i === index ? 'step' : undefined}
                  aria-label={t.take.mapItem(i + 1, done)}
                  onClick={() => setIndex(i)}
                  className={cn(
                    'num inline-flex size-10 items-center justify-center rounded-control text-[13px] font-medium transition-colors max-sm:size-11',
                    i === index
                      ? 'bg-navy text-white'
                      : done
                        ? 'bg-teal-soft text-teal-ink hover:bg-teal-soft/70'
                        : 'border border-control bg-surface text-muted hover:border-faint',
                  )}
                >
                  {i + 1}
                </button>
              </li>
            )
          })}
        </ol>
        <p className="mt-3 text-[13px] text-faint">{t.take.keyboardHint}</p>
      </nav>

      <Modal
        open={confirming}
        onOpenChange={setConfirming}
        title={t.take.confirmTitle}
        description={t.take.confirmBody(answeredCount, questions.length)}
        size="sm"
        footer={
          <>
            <Button onClick={() => setConfirming(false)}>{t.take.review}</Button>
            <Button variant="primary" onClick={submit}>
              {t.take.confirmSubmit}
            </Button>
          </>
        }
      />
    </div>
  )
}
