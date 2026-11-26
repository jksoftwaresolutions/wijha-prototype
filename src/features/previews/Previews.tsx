import { Plus, Search, Send } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { DEMO_USER } from '@/app/session'
import { PreviewNotice } from '@/components/AppShell'
import {
  Avatar,
  Button,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Panel,
  PanelHeader,
  Pill,
  Segmented,
  Select,
  cn,
} from '@/components/ui'
import { DIMENSIONS } from '@/data/catalog'
import type { CareerField, OpportunityKind, Role, SessionMode } from '@/domain/types'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { goalsOf, latestAttempt, profileOf, userById } from '@/store/selectors'
import { useSettings } from '@/store/settings'

/* ---------- Counseling sessions ---------- */

const MODES: SessionMode[] = ['video', 'in_person', 'phone']
const SLOT_HOURS = [9, 10, 11, 13, 14, 15]

export function Sessions({ role }: { role: Extract<Role, 'beneficiary' | 'counselor'> }) {
  const { t, tx, fmt } = useI18n()
  const db = useDb((s) => s.db)
  const bookSession = useDb((s) => s.bookSession)
  const cancelSession = useDb((s) => s.cancelSession)
  const toast = useSettings((s) => s.toast)
  const userId = DEMO_USER[role]
  const profile = role === 'beneficiary' ? profileOf(db, userId) : undefined

  const [open, setOpen] = useState(false)
  const [day, setDay] = useState(2)
  const [hour, setHour] = useState(10)
  const [mode, setMode] = useState<SessionMode>('video')
  const [topic, setTopic] = useState('')

  const mine = db.sessions.filter((s) => (role === 'beneficiary' ? s.beneficiaryId === userId : s.counselorId === userId))
  const nowIso = new Date().toISOString()
  const upcoming = mine.filter((s) => s.status === 'scheduled' && s.startsAt >= nowIso).sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  const past = mine.filter((s) => !(s.status === 'scheduled' && s.startsAt >= nowIso)).sort((a, b) => b.startsAt.localeCompare(a.startsAt))

  // The next seven working days as bookable dates.
  const days = useMemo(() => {
    const list: Date[] = []
    const cursor = new Date()
    cursor.setHours(0, 0, 0, 0)
    while (list.length < 7) {
      cursor.setDate(cursor.getDate() + 1)
      if (cursor.getDay() !== 5 && cursor.getDay() !== 6) list.push(new Date(cursor))
    }
    return list
  }, [])

  const slotTaken = (d: Date, h: number) => {
    const at = new Date(d)
    at.setHours(h, 0, 0, 0)
    return db.sessions.some((s) => s.status === 'scheduled' && s.counselorId === profile?.counselorId && s.startsAt === at.toISOString())
  }

  const book = () => {
    const date = days[day]
    if (!date || !profile || topic.trim().length < 4 || slotTaken(date, hour)) return
    const at = new Date(date)
    at.setHours(hour, 0, 0, 0)
    bookSession({ beneficiaryId: userId, counselorId: profile.counselorId, startsAt: at.toISOString(), mode, topic: topic.trim().slice(0, 120) })
    setOpen(false)
    setTopic('')
    toast(t.sessions.booked)
  }

  const row = (s: (typeof mine)[number], canCancel: boolean) => {
    const other = userById(db, role === 'beneficiary' ? s.counselorId : s.beneficiaryId)
    return (
      <li key={s.id} className="grid grid-cols-[84px_minmax(0,1fr)_auto] items-center gap-x-4 px-5 py-3.5">
        <div className="leading-tight">
          <p className="font-medium">{fmt.dateShort(s.startsAt)}</p>
          <p className="num text-[13px] text-muted">{fmt.time(s.startsAt)}</p>
        </div>
        <div className="flex min-w-0 items-center gap-3">
          {other ? <Avatar user={other} size={34} /> : null}
          <div className="min-w-0">
            <p className="truncate font-medium">{tx(s.topic)}</p>
            <p className="truncate text-[13px] text-muted">
              {tx(other?.name)} · {t.enums.sessionMode[s.mode]} · {t.sessions.minutes(s.durationMinutes)}
            </p>
          </div>
        </div>
        {canCancel ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              cancelSession(s.id)
              toast(t.sessions.cancelled)
            }}
          >
            {t.common.cancel}
          </Button>
        ) : (
          <Pill tone={s.status === 'completed' ? 'neutral' : s.status === 'cancelled' ? 'warning' : 'accent'}>{t.enums.sessionStatus[s.status]}</Pill>
        )}
      </li>
    )
  }

  return (
    <>
      <PageHeader
        title={t.sessions.title}
        lead={t.sessions.lead(upcoming.length)}
        actions={
          role === 'beneficiary' ? (
            <Button variant="primary" icon={<Plus size={16} aria-hidden="true" />} onClick={() => setOpen(true)}>
              {t.sessions.book}
            </Button>
          ) : undefined
        }
      />
      <PreviewNotice>{t.sessions.notice}</PreviewNotice>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader title={t.sessions.upcoming} />
          {upcoming.length === 0 ? (
            <div className="p-5">
              <EmptyState title={t.dash.noSession} />
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-rule">{upcoming.map((s) => row(s, true))}</ul>
          )}
        </Panel>
        <Panel>
          <PanelHeader title={t.sessions.past} />
          {past.length === 0 ? (
            <div className="p-5">
              <EmptyState title={t.sessions.noPast} />
            </div>
          ) : (
            <ul className="mt-2 divide-y divide-rule">{past.slice(0, 8).map((s) => row(s, false))}</ul>
          )}
        </Panel>
      </div>

      <Modal
        open={open}
        onOpenChange={setOpen}
        dirty={topic.trim() !== ''}
        title={t.sessions.book}
        description={t.sessions.bookHint(tx(userById(db, profile?.counselorId ?? '')?.name))}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>{t.common.cancel}</Button>
            <Button variant="primary" onClick={book} disabled={topic.trim().length < 4 || (days[day] ? slotTaken(days[day], hour) : true)}>
              {t.sessions.confirm}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <fieldset>
            <legend className="text-[13px] font-medium">{t.sessions.day}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {days.map((d, i) => (
                <button
                  key={d.toISOString()}
                  type="button"
                  aria-pressed={i === day}
                  onClick={() => setDay(i)}
                  className={cn(
                    'min-h-12 min-w-[68px] rounded-control border px-2 py-1 text-center leading-tight transition-colors',
                    i === day ? 'border-navy bg-navy text-white' : 'border-control hover:border-faint',
                  )}
                >
                  <span className="block text-[12px] opacity-80">{fmt.weekday(d)}</span>
                  <span className="block text-[14px] font-medium">{fmt.dateShort(d)}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-[13px] font-medium">{t.sessions.time}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {SLOT_HOURS.map((h) => {
                const at = new Date()
                at.setHours(h, 0, 0, 0)
                const taken = days[day] ? slotTaken(days[day], h) : false
                return (
                  <button
                    key={h}
                    type="button"
                    disabled={taken}
                    aria-pressed={h === hour}
                    onClick={() => setHour(h)}
                    className={cn(
                      'num min-h-10 rounded-control border px-3.5 text-[14px] transition-colors disabled:cursor-not-allowed disabled:bg-raised disabled:text-faint disabled:line-through',
                      h === hour && !taken ? 'border-navy bg-navy text-white' : 'border-control hover:border-faint',
                    )}
                  >
                    {fmt.time(at)}
                  </button>
                )
              })}
            </div>
          </fieldset>
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium">{t.sessions.mode}</span>
            <Segmented label={t.sessions.mode} value={mode} onChange={setMode} options={MODES.map((m) => ({ value: m, label: t.enums.sessionMode[m] }))} className="self-start" />
          </div>
          <Field label={t.sessions.topic} hint={t.sessions.topicHint}>
            {(p) => <Input {...p} maxLength={120} value={topic} onChange={(e) => setTopic(e.target.value)} />}
          </Field>
        </div>
      </Modal>
    </>
  )
}

/* ---------- Opportunities explorer ---------- */

const KINDS: OpportunityKind[] = ['job', 'internship', 'training', 'scholarship']

export function Opportunities({ role }: { role: Role }) {
  const { t, fmt, lang } = useI18n()
  const db = useDb((s) => s.db)
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<OpportunityKind | 'all'>('all')
  const [field, setField] = useState<CareerField | 'all'>('all')
  const [matchOnly, setMatchOnly] = useState(false)

  const top = role === 'beneficiary' ? (latestAttempt(db, DEMO_USER.beneficiary)?.result?.topDimensions ?? []) : []
  const fields = [...new Set(db.opportunities.map((o) => o.field))]

  const rows = db.opportunities
    .filter((o) => kind === 'all' || o.kind === kind)
    .filter((o) => field === 'all' || o.field === field)
    .filter((o) => !matchOnly || o.dimensions.some((d) => top.includes(d)))
    .filter((o) => {
      const q = query.trim().toLowerCase()
      if (!q) return true
      return `${o.title.ar} ${o.title.en} ${o.organization.ar} ${o.organization.en} ${o.city.ar} ${o.city.en}`.toLowerCase().includes(q)
    })
    .sort((a, b) => a.closesAt.localeCompare(b.closesAt))

  return (
    <>
      <PageHeader title={t.opps.title} lead={t.opps.lead} />
      <PreviewNotice>{t.opps.notice}</PreviewNotice>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72">
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-faint" />
          <Input type="search" aria-label={t.opps.search} placeholder={t.opps.search} maxLength={60} value={query} onChange={(e) => setQuery(e.target.value)} className="ps-9" />
        </div>
        <div className="max-w-full overflow-x-auto">
          <Segmented<OpportunityKind | 'all'>
            label={t.opps.kind}
            value={kind}
            onChange={setKind}
            options={[{ value: 'all', label: t.common.all }, ...KINDS.map((k) => ({ value: k, label: t.enums.opportunityKind[k] }))]}
          />
        </div>
        <Select aria-label={t.opps.field} value={field} onChange={(e) => setField(e.target.value as CareerField | 'all')} className="w-auto min-w-40">
          <option value="all">{t.opps.allFields}</option>
          {fields.map((f) => (
            <option key={f} value={f}>
              {t.enums.field[f]}
            </option>
          ))}
        </Select>
        {top.length > 0 ? (
          <button
            type="button"
            aria-pressed={matchOnly}
            onClick={() => setMatchOnly((v) => !v)}
            className={cn(
              'min-h-10 rounded-control border px-3.5 text-[14px] transition-colors',
              matchOnly ? 'border-teal bg-teal-soft font-medium text-teal-ink' : 'border-control bg-surface hover:border-faint',
            )}
          >
            {t.opps.matchMine}
          </button>
        ) : null}
        <p className="num ms-auto text-[13px] text-muted" aria-live="polite">
          {t.opps.count(rows.length)}
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState title={t.opps.empty} body={t.opps.emptyBody} />
      ) : (
        <Panel>
          <ul className="divide-y divide-rule">
            {rows.map((o) => {
              const matches = o.dimensions.filter((d) => top.includes(d))
              return (
                <li key={o.id} className="grid items-center gap-x-6 gap-y-1.5 px-5 py-4 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1.2fr)_150px]">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold">{o.title[lang]}</h2>
                      <Pill>{t.enums.opportunityKind[o.kind]}</Pill>
                    </div>
                    <p className="text-[13px] text-muted">
                      {o.organization[lang]} · {o.city[lang]} · {t.enums.field[o.field]}
                    </p>
                  </div>
                  <p className="flex flex-wrap items-center gap-1.5">
                    {o.dimensions.map((d) => (
                      <Pill key={d} tone={matches.includes(d) ? 'accent' : 'neutral'}>
                        {DIMENSIONS[d].short[lang]}
                      </Pill>
                    ))}
                    {matches.length > 0 ? <span className="text-[13px] text-teal-ink">{t.opps.matches}</span> : null}
                  </p>
                  <p className="text-[13px] text-muted md:text-end">{t.opps.closes(fmt.date(o.closesAt))}</p>
                </li>
              )
            })}
          </ul>
        </Panel>
      )}
    </>
  )
}

/* ---------- AI assistant: a scripted preview, not a model ---------- */

type PromptKey = 'explain' | 'nextStep' | 'prepare'
interface ChatMessage {
  id: number
  from: 'user' | 'assistant'
  text: string
}

export function Assistant() {
  const { t, tx, lang } = useI18n()
  const db = useDb((s) => s.db)
  const userId = DEMO_USER.beneficiary
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const nextId = useRef(1)
  const latest = latestAttempt(db, userId)
  const goals = goalsOf(db, userId)

  // Replies are templates filled from this user's own data. No model is called.
  const reply = (key: PromptKey): string => {
    const top = latest?.result?.topDimensions.map((d) => DIMENSIONS[d].name[lang]) ?? []
    if (key === 'explain') return top.length >= 2 ? t.assistant.replyExplain(top[0] ?? '', top[1] ?? '') : t.assistant.replyNoResult
    if (key === 'nextStep') {
      const task = goals.flatMap((g) => g.tasks).find((x) => !x.done)
      return task ? t.assistant.replyNextTask(tx(task.title)) : latest ? t.assistant.replyNoPlan : t.assistant.replyNoResult
    }
    return top.length > 0 && latest?.result?.topDimensions[0]
      ? t.assistant.replyPrepare(DIMENSIONS[latest.result.topDimensions[0]].discussionPrompt[lang])
      : t.assistant.replyNoResult
  }

  const ask = (key: PromptKey) =>
    setMessages((list) => [
      ...list,
      { id: nextId.current++, from: 'user', text: t.assistant.prompts[key] },
      { id: nextId.current++, from: 'assistant', text: reply(key) },
    ])

  return (
    <>
      <PageHeader title={t.assistant.title} lead={t.assistant.lead} />
      <PreviewNotice>{t.assistant.notice}</PreviewNotice>

      <Panel className="mx-auto flex max-w-3xl flex-col">
        <div className="flex min-h-[320px] flex-col gap-3 p-5" aria-live="polite">
          {messages.length === 0 ? (
            <div className="m-auto max-w-sm text-center">
              <p className="font-medium">{t.assistant.emptyTitle}</p>
              <p className="mt-1 text-[13px] text-muted">{t.assistant.emptyBody}</p>
            </div>
          ) : (
            messages.map((m) => (
              <p
                key={m.id}
                className={cn(
                  'page-in max-w-[85%] rounded-xl px-4 py-2.5',
                  m.from === 'user' ? 'self-end bg-navy text-white' : 'self-start bg-raised',
                )}
              >
                {m.from === 'assistant' ? <span className="mb-0.5 block text-[12px] text-faint">{t.assistant.scripted}</span> : null}
                {m.text}
              </p>
            ))
          )}
        </div>
        <div className="border-t border-rule p-4">
          <p className="mb-2 text-[13px] text-muted">{t.assistant.pick}</p>
          <div className="flex flex-wrap gap-2">
            {(['explain', 'nextStep', 'prepare'] as PromptKey[]).map((key) => (
              <Button key={key} size="sm" onClick={() => ask(key)} className="max-w-full whitespace-normal py-1.5 text-start">
                {t.assistant.prompts[key]}
              </Button>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <Input disabled aria-label={t.assistant.inputDisabled} placeholder={t.assistant.inputDisabled} />
            <Button disabled icon={<Send size={16} aria-hidden="true" className="rtl:-scale-x-100" />}>
              {t.assistant.send}
            </Button>
          </div>
        </div>
      </Panel>
    </>
  )
}

/* ---------- Roadmap: what the prototype does not build yet ---------- */

export function Roadmap() {
  const { t } = useI18n()
  return (
    <>
      <PageHeader title={t.roadmap.title} lead={t.roadmap.lead} />
      <div className="grid gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-7">
          <PanelHeader title={t.roadmap.plannedTitle} hint={t.roadmap.plannedHint} />
          <ul className="mt-3 divide-y divide-rule border-t border-rule">
            {t.roadmap.modules.map((m) => (
              <li key={m.name} className="grid gap-x-6 gap-y-1 px-5 py-4 sm:grid-cols-[180px_minmax(0,1fr)]">
                <div>
                  <h3 className="font-semibold">{m.name}</h3>
                  <p className="text-[13px] text-faint">{m.phase}</p>
                </div>
                <p className="text-muted">{m.body}</p>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel className="lg:col-span-5">
          <PanelHeader title={t.roadmap.builtTitle} hint={t.roadmap.builtHint} />
          <ul className="flex flex-col gap-2.5 p-5">
            {t.roadmap.built.map((line) => (
              <li key={line} className="flex gap-3">
                <span aria-hidden="true" className="mt-[0.6em] size-1.5 flex-none rounded-full bg-teal" />
                {line}
              </li>
            ))}
          </ul>
          <div className="border-t border-rule p-5">
            <h3 className="font-semibold">{t.roadmap.simulatedTitle}</h3>
            <ul className="mt-2 flex flex-col gap-2 text-muted">
              {t.roadmap.simulated.map((line) => (
                <li key={line} className="flex gap-3">
                  <span aria-hidden="true" className="mt-[0.6em] size-1.5 flex-none rounded-full bg-control" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </Panel>
      </div>
    </>
  )
}
