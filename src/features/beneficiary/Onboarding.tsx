import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { DEMO_USER } from '@/app/session'
import { Button, Field, Input, Panel, Select, Textarea, cn, focusFirstInvalid, hasFinePointer } from '@/components/ui'
import type { BeneficiaryCategory, EducationLevel, InterestKey } from '@/domain/types'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { profileOf, userById } from '@/store/selectors'
import { useSettings } from '@/store/settings'

export const CATEGORIES: BeneficiaryCategory[] = [
  'school_student',
  'university_student',
  'graduate',
  'vocational_trainee',
  'employee',
  'military_transition',
]
export const LEVELS: EducationLevel[] = ['secondary', 'diploma', 'bachelor', 'master', 'doctorate']
export const INTERESTS: InterestKey[] = [
  'technology',
  'health',
  'design',
  'business',
  'education',
  'engineering',
  'media',
  'environment',
  'law',
  'crafts',
]

interface Draft {
  name: string
  category: BeneficiaryCategory
  educationLevel: EducationLevel
  stage: string
  interests: InterestKey[]
  primaryGoal: string
}

const STEP_COUNT = 4

export function Onboarding() {
  const { t, tx, dir } = useI18n()
  const navigate = useNavigate()
  const db = useDb((s) => s.db)
  const saveProfile = useDb((s) => s.saveProfile)
  const toast = useSettings((s) => s.toast)
  const userId = DEMO_USER.beneficiary
  const profile = profileOf(db, userId)
  const user = userById(db, userId)

  const [step, setStep] = useState(0)
  const [finePointer] = useState(hasFinePointer)
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({})
  const [draft, setDraft] = useState<Draft>({
    name: tx(user?.name),
    category: profile?.category ?? 'university_student',
    educationLevel: profile?.educationLevel ?? 'bachelor',
    stage: tx(profile?.stage),
    interests: profile?.interests ?? [],
    primaryGoal: tx(profile?.primaryGoal),
  })

  if (profile?.onboarded) return <Navigate to="/app/beneficiary" replace />

  const schemas = [
    z.object({ name: z.string().trim().min(2, t.onb.errName).max(60, t.onb.errName) }),
    z.object({ stage: z.string().trim().min(2, t.onb.errStage).max(80, t.onb.errStage) }),
    z.object({ interests: z.array(z.string()).min(1, t.onb.errInterests).max(4, t.onb.errInterestsMax) }),
    z.object({ primaryGoal: z.string().trim().min(8, t.onb.errGoal).max(200, t.onb.errGoal) }),
  ]

  const validate = (): boolean => {
    const result = schemas[step]?.safeParse(draft)
    if (!result || result.success) {
      setErrors({})
      return true
    }
    const next: Partial<Record<keyof Draft, string>> = {}
    for (const issue of result.error.issues) next[issue.path[0] as keyof Draft] = issue.message
    setErrors(next)
    focusFirstInvalid()
    return false
  }

  const next = () => {
    if (!validate()) return
    if (step < STEP_COUNT - 1) {
      setStep(step + 1)
      return
    }
    saveProfile(userId, {
      name: draft.name.trim(),
      category: draft.category,
      educationLevel: draft.educationLevel,
      stage: draft.stage.trim(),
      interests: draft.interests,
      primaryGoal: draft.primaryGoal.trim(),
      onboarded: true,
    })
    toast(t.onb.done)
    navigate('/app/beneficiary')
  }

  const toggleInterest = (key: InterestKey) =>
    setDraft((d) => ({
      ...d,
      interests: d.interests.includes(key) ? d.interests.filter((k) => k !== key) : [...d.interests, key],
    }))

  const Forward = dir === 'rtl' ? ArrowLeft : ArrowRight
  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft
  const stepTitles = t.onb.steps

  return (
    <div className="mx-auto max-w-[920px]">
      <h1 className="text-2xl font-semibold tracking-tight">{t.onb.title}</h1>
      <p className="mt-1 text-muted">{t.onb.lead}</p>

      <div className="mt-6 grid gap-6 md:grid-cols-[220px_minmax(0,1fr)]">
        {/* Stepper: a list on desktop, a compact bar on a phone. */}
        <ol className="hidden flex-col gap-1 md:flex" aria-label={t.onb.stepsLabel}>
          {stepTitles.map((title, i) => {
            const state = i < step ? 'done' : i === step ? 'current' : 'todo'
            return (
              <li key={title} aria-current={state === 'current' ? 'step' : undefined}>
                <button
                  type="button"
                  disabled={i > step}
                  onClick={() => setStep(i)}
                  className={cn(
                    'flex min-h-11 w-full items-center gap-3 rounded-control px-2.5 text-start',
                    state === 'current' && 'bg-active font-medium',
                    state === 'todo' && 'text-faint',
                    state === 'done' && 'text-ink hover:bg-active/60',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'num inline-flex size-6 flex-none items-center justify-center rounded-full text-[12px] font-semibold',
                      state === 'done' && 'bg-teal text-white',
                      state === 'current' && 'bg-navy text-white',
                      state === 'todo' && 'border border-control',
                    )}
                  >
                    {state === 'done' ? <Check size={13} strokeWidth={3} /> : i + 1}
                  </span>
                  {title}
                </button>
              </li>
            )
          })}
        </ol>

        <Panel className="p-5 sm:p-7" data-tour="onboarding">
          <div className="mb-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-semibold">{stepTitles[step]}</h2>
              <p className="num text-[13px] text-muted">{t.onb.stepOf(step + 1, STEP_COUNT)}</p>
            </div>
            <div
              role="progressbar"
              aria-label={t.onb.stepsLabel}
              aria-valuemin={0}
              aria-valuemax={STEP_COUNT}
              aria-valuenow={step + 1}
              className="mt-3 flex gap-1.5"
            >
              {stepTitles.map((title, i) => (
                <span key={title} className={cn('h-1 flex-1 rounded-full transition-colors', i <= step ? 'bg-teal' : 'bg-active')} />
              ))}
            </div>
          </div>

          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              next()
            }}
            className="flex flex-col gap-5"
          >
            {step === 0 ? (
              <>
                <Field label={t.onb.name} error={errors.name}>
                  {(props) => (
                    <Input
                      {...props}
                      autoFocus={finePointer}
                      autoComplete="off"
                      maxLength={60}
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    />
                  )}
                </Field>
                <fieldset>
                  <legend className="text-[13px] font-medium">{t.onb.category}</legend>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {CATEGORIES.map((category) => {
                      const selected = draft.category === category
                      return (
                        <label
                          key={category}
                          className={cn(
                            'flex min-h-12 cursor-pointer items-center gap-3 rounded-control border px-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-teal',
                            selected ? 'border-navy bg-raised font-medium' : 'border-control hover:border-faint',
                          )}
                        >
                          <input
                            type="radio"
                            name="category"
                            className="sr-only"
                            checked={selected}
                            onChange={() => setDraft({ ...draft, category })}
                          />
                          <span
                            aria-hidden="true"
                            className={cn(
                              'inline-flex size-4 flex-none items-center justify-center rounded-full border',
                              selected ? 'border-navy' : 'border-control',
                            )}
                          >
                            {selected ? <span className="size-2 rounded-full bg-navy" /> : null}
                          </span>
                          {t.enums.category[category]}
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
              </>
            ) : null}

            {step === 1 ? (
              <>
                <Field label={t.onb.level}>
                  {(props) => (
                    <Select
                      {...props}
                      value={draft.educationLevel}
                      onChange={(e) => setDraft({ ...draft, educationLevel: e.target.value as EducationLevel })}
                    >
                      {LEVELS.map((level) => (
                        <option key={level} value={level}>
                          {t.enums.level[level]}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field label={t.onb.stage} hint={t.onb.stageHint[draft.category]} error={errors.stage}>
                  {(props) => (
                    <Input
                      {...props}
                      autoFocus={finePointer}
                      maxLength={80}
                      value={draft.stage}
                      onChange={(e) => setDraft({ ...draft, stage: e.target.value })}
                    />
                  )}
                </Field>
              </>
            ) : null}

            {step === 2 ? (
              <fieldset aria-describedby="interests-hint" data-invalid={errors.interests ? 'true' : undefined}>
                <legend className="text-[13px] font-medium">{t.onb.interests}</legend>
                <p id="interests-hint" className="mt-0.5 text-[13px] text-faint">
                  {t.onb.interestsHint}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {INTERESTS.map((key) => {
                    const selected = draft.interests.includes(key)
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleInterest(key)}
                        className={cn(
                          'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 transition-colors',
                          selected ? 'border-navy bg-navy text-white' : 'border-control bg-surface hover:border-faint',
                        )}
                      >
                        {selected ? <Check size={15} strokeWidth={2.5} aria-hidden="true" /> : null}
                        {t.enums.interest[key]}
                      </button>
                    )
                  })}
                </div>
                {errors.interests ? (
                  <p role="alert" className="mt-2 text-[13px] text-negative">
                    {errors.interests}
                  </p>
                ) : null}
              </fieldset>
            ) : null}

            {step === 3 ? (
              <Field label={t.onb.goal} hint={t.onb.goalHint} error={errors.primaryGoal}>
                {(props) => (
                  <Textarea
                    {...props}
                    autoFocus={finePointer}
                    rows={4}
                    maxLength={200}
                    value={draft.primaryGoal}
                    onChange={(e) => setDraft({ ...draft, primaryGoal: e.target.value })}
                  />
                )}
              </Field>
            ) : null}

            <div className="mt-2 flex items-center justify-between gap-3 border-t border-rule pt-5">
              {step > 0 ? (
                <Button variant="ghost" icon={<Back size={16} aria-hidden="true" />} onClick={() => setStep(step - 1)}>
                  {t.common.back}
                </Button>
              ) : (
                <span />
              )}
              <Button type="submit" variant="primary" iconEnd={step < STEP_COUNT - 1 ? <Forward size={16} aria-hidden="true" /> : undefined}>
                {step < STEP_COUNT - 1 ? t.common.next : t.onb.finish}
              </Button>
            </div>
          </form>
        </Panel>
      </div>
    </div>
  )
}
