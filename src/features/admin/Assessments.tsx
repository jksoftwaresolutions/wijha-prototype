import { ArrowLeft, ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Button,
  ConfirmDialog,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  PageHeader,
  Panel,
  PanelHeader,
  Pill,
  Select,
  Textarea,
  cn,
  focusFirstInvalid,
} from '@/components/ui'
import { DIMENSIONS } from '@/data/catalog'
import { DIMENSION_ORDER } from '@/domain/scoring'
import { isVersionFrozen } from '@/domain/versioning'
import type { AssessmentCategory, AssessmentQuestion, DimensionKey, Lang, Text } from '@/domain/types'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { useSettings } from '@/store/settings'

const CATEGORIES: AssessmentCategory[] = ['interests', 'skills', 'values']
const WEIGHTS = [0.5, 1, 1.5, 2]

/** Edit one language of a text, keeping the other language of seeded content. */
const withLang = (prior: Text | undefined, value: string, lang: Lang): Text =>
  prior !== undefined && typeof prior !== 'string' ? { ...prior, [lang]: value } : value

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (next: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-10 flex-none items-center rounded-full transition-colors before:absolute before:-inset-2.5',
        checked ? 'bg-positive' : 'bg-control',
      )}
    >
      <span
        className={cn(
          'absolute start-0.5 size-5 rounded-full bg-white shadow-[0_1px_2px_rgb(9_21_41/0.3)] transition-transform',
          checked && 'translate-x-4 rtl:-translate-x-4',
        )}
      />
    </button>
  )
}

/* ---------- List ---------- */

export function AdminAssessments() {
  const { t, tx, fmt } = useI18n()
  const navigate = useNavigate()
  const db = useDb((s) => s.db)
  const createAssessment = useDb((s) => s.createAssessment)
  const updateMeta = useDb((s) => s.updateAssessmentMeta)
  const toast = useSettings((s) => s.toast)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState({ title: '', description: '', category: 'interests' as AssessmentCategory, minutes: '5' })
  const [error, setError] = useState<string | undefined>()

  const create = () => {
    if (draft.title.trim().length < 4) {
      setError(t.admin.errTitle)
      focusFirstInvalid()
      return
    }
    const minutes = Math.min(60, Math.max(1, Number(draft.minutes) || 5))
    const id = createAssessment({
      title: draft.title.trim(),
      description: draft.description.trim(),
      category: draft.category,
      estimatedMinutes: minutes,
    })
    setOpen(false)
    setDraft({ title: '', description: '', category: 'interests', minutes: '5' })
    toast(t.admin.created)
    navigate(`/app/admin/assessments/${id}`)
  }

  return (
    <>
      <PageHeader
        title={t.admin.assessTitle}
        lead={t.admin.assessLead}
        actions={
          <Button variant="primary" icon={<Plus size={16} aria-hidden="true" />} onClick={() => setOpen(true)}>
            {t.admin.newAssessment}
          </Button>
        }
      />

      <Panel>
        <div
          aria-hidden="true"
          className="hidden grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_90px_90px_90px_150px] gap-4 px-5 py-3 text-[12px] text-muted lg:grid"
        >
          <span>{t.admin.colAssessment}</span>
          <span>{t.admin.colCategory}</span>
          <span className="text-end">{t.admin.colQuestions}</span>
          <span className="text-end">{t.admin.colVersion}</span>
          <span className="text-end">{t.admin.colAttempts}</span>
          <span>{t.admin.colStatus}</span>
        </div>
        <ul className="divide-y divide-rule border-t border-rule max-lg:border-t-0">
          {db.assessments.map((a) => {
            const version = db.assessmentVersions.find((v) => v.id === a.currentVersionId)
            const attempts = db.attempts.filter((x) => x.assessmentId === a.id && x.status === 'completed').length
            const count = version?.questions.length ?? 0
            return (
              <li
                key={a.id}
                className="grid items-center gap-x-4 gap-y-2 px-5 py-4 max-lg:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_90px_90px_90px_150px]"
              >
                <div className="min-w-0">
                  <Link to={`/app/admin/assessments/${a.id}`} className="font-medium underline-offset-4 hover:underline">
                    {tx(a.title)}
                  </Link>
                  <p className="truncate text-[13px] text-muted">
                    {t.admin.updatedOn(fmt.date(a.updatedAt))}
                    <span className="lg:hidden">
                      {' '}
                      · {t.assess.questionCount(count)} · {t.assess.version(version?.number ?? 1)} · {t.admin.attemptCount(attempts)}
                    </span>
                  </p>
                </div>
                <p className="text-muted max-lg:hidden">{t.enums.assessmentCategory[a.category]}</p>
                <p className="num text-end max-lg:hidden">
                  <span className="sr-only">{t.admin.colQuestions}: </span>
                  {count}
                </p>
                <p className="num text-end max-lg:hidden">
                  <span className="sr-only">{t.admin.colVersion}: </span>
                  {version?.number ?? 1}
                </p>
                <p className="num text-end max-lg:hidden">
                  <span className="sr-only">{t.admin.colAttempts}: </span>
                  {attempts}
                </p>
                <div className="flex items-center gap-2.5 max-lg:justify-self-end">
                  <Switch
                    checked={a.status === 'active'}
                    label={t.admin.toggleLabel(tx(a.title))}
                    onChange={(next) => {
                      if (next && count === 0) {
                        toast(t.admin.needQuestions)
                        return
                      }
                      updateMeta(a.id, { status: next ? 'active' : 'inactive' })
                      toast(next ? t.admin.activated : t.admin.deactivated)
                    }}
                  />
                  <span className="text-[13px] text-muted">{t.enums.assessmentStatus[a.status]}</span>
                </div>
              </li>
            )
          })}
        </ul>
      </Panel>

      <Modal
        open={open}
        onOpenChange={setOpen}
        dirty={draft.title.trim() !== '' || draft.description.trim() !== ''}
        title={t.admin.newAssessment}
        description={t.admin.newHint}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>{t.common.cancel}</Button>
            <Button variant="primary" onClick={create}>
              {t.admin.createCta}
            </Button>
          </>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t.admin.fieldTitle} error={error} className="sm:col-span-2">
            {(p) => <Input {...p} maxLength={80} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />}
          </Field>
          <Field label={t.admin.fieldDescription} className="sm:col-span-2">
            {(p) => (
              <Textarea {...p} rows={2} maxLength={240} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
            )}
          </Field>
          <Field label={t.admin.colCategory}>
            {(p) => (
              <Select {...p} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as AssessmentCategory })}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t.enums.assessmentCategory[c]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t.admin.fieldMinutes}>
            {(p) => (
              <Input {...p} inputMode="numeric" maxLength={2} value={draft.minutes} onChange={(e) => setDraft({ ...draft, minutes: e.target.value.replace(/\D/g, '') })} />
            )}
          </Field>
        </div>
      </Modal>
    </>
  )
}

/* ---------- Editor ---------- */

interface QuestionDraft {
  id?: string
  text: string
  primary: DimensionKey
  weight: number
  secondary: DimensionKey | ''
  required: boolean
}

export function AssessmentEditor() {
  const { id = '' } = useParams()
  const { t, tx, fmt, lang, dir } = useI18n()
  const db = useDb((s) => s.db)
  const { updateAssessmentMeta, saveQuestion, deleteQuestion, updateScaleLabels } = useDb()
  const toast = useSettings((s) => s.toast)

  const assessment = db.assessments.find((a) => a.id === id)
  const version = db.assessmentVersions.find((v) => v.id === assessment?.currentVersionId)
  const versions = db.assessmentVersions.filter((v) => v.assessmentId === id).sort((a, b) => b.number - a.number)

  const [meta, setMeta] = useState({ title: '', description: '', minutes: '5', category: 'interests' as AssessmentCategory })
  const [qOpen, setQOpen] = useState(false)
  const [q, setQ] = useState<QuestionDraft>({ text: '', primary: 'analytical', weight: 1, secondary: '', required: true })
  const [qError, setQError] = useState<string | undefined>()
  const qBaseline = useRef('')
  const [toDelete, setToDelete] = useState<AssessmentQuestion | null>(null)
  const [labels, setLabels] = useState<Record<number, string>>({})

  // Load the form when the assessment or the language changes.
  useEffect(() => {
    if (!assessment) return
    setMeta({
      title: tx(assessment.title),
      description: tx(assessment.description),
      minutes: String(assessment.estimatedMinutes),
      category: assessment.category,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assessment?.id, lang])
  useEffect(() => {
    setLabels(Object.fromEntries((version?.options ?? []).map((o) => [o.value, o.label[lang]])))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version?.id, lang])

  const BackIcon = dir === 'rtl' ? ArrowRight : ArrowLeft

  if (!assessment || !version) {
    return (
      <EmptyState
        title={t.admin.notFound}
        action={
          <Link to="/app/admin/assessments" className="font-medium text-teal underline-offset-4 hover:underline">
            {t.common.back}
          </Link>
        }
      />
    )
  }

  const frozen = isVersionFrozen(version.id, db.attempts)
  const attemptsOn = (versionId: string) => db.attempts.filter((a) => a.versionId === versionId && a.status === 'completed').length
  const metaDirty =
    meta.title !== tx(assessment.title) ||
    meta.description !== tx(assessment.description) ||
    meta.minutes !== String(assessment.estimatedMinutes) ||
    meta.category !== assessment.category
  const labelsDirty = version.options.some((o) => (labels[o.value] ?? '') !== o.label[lang])

  const saveMeta = () => {
    if (meta.title.trim().length < 4) return
    updateAssessmentMeta(assessment.id, {
      title: withLang(assessment.title, meta.title.trim(), lang),
      description: withLang(assessment.description, meta.description.trim(), lang),
      estimatedMinutes: Math.min(60, Math.max(1, Number(meta.minutes) || assessment.estimatedMinutes)),
      category: meta.category,
    })
    toast(t.admin.metaSaved)
  }

  const openQuestion = (existing?: AssessmentQuestion) => {
    const [first, second] = existing?.links ?? []
    const initial: QuestionDraft = {
      id: existing?.id,
      text: tx(existing?.text),
      primary: first?.dimension ?? 'analytical',
      weight: first?.weight ?? 1,
      secondary: second?.dimension ?? '',
      required: existing?.required ?? true,
    }
    qBaseline.current = JSON.stringify(initial)
    setQ(initial)
    setQError(undefined)
    setQOpen(true)
  }

  const submitQuestion = () => {
    const text = q.text.trim()
    if (text.length < 8 || text.length > 220) {
      setQError(t.admin.errQuestion)
      focusFirstInvalid()
      return
    }
    const existing = version.questions.find((x) => x.id === q.id)
    const forked = saveQuestion(assessment.id, {
      id: q.id,
      text: withLang(existing?.text, text, lang),
      required: q.required,
      links: [
        { dimension: q.primary, weight: q.weight },
        // The secondary dimension counts for half of the question's weight.
        ...(q.secondary && q.secondary !== q.primary ? [{ dimension: q.secondary, weight: q.weight / 2 }] : []),
      ],
    })
    setQOpen(false)
    toast(forked ? t.admin.savedNewVersion(version.number + 1) : q.id ? t.admin.questionSaved : t.admin.questionAdded)
  }

  const confirmDelete = () => {
    if (!toDelete) return
    const forked = deleteQuestion(assessment.id, toDelete.id)
    toast(forked ? t.admin.savedNewVersion(version.number + 1) : t.admin.questionDeleted)
  }

  return (
    <>
      <Link
        to="/app/admin/assessments"
        className="mb-3 inline-flex min-h-10 items-center gap-1.5 rounded-control px-2 text-[14px] text-muted hover:bg-active hover:text-ink"
      >
        <BackIcon size={16} aria-hidden="true" />
        {t.admin.backToList}
      </Link>

      <PageHeader
        title={tx(assessment.title)}
        lead={t.admin.editorLead(version.number, version.questions.length)}
        actions={
          <div className="flex items-center gap-2.5">
            <span className="text-[14px] text-muted">{t.enums.assessmentStatus[assessment.status]}</span>
            <Switch
              checked={assessment.status === 'active'}
              label={t.admin.toggleLabel(tx(assessment.title))}
              onChange={(next) => {
                if (next && version.questions.length === 0) {
                  toast(t.admin.needQuestions)
                  return
                }
                updateAssessmentMeta(assessment.id, { status: next ? 'active' : 'inactive' })
                toast(next ? t.admin.activated : t.admin.deactivated)
              }}
            />
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-8">
          <Panel data-tour="question-list">
            <PanelHeader
              title={t.admin.questionsTitle}
              hint={frozen ? t.admin.frozenHint(version.number, attemptsOn(version.id)) : t.admin.editableHint(version.number)}
              action={
                <Button variant="primary" size="sm" icon={<Plus size={15} aria-hidden="true" />} onClick={() => openQuestion()}>
                  {t.admin.addQuestion}
                </Button>
              }
            />
            {version.questions.length === 0 ? (
              <div className="p-5">
                <EmptyState title={t.admin.noQuestions} body={t.admin.noQuestionsBody} />
              </div>
            ) : (
              <ol className="mt-3 divide-y divide-rule border-t border-rule">
                {version.questions.map((question, i) => (
                  <li key={question.id} className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-start gap-x-3 px-5 py-3.5">
                    <span className="num pt-0.5 text-[13px] text-faint">{i + 1}</span>
                    <div className="min-w-0">
                      <p data-testid="admin-question-text">{tx(question.text)}</p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {question.links.map((link) => (
                          <Pill key={link.dimension} tone={link === question.links[0] ? 'accent' : 'neutral'}>
                            {DIMENSIONS[link.dimension].short[lang]} <span className="num ms-1 opacity-75">×{link.weight}</span>
                          </Pill>
                        ))}
                        {question.required ? null : <span className="text-[13px] text-faint">{t.take.optional}</span>}
                      </p>
                    </div>
                    <div className="-my-1 flex">
                      <IconButton label={t.admin.editQuestionN(i + 1)} onClick={() => openQuestion(question)}>
                        <Pencil size={16} aria-hidden="true" />
                      </IconButton>
                      <IconButton label={t.admin.deleteQuestionN(i + 1)} onClick={() => setToDelete(question)}>
                        <Trash2 size={16} aria-hidden="true" />
                      </IconButton>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          <Panel>
            <PanelHeader title={t.admin.scaleTitle} hint={t.admin.scaleHint} />
            <ul className="grid gap-3 px-5 pt-4 sm:grid-cols-2">
              {version.options.map((o) => (
                <li key={o.value} className="flex items-center gap-2.5">
                  <span className="num inline-flex size-8 flex-none items-center justify-center rounded-full border border-control text-[13px] font-semibold">{o.value}</span>
                  <Input
                    aria-label={t.admin.scaleLabelN(o.value)}
                    maxLength={40}
                    value={labels[o.value] ?? ''}
                    onChange={(e) => setLabels({ ...labels, [o.value]: e.target.value })}
                  />
                </li>
              ))}
            </ul>
            <div className="flex justify-end p-5">
              <Button
                disabled={!labelsDirty || Object.values(labels).some((v) => !v.trim())}
                onClick={() => {
                  updateScaleLabels(
                    assessment.id,
                    version.options.map((o) => ({ value: o.value, text: (labels[o.value] ?? '').trim(), lang })),
                  )
                  toast(t.admin.scaleSaved)
                }}
              >
                {t.admin.saveScale}
              </Button>
            </div>
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-6 lg:col-span-4 lg:self-start">
          <Panel>
            <PanelHeader title={t.admin.detailsTitle} />
            <div className="flex flex-col gap-4 p-5">
              <Field label={t.admin.fieldTitle}>
                {(p) => <Input {...p} maxLength={80} value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} />}
              </Field>
              <Field label={t.admin.fieldDescription}>
                {(p) => <Textarea {...p} rows={4} maxLength={240} value={meta.description} onChange={(e) => setMeta({ ...meta, description: e.target.value })} />}
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t.admin.colCategory}>
                  {(p) => (
                    <Select {...p} value={meta.category} onChange={(e) => setMeta({ ...meta, category: e.target.value as AssessmentCategory })}>
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {t.enums.assessmentCategory[c]}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field label={t.admin.fieldMinutes}>
                  {(p) => (
                    <Input {...p} inputMode="numeric" maxLength={2} value={meta.minutes} onChange={(e) => setMeta({ ...meta, minutes: e.target.value.replace(/\D/g, '') })} />
                  )}
                </Field>
              </div>
              <Button variant="primary" disabled={!metaDirty || meta.title.trim().length < 4} onClick={saveMeta} className="self-end">
                {t.admin.saveDetails}
              </Button>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title={t.admin.versionsTitle} hint={t.admin.versionsHint} />
            <ul className="mt-2 divide-y divide-rule px-5 pb-2">
              {versions.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {t.assess.version(v.number)}
                      {v.id === assessment.currentVersionId ? <Pill tone="accent" className="ms-2">{t.admin.current}</Pill> : null}
                    </p>
                    <p className="text-[13px] text-muted">
                      {fmt.date(v.createdAt)} · {t.assess.questionCount(v.questions.length)}
                    </p>
                  </div>
                  <span className="num flex-none text-[13px] text-muted">{t.admin.attemptCount(attemptsOn(v.id))}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <Modal
        open={qOpen}
        onOpenChange={setQOpen}
        dirty={JSON.stringify(q) !== qBaseline.current}
        title={q.id ? t.admin.editQuestion : t.admin.addQuestion}
        description={frozen ? t.admin.willFork(version.number + 1) : undefined}
        footer={
          <>
            <Button onClick={() => setQOpen(false)}>{t.common.cancel}</Button>
            <Button variant="primary" onClick={submitQuestion}>
              {t.admin.saveQuestion}
            </Button>
          </>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t.admin.questionText} error={qError} className="sm:col-span-2">
            {(p) => <Textarea {...p} rows={3} maxLength={220} value={q.text} onChange={(e) => setQ({ ...q, text: e.target.value })} />}
          </Field>
          <Field label={t.admin.primaryDimension}>
            {(p) => (
              <Select {...p} value={q.primary} onChange={(e) => setQ({ ...q, primary: e.target.value as DimensionKey })}>
                {DIMENSION_ORDER.map((d) => (
                  <option key={d} value={d}>
                    {DIMENSIONS[d].name[lang]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t.admin.weight} hint={t.admin.weightHint}>
            {(p) => (
              <Select {...p} value={q.weight} onChange={(e) => setQ({ ...q, weight: Number(e.target.value) })}>
                {WEIGHTS.map((w) => (
                  <option key={w} value={w}>
                    ×{w}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t.admin.secondaryDimension} hint={t.admin.secondaryHint} className="sm:col-span-2">
            {(p) => (
              <Select {...p} value={q.secondary} onChange={(e) => setQ({ ...q, secondary: e.target.value as DimensionKey | '' })}>
                <option value="">{t.admin.none}</option>
                {DIMENSION_ORDER.filter((d) => d !== q.primary).map((d) => (
                  <option key={d} value={d}>
                    {DIMENSIONS[d].name[lang]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className="flex items-center justify-between gap-4 sm:col-span-2">
            <div>
              <p className="text-[13px] font-medium">{t.admin.required}</p>
              <p className="text-[13px] text-faint">{t.admin.requiredHint}</p>
            </div>
            <Switch checked={q.required} onChange={(required) => setQ({ ...q, required })} label={t.admin.required} />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={t.admin.deleteQuestion}
        description={frozen ? t.admin.deleteForkBody(version.number + 1) : t.admin.deleteBody}
        confirmLabel={t.common.delete}
        danger
        onConfirm={confirmDelete}
      />
    </>
  )
}
