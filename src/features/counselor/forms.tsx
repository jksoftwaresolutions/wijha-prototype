import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import { Button, Field, IconButton, Input, Modal, Segmented, Select, TagInput, Textarea, focusFirstInvalid } from '@/components/ui'
import type { CareerGoal, CareerRecommendation, ID, Priority, RecommendationCategory, Text } from '@/domain/types'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { useSettings } from '@/store/settings'

const REC_CATEGORIES: RecommendationCategory[] = ['education', 'skills', 'experience', 'exploration', 'wellbeing']
const PRIORITIES: Priority[] = ['high', 'medium', 'low']

export function RecommendationDialog({
  open,
  onOpenChange,
  beneficiaryId,
  counselorId,
  editing,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  beneficiaryId: ID
  counselorId: ID
  editing?: CareerRecommendation
}) {
  const { t, tx } = useI18n()
  const save = useDb((s) => s.saveRecommendation)
  const toast = useSettings((s) => s.toast)
  const [text, setText] = useState('')
  const [category, setCategory] = useState<RecommendationCategory>('skills')
  const [priority, setPriority] = useState<Priority>('medium')
  const [error, setError] = useState<string | undefined>()

  useEffect(() => {
    if (!open) return
    setText(tx(editing?.text))
    setCategory(editing?.category ?? 'skills')
    setPriority(editing?.priority ?? 'medium')
    setError(undefined)
    // Reset only when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing?.id])

  const submit = () => {
    const parsed = z.string().trim().min(10, t.counselor.errRecText).max(600, t.counselor.errRecText).safeParse(text)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message)
      focusFirstInvalid()
      return
    }
    save({ id: editing?.id, beneficiaryId, counselorId, text: parsed.data, category, priority })
    toast(editing ? t.counselor.recUpdated : t.counselor.recSaved)
    onOpenChange(false)
  }

  const dirty =
    text.trim() !== tx(editing?.text).trim() ||
    category !== (editing?.category ?? 'skills') ||
    priority !== (editing?.priority ?? 'medium')

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      dirty={dirty}
      title={editing ? t.counselor.editRec : t.counselor.addRec}
      description={t.counselor.recDialogHint}
      footer={
        <>
          <Button onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
          <Button variant="primary" onClick={submit}>
            {t.counselor.saveRec}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <Field label={t.counselor.recText} error={error}>
          {(p) => <Textarea {...p} rows={5} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} />}
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t.counselor.recCategory}>
            {(p) => (
              <Select {...p} value={category} onChange={(e) => setCategory(e.target.value as RecommendationCategory)}>
                {REC_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t.enums.recCategory[c]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium">{t.counselor.priority}</span>
            <Segmented
              label={t.counselor.priority}
              value={priority}
              onChange={setPriority}
              options={PRIORITIES.map((p) => ({ value: p, label: t.enums.priority[p] }))}
              className="self-start"
            />
          </div>
        </div>
      </div>
    </Modal>
  )
}

interface TaskDraft {
  key: string
  id?: ID
  title: Text
}

/** The career-plan builder: one goal with its skills, steps and resources. */
export function GoalDialog({
  open,
  onOpenChange,
  beneficiaryId,
  counselorId,
  editing,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  beneficiaryId: ID
  counselorId: ID
  editing?: CareerGoal
}) {
  const { t, tx, lang } = useI18n()
  const save = useDb((s) => s.saveGoal)
  const programs = useDb((s) => s.db.trainingPrograms)
  const toast = useSettings((s) => s.toast)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [weeks, setWeeks] = useState('8')
  const [priority, setPriority] = useState<Priority>('medium')
  const [paused, setPaused] = useState<'active' | 'paused'>('active')
  const [skills, setSkills] = useState<Text[]>([])
  const [resources, setResources] = useState<Text[]>([])
  const [tasks, setTasks] = useState<TaskDraft[]>([])
  const [errors, setErrors] = useState<{ title?: string; weeks?: string; tasks?: string }>({})

  useEffect(() => {
    if (!open) return
    setTitle(tx(editing?.title))
    setDescription(tx(editing?.description))
    setWeeks(String(editing?.durationWeeks ?? 8))
    setPriority(editing?.priority ?? 'medium')
    setPaused(editing?.status === 'paused' ? 'paused' : 'active')
    setSkills(editing?.skills ?? [])
    setResources(editing?.resources ?? [])
    setTasks(
      editing
        ? editing.tasks.map((task) => ({ key: task.id, id: task.id, title: task.title }))
        : [
            { key: 'new-1', title: '' },
            { key: 'new-2', title: '' },
          ],
    )
    setErrors({})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing?.id])

  const submit = () => {
    const cleanTasks = tasks.filter((task) => tx(task.title).trim().length > 0)
    const next: typeof errors = {}
    if (title.trim().length < 4) next.title = t.counselor.errGoalTitle
    const n = Number(weeks)
    if (!Number.isInteger(n) || n < 1 || n > 104) next.weeks = t.counselor.errWeeks
    if (cleanTasks.length === 0) next.tasks = t.counselor.errTasks
    setErrors(next)
    if (Object.keys(next).length > 0) {
      focusFirstInvalid()
      return
    }

    save({
      id: editing?.id,
      beneficiaryId,
      counselorId,
      title: title.trim(),
      description: description.trim(),
      durationWeeks: n,
      priority,
      status: paused === 'paused' ? 'paused' : 'not_started',
      skills: skills.map((s) => tx(s)),
      resources: resources.map((r) => tx(r)),
      tasks: cleanTasks.map((task) => ({
        id: task.id,
        title: typeof task.title === 'string' ? task.title.trim() : task.title,
      })),
    })
    toast(editing ? t.counselor.goalUpdated : t.counselor.goalSaved)
    onOpenChange(false)
  }

  const setTaskTitle = (key: string, value: string) =>
    setTasks((list) => list.map((task) => (task.key === key ? { ...task, title: value } : task)))

  const snapshot = JSON.stringify({
    title,
    description,
    weeks,
    priority,
    paused,
    skills: skills.map((s) => tx(s)),
    resources: resources.map((r) => tx(r)),
    tasks: tasks.map((task) => tx(task.title)),
  })
  const initialSnapshot = JSON.stringify({
    title: tx(editing?.title),
    description: tx(editing?.description),
    weeks: String(editing?.durationWeeks ?? 8),
    priority: editing?.priority ?? 'medium',
    paused: editing?.status === 'paused' ? 'paused' : 'active',
    skills: (editing?.skills ?? []).map((s) => tx(s)),
    resources: (editing?.resources ?? []).map((r) => tx(r)),
    tasks: editing ? editing.tasks.map((task) => tx(task.title)) : ['', ''],
  })

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      dirty={snapshot !== initialSnapshot}
      title={editing ? t.counselor.editGoal : t.counselor.addGoal}
      description={t.counselor.goalDialogHint}
      size="lg"
      footer={
        <>
          <Button onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
          <Button variant="primary" onClick={submit}>
            {t.counselor.saveGoal}
          </Button>
        </>
      }
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.counselor.goalTitle} error={errors.title} className="sm:col-span-2">
          {(p) => <Input {...p} maxLength={90} value={title} onChange={(e) => setTitle(e.target.value)} />}
        </Field>
        <Field label={t.counselor.goalDescription} className="sm:col-span-2">
          {(p) => <Textarea {...p} rows={2} maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} />}
        </Field>
        <Field label={t.counselor.goalWeeks} error={errors.weeks}>
          {(p) => (
            <Input {...p} inputMode="numeric" maxLength={3} value={weeks} onChange={(e) => setWeeks(e.target.value.replace(/\D/g, ''))} />
          )}
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium">{t.counselor.priority}</span>
          <Segmented
            label={t.counselor.priority}
            value={priority}
            onChange={setPriority}
            options={PRIORITIES.map((p) => ({ value: p, label: t.enums.priority[p] }))}
            className="self-start"
          />
        </div>

        <fieldset className="sm:col-span-2" data-invalid={errors.tasks ? 'true' : undefined}>
          <legend className="text-[13px] font-medium">{t.counselor.goalTasks}</legend>
          <ul className="mt-2 flex flex-col gap-2">
            {tasks.map((task, i) => (
              <li key={task.key} className="flex items-center gap-2">
                <span className="num w-5 flex-none text-center text-[13px] text-faint" aria-hidden="true">
                  {i + 1}
                </span>
                <Input
                  aria-label={t.counselor.taskN(i + 1)}
                  placeholder={t.counselor.taskPlaceholder}
                  maxLength={120}
                  value={tx(task.title)}
                  onChange={(e) => setTaskTitle(task.key, e.target.value)}
                />
                <IconButton
                  label={t.counselor.removeTask(i + 1)}
                  onClick={() => setTasks((list) => list.filter((x) => x.key !== task.key))}
                  className="size-10"
                >
                  <Trash2 size={16} aria-hidden="true" />
                </IconButton>
              </li>
            ))}
          </ul>
          {errors.tasks ? (
            <p role="alert" className="mt-2 text-[13px] text-negative">
              {errors.tasks}
            </p>
          ) : null}
          <Button
            size="sm"
            className="mt-3"
            icon={<Plus size={15} aria-hidden="true" />}
            onClick={() => setTasks((list) => [...list, { key: `new-${crypto.randomUUID().slice(0, 6)}`, title: '' }])}
          >
            {t.counselor.addTask}
          </Button>
        </fieldset>

        <Field label={t.plan.skills} hint={t.counselor.enterHint} className="sm:col-span-2">
          {(p) => (
            <TagInput
              id={p.id}
              values={skills}
              onChange={setSkills}
              placeholder={t.counselor.skillPlaceholder}
              addLabel={t.common.add}
              removeLabel={t.common.remove}
            />
          )}
        </Field>

        <div className="sm:col-span-2">
          <Field label={t.plan.resources} hint={t.counselor.enterHint}>
            {(p) => (
              <TagInput
                id={p.id}
                values={resources}
                onChange={setResources}
                placeholder={t.counselor.resourcePlaceholder}
                addLabel={t.common.add}
                removeLabel={t.common.remove}
              />
            )}
          </Field>
          <Field label={t.counselor.fromCatalog} className="mt-3">
            {(p) => (
              <Select
                {...p}
                value=""
                onChange={(e) => {
                  const program = programs.find((x) => x.id === e.target.value)
                  if (!program) return
                  const label = `${program.title[lang]} (${t.common.weeks(program.weeks)})`
                  if (!resources.some((r) => tx(r) === label)) setResources([...resources, label])
                }}
              >
                <option value="">{t.counselor.pickProgram}</option>
                {programs.map((program) => (
                  <option key={program.id} value={program.id}>
                    {program.title[lang]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <span className="text-[13px] font-medium">{t.counselor.goalState}</span>
          <Segmented
            label={t.counselor.goalState}
            value={paused}
            onChange={setPaused}
            options={[
              { value: 'active', label: t.counselor.stateActive },
              { value: 'paused', label: t.counselor.statePaused },
            ]}
            className="self-start"
          />
          <p className="text-[13px] text-faint">{t.counselor.stateHint}</p>
        </div>
      </div>
    </Modal>
  )
}
