import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { DEMO_USER } from '@/app/session'
import {
  Avatar,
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
  ProgressBar,
  Select,
  TagInput,
  Textarea,
  cn,
  focusFirstInvalid,
} from '@/components/ui'
import { goalProgress } from '@/domain/plan'
import type { BeneficiaryCategory, EducationEntry, EducationLevel, InterestKey, Text } from '@/domain/types'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { completedAttempts, goalsOf, profileCompleteness, profileOf, userById } from '@/store/selectors'
import { useSettings } from '@/store/settings'
import { CATEGORIES, INTERESTS, LEVELS } from './Onboarding'

interface BasicsDraft {
  name: string
  category: BeneficiaryCategory
  educationLevel: EducationLevel
  stage: string
  city: string
  primaryGoal: string
  interests: InterestKey[]
  skills: Text[]
}

export function Profile() {
  const { t, tx, fmt, lang } = useI18n()
  const db = useDb((s) => s.db)
  const saveProfile = useDb((s) => s.saveProfile)
  const toast = useSettings((s) => s.toast)
  const userId = DEMO_USER.beneficiary
  const user = userById(db, userId)
  const profile = profileOf(db, userId)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<BasicsDraft | null>(null)
  const draftBaseline = useRef('')
  const [eduOpen, setEduOpen] = useState(false)
  const [edu, setEdu] = useState({ level: 'bachelor' as EducationLevel, field: '', institution: '', year: String(new Date().getFullYear()) })
  const [nameError, setNameError] = useState<string | undefined>()
  const [eduToRemove, setEduToRemove] = useState<EducationEntry | null>(null)

  if (!user || !profile) return null

  const completeness = profileCompleteness(db, userId)
  const attempts = completedAttempts(db, userId)
  const goals = goalsOf(db, userId)
  const sessions = db.sessions.filter((s) => s.beneficiaryId === userId).sort((a, b) => b.startsAt.localeCompare(a.startsAt))
  const recommendations = db.recommendations.filter((r) => r.beneficiaryId === userId)

  const openEdit = () => {
    const initial: BasicsDraft = {
      name: tx(user.name),
      category: profile.category,
      educationLevel: profile.educationLevel,
      stage: tx(profile.stage),
      city: tx(profile.city),
      primaryGoal: tx(profile.primaryGoal),
      interests: profile.interests,
      skills: profile.skills,
    }
    draftBaseline.current = JSON.stringify(initial)
    setDraft(initial)
    setNameError(undefined)
    setEditing(true)
  }

  const save = () => {
    if (!draft) return
    if (draft.name.trim().length < 2) {
      setNameError(t.onb.errName)
      focusFirstInvalid()
      return
    }
    // Keep bilingual seed text unless the user actually changed it.
    const keep = (next: string, prior: Text): Text => (next.trim() === tx(prior) ? prior : next.trim())
    saveProfile(userId, {
      name: keep(draft.name, user.name),
      category: draft.category,
      educationLevel: draft.educationLevel,
      stage: keep(draft.stage, profile.stage),
      city: keep(draft.city, profile.city),
      primaryGoal: keep(draft.primaryGoal, profile.primaryGoal),
      interests: draft.interests,
      skills: draft.skills,
    })
    setEditing(false)
    toast(t.profile.saved)
  }

  const yearValid = /^\d{4}$/.test(edu.year) && Number(edu.year) >= 1970 && Number(edu.year) <= 2100
  const addEducation = () => {
    const year = Number(edu.year)
    if (!edu.field.trim() || !edu.institution.trim() || !Number.isInteger(year) || year < 1970 || year > 2100) return
    const entry: EducationEntry = {
      id: `edu-${crypto.randomUUID().slice(0, 8)}`,
      level: edu.level,
      field: edu.field.trim(),
      institution: edu.institution.trim(),
      year,
    }
    saveProfile(userId, { education: [...profile.education, entry] })
    setEduOpen(false)
    setEdu({ ...edu, field: '', institution: '' })
    toast(t.profile.saved)
  }

  const removeEducation = (id: string) => {
    saveProfile(userId, { education: profile.education.filter((e) => e.id !== id) })
    toast(t.profile.saved)
  }

  return (
    <>
      <PageHeader
        title={t.profile.title}
        lead={t.profile.lead}
        actions={
          <Button variant="primary" icon={<Pencil size={15} aria-hidden="true" />} onClick={openEdit}>
            {t.profile.edit}
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-8">
          <div className="flex flex-wrap items-center gap-4 p-5">
            <Avatar user={user} size={56} />
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-semibold">{tx(user.name)}</h2>
              <p className="text-muted">
                {t.enums.category[profile.category]} · {t.enums.level[profile.educationLevel]}
                {tx(profile.city) ? ` · ${tx(profile.city)}` : ''}
              </p>
            </div>
          </div>
          <dl className="grid gap-x-8 gap-y-5 border-t border-rule p-5 sm:grid-cols-2">
            <div>
              <dt className="text-[13px] text-muted">{t.onb.stage}</dt>
              <dd className="mt-0.5">{tx(profile.stage) || '—'}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted">{t.profile.goal}</dt>
              <dd className="mt-0.5">{tx(profile.primaryGoal) || '—'}</dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted">{t.profile.interests}</dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {profile.interests.length > 0 ? profile.interests.map((k) => <Pill key={k}>{t.enums.interest[k]}</Pill>) : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted">{t.profile.skills}</dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {profile.skills.length > 0 ? (
                  profile.skills.map((s) => <Pill key={tx(s)}>{tx(s)}</Pill>)
                ) : (
                  <button type="button" onClick={openEdit} className="text-[14px] font-medium text-teal underline-offset-4 hover:underline">
                    {t.profile.addSkills}
                  </button>
                )}
              </dd>
            </div>
          </dl>
        </Panel>

        <Panel className="lg:col-span-4">
          <PanelHeader title={t.dash.profileTitle} />
          <div className="px-5 pt-3 pb-5">
            <p className="num text-[30px] leading-tight font-semibold">{fmt.percent(completeness.percent)}</p>
            <ProgressBar value={completeness.percent} label={t.dash.profileTitle} className="mt-2" />
            <ul className="mt-4 flex flex-col gap-1.5 text-[14px]">
              {completeness.items.map((item) => (
                <li key={item.key} className={cn('flex items-center justify-between gap-3', item.done && 'text-muted')}>
                  {t.dash.completeness[item.key]}
                  <span className={cn('text-[13px]', item.done ? 'text-positive' : 'text-faint')}>{item.done ? t.common.done : t.common.notDone}</span>
                </li>
              ))}
            </ul>
          </div>
        </Panel>

        <Panel className="lg:col-span-6">
          <PanelHeader
            title={t.profile.education}
            action={
              <Button size="sm" icon={<Plus size={15} aria-hidden="true" />} onClick={() => setEduOpen(true)}>
                {t.common.add}
              </Button>
            }
          />
          {profile.education.length === 0 ? (
            <div className="p-5">
              <EmptyState title={t.profile.noEducation} />
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-rule px-5 pb-3">
              {profile.education.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{tx(e.field)}</p>
                    <p className="text-[13px] text-muted">
                      {t.enums.level[e.level]} · {tx(e.institution)} · <span className="num">{e.year}</span>
                    </p>
                  </div>
                  <IconButton label={t.profile.removeEducation(tx(e.field))} onClick={() => setEduToRemove(e)}>
                    <Trash2 size={16} aria-hidden="true" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="lg:col-span-6">
          <PanelHeader title={t.profile.pastAssessments} />
          {attempts.length === 0 ? (
            <div className="p-5">
              <EmptyState title={t.assess.historyEmpty} />
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-rule px-5 pb-3">
              {attempts.slice(0, 5).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                  <Link to={`/app/beneficiary/reports/${a.id}`} className="min-w-0 truncate font-medium underline-offset-4 hover:underline">
                    {tx(a.titleSnapshot)}
                  </Link>
                  <span className="flex-none text-[13px] text-muted">{a.completedAt ? fmt.date(a.completedAt) : ''}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="lg:col-span-6">
          <PanelHeader title={t.profile.plans} />
          {goals.length === 0 ? (
            <div className="p-5">
              <EmptyState title={t.dash.noPlanTitle} />
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-rule px-5 pb-3">
              {goals.map((g) => {
                const p = goalProgress(g)
                return (
                  <li key={g.id} className="flex items-center justify-between gap-3 py-3">
                    <Link to="/app/beneficiary/plan" className="min-w-0 truncate font-medium underline-offset-4 hover:underline">
                      {tx(g.title)}
                    </Link>
                    <span className="num flex-none text-[13px] text-muted">{fmt.percent(p.percent)}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        <Panel className="lg:col-span-6">
          <PanelHeader title={t.profile.counselingLog} hint={t.profile.counselingHint(sessions.length, recommendations.length)} />
          {sessions.length === 0 ? (
            <div className="p-5">
              <EmptyState title={t.dash.noSession} />
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-rule px-5 pb-3">
              {sessions.slice(0, 5).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{tx(s.topic)}</p>
                    <p className="text-[13px] text-muted">
                      {fmt.date(s.startsAt)} · {t.enums.sessionMode[s.mode]}
                    </p>
                  </div>
                  <Pill tone={s.status === 'scheduled' ? 'accent' : s.status === 'completed' ? 'neutral' : 'warning'}>
                    {t.enums.sessionStatus[s.status]}
                  </Pill>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Modal
        open={editing}
        onOpenChange={setEditing}
        dirty={draft !== null && JSON.stringify(draft) !== draftBaseline.current}
        title={t.profile.edit}
        size="lg"
        footer={
          <>
            <Button onClick={() => setEditing(false)}>{t.common.cancel}</Button>
            <Button variant="primary" onClick={save}>
              {t.common.save}
            </Button>
          </>
        }
      >
        {draft ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t.onb.name} error={nameError}>
              {(p) => <Input {...p} maxLength={60} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />}
            </Field>
            <Field label={t.profile.city}>
              {(p) => <Input {...p} maxLength={40} value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} />}
            </Field>
            <Field label={t.onb.category}>
              {(p) => (
                <Select {...p} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value as BeneficiaryCategory })}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {t.enums.category[c]}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label={t.onb.level}>
              {(p) => (
                <Select {...p} value={draft.educationLevel} onChange={(e) => setDraft({ ...draft, educationLevel: e.target.value as EducationLevel })}>
                  {LEVELS.map((c) => (
                    <option key={c} value={c}>
                      {t.enums.level[c]}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label={t.onb.stage} className="sm:col-span-2">
              {(p) => <Input {...p} maxLength={80} value={draft.stage} onChange={(e) => setDraft({ ...draft, stage: e.target.value })} />}
            </Field>
            <Field label={t.profile.goal} className="sm:col-span-2">
              {(p) => (
                <Textarea {...p} rows={2} maxLength={200} value={draft.primaryGoal} onChange={(e) => setDraft({ ...draft, primaryGoal: e.target.value })} />
              )}
            </Field>
            <fieldset className="sm:col-span-2">
              <legend className="text-[13px] font-medium">{t.profile.interests}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {INTERESTS.map((key) => {
                  const selected = draft.interests.includes(key)
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          interests: selected ? draft.interests.filter((k) => k !== key) : [...draft.interests, key],
                        })
                      }
                      className={cn(
                        'inline-flex min-h-9 items-center rounded-full border px-3.5 text-[14px] transition-colors',
                        selected ? 'border-navy bg-navy text-white' : 'border-control hover:border-faint',
                      )}
                    >
                      {t.enums.interest[key]}
                    </button>
                  )
                })}
              </div>
            </fieldset>
            <Field label={t.profile.skills} hint={t.profile.skillsHint} className="sm:col-span-2">
              {(p) => (
                <TagInput
                  id={p.id}
                  values={draft.skills}
                  onChange={(skills) => setDraft({ ...draft, skills })}
                  placeholder={t.profile.skillPlaceholder}
                  addLabel={t.common.add}
                  removeLabel={t.common.remove}
                />
              )}
            </Field>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={eduToRemove !== null}
        onOpenChange={(open) => !open && setEduToRemove(null)}
        title={t.profile.removeEducationTitle}
        description={t.profile.removeEducationBody(tx(eduToRemove?.field))}
        confirmLabel={t.common.delete}
        danger
        onConfirm={() => {
          if (eduToRemove) removeEducation(eduToRemove.id)
        }}
      />

      <Modal
        open={eduOpen}
        onOpenChange={setEduOpen}
        dirty={edu.field.trim() !== '' || edu.institution.trim() !== ''}
        title={t.profile.addEducation}
        footer={
          <>
            <Button onClick={() => setEduOpen(false)}>{t.common.cancel}</Button>
            <Button variant="primary" onClick={addEducation} disabled={!edu.field.trim() || !edu.institution.trim() || !yearValid}>
              {t.common.save}
            </Button>
          </>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t.onb.level}>
            {(p) => (
              <Select {...p} value={edu.level} onChange={(e) => setEdu({ ...edu, level: e.target.value as EducationLevel })}>
                {LEVELS.map((c) => (
                  <option key={c} value={c}>
                    {t.enums.level[c]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={t.profile.year} error={edu.year.length > 0 && !yearValid ? t.profile.errYear : undefined}>
            {(p) => (
              <Input {...p} inputMode="numeric" maxLength={4} value={edu.year} onChange={(e) => setEdu({ ...edu, year: e.target.value.replace(/\D/g, '') })} />
            )}
          </Field>
          <Field label={t.profile.field}>
            {(p) => <Input {...p} maxLength={60} value={edu.field} onChange={(e) => setEdu({ ...edu, field: e.target.value })} />}
          </Field>
          <Field label={t.profile.institution}>
            {(p) => <Input {...p} maxLength={60} value={edu.institution} onChange={(e) => setEdu({ ...edu, institution: e.target.value })} />}
          </Field>
        </div>
        <p className="mt-4 text-[13px] text-faint" lang={lang}>
          {t.profile.demoNote}
        </p>
      </Modal>
    </>
  )
}
