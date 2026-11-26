import { Eye, Pencil, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useUrlState } from '@/app/useUrlState'
import { PreviewNotice } from '@/components/AppShell'
import {
  Avatar,
  Button,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  PageHeader,
  Panel,
  Pill,
  Segmented,
  Select,
  type Tone,
} from '@/components/ui'
import { DIMENSIONS } from '@/data/catalog'
import { planProgress } from '@/domain/plan'
import type { Role, Text, User, UserStatus } from '@/domain/types'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { completedAttempts, goalsOf, profileOf, userById } from '@/store/selectors'
import { useSettings } from '@/store/settings'

const STATUS_TONE: Record<UserStatus, Tone> = { active: 'positive', invited: 'warning', suspended: 'negative' }
const STATUSES: UserStatus[] = ['active', 'invited', 'suspended']
const ROLE_FILTERS: readonly (Role | 'all')[] = ['all', 'beneficiary', 'counselor', 'admin']

export function AdminUsers() {
  const { t, tx, fmt, lang } = useI18n()
  const db = useDb((s) => s.db)
  const updateUser = useDb((s) => s.updateUser)
  const toast = useSettings((s) => s.toast)
  const [query, setQuery] = useUrlState<string>('q', '')
  const [role, setRole] = useUrlState<Role | 'all'>('role', 'all', ROLE_FILTERS)
  const [viewing, setViewing] = useState<User | null>(null)
  const [editing, setEditing] = useState<User | null>(null)
  const [draft, setDraft] = useState<{ name: string; status: UserStatus }>({ name: '', status: 'active' })

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return db.users
      .filter((u) => role === 'all' || u.role === role)
      .filter((u) => {
        if (!q) return true
        const name = u.name
        // Search both languages of a seeded name.
        const haystack = typeof name === 'string' ? name : `${name.ar} ${name.en}`
        return haystack.toLowerCase().includes(q)
      })
      .sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt))
  }, [db.users, query, role])

  const openEdit = (user: User) => {
    setDraft({ name: tx(user.name), status: user.status })
    setEditing(user)
  }
  const save = () => {
    if (!editing || draft.name.trim().length < 2) return
    const name: Text = draft.name.trim() === tx(editing.name) ? editing.name : draft.name.trim()
    updateUser(editing.id, { name, status: draft.status })
    setEditing(null)
    toast(t.admin.userSaved)
  }

  const cols = 'lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1.4fr)_110px_minmax(0,1fr)_84px]'
  const viewedProfile = viewing ? profileOf(db, viewing.id) : undefined
  const viewedAttempts = viewing ? completedAttempts(db, viewing.id) : []
  const viewedGoals = viewing ? goalsOf(db, viewing.id) : []

  return (
    <>
      <PageHeader title={t.admin.usersTitle} lead={t.admin.usersLead(db.users.length)} />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72">
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-faint" />
          <Input
            type="search"
            aria-label={t.admin.searchUsers}
            placeholder={t.admin.searchUsers}
            value={query}
            maxLength={60}
            onChange={(e) => setQuery(e.target.value)}
            className="ps-9"
          />
        </div>
        <div className="max-w-full overflow-x-auto">
          <Segmented<Role | 'all'>
            label={t.admin.filterRole}
            value={role}
            onChange={setRole}
            options={[
              { value: 'all', label: t.common.all },
              { value: 'beneficiary', label: t.enums.rolePlural.beneficiary },
              { value: 'counselor', label: t.enums.rolePlural.counselor },
              { value: 'admin', label: t.enums.rolePlural.admin },
            ]}
          />
        </div>
        <p className="num ms-auto text-[13px] text-muted" aria-live="polite">
          {t.admin.showing(rows.length, db.users.length)}
        </p>
      </div>

      <Panel>
        <div aria-hidden="true" className={`hidden gap-4 px-5 py-3 text-[12px] text-muted lg:grid ${cols}`}>
          <span>{t.admin.colName}</span>
          <span>{t.admin.colRole}</span>
          <span>{t.admin.colGroup}</span>
          <span>{t.admin.colStatus}</span>
          <span>{t.admin.colLastActive}</span>
          <span className="sr-only">{t.admin.colActions}</span>
        </div>
        {rows.length === 0 ? (
          <div className="p-5">
            <EmptyState title={t.admin.noUsers} />
          </div>
        ) : (
          <ul className="divide-y divide-rule border-t border-rule max-lg:border-t-0">
            {rows.map((u) => (
              <li key={u.id} className={`grid items-center gap-x-4 gap-y-1 px-5 py-3 max-lg:grid-cols-[minmax(0,1fr)_auto] ${cols}`}>
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar user={u} size={34} />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{tx(u.name)}</p>
                    <p className="truncate text-[13px] text-muted lg:hidden">
                      {t.enums.role[u.role]}
                      {u.category ? ` · ${t.enums.category[u.category]}` : ''} · {fmt.relative(u.lastActiveAt)}
                    </p>
                  </div>
                </div>
                <p className="max-lg:hidden">
                  <span className="sr-only">{t.admin.colRole}: </span>
                  {t.enums.role[u.role]}
                </p>
                <p className="truncate text-muted max-lg:hidden">
                  <span className="sr-only">{t.admin.colGroup}: </span>
                  {u.category ? t.enums.category[u.category] : <span className="text-faint">—</span>}
                </p>
                <div className="max-lg:hidden">
                  <span className="sr-only">{t.admin.colStatus}: </span>
                  <Pill tone={STATUS_TONE[u.status]}>{t.enums.userStatus[u.status]}</Pill>
                </div>
                <p className="text-[13px] text-muted max-lg:hidden">
                  <span className="sr-only">{t.admin.colLastActive}: </span>
                  {fmt.relative(u.lastActiveAt)}
                </p>
                <div className="flex items-center justify-end">
                  <span className="me-1 lg:hidden">
                    <Pill tone={STATUS_TONE[u.status]}>{t.enums.userStatus[u.status]}</Pill>
                  </span>
                  <IconButton label={t.admin.viewUser(tx(u.name))} onClick={() => setViewing(u)}>
                    <Eye size={16} aria-hidden="true" />
                  </IconButton>
                  <IconButton label={t.admin.editUser(tx(u.name))} onClick={() => openEdit(u)}>
                    <Pencil size={16} aria-hidden="true" />
                  </IconButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Modal open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)} title={tx(viewing?.name)} description={viewing ? t.enums.role[viewing.role] : undefined}>
        {viewing ? (
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-[14px]">
            <div>
              <dt className="text-[13px] text-muted">{t.admin.colStatus}</dt>
              <dd className="mt-1">
                <Pill tone={STATUS_TONE[viewing.status]}>{t.enums.userStatus[viewing.status]}</Pill>
              </dd>
            </div>
            <div>
              <dt className="text-[13px] text-muted">{t.admin.colLastActive}</dt>
              <dd className="mt-1">{fmt.date(viewing.lastActiveAt)}</dd>
            </div>
            {viewing.role === 'beneficiary' ? (
              <>
                <div>
                  <dt className="text-[13px] text-muted">{t.admin.colGroup}</dt>
                  <dd className="mt-1">{viewing.category ? t.enums.category[viewing.category] : '—'}</dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted">{t.report.counselor}</dt>
                  <dd className="mt-1">{tx(userById(db, viewedProfile?.counselorId ?? '')?.name) || '—'}</dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted">{t.admin.kpiAssessments}</dt>
                  <dd className="num mt-1">{viewedAttempts.length}</dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted">{t.counselor.planProgress}</dt>
                  <dd className="num mt-1">{viewedGoals.length > 0 ? fmt.percent(planProgress(viewedGoals).percent) : '—'}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[13px] text-muted">{t.counselor.colTop}</dt>
                  <dd className="mt-1">
                    {viewedAttempts[0]?.result?.topDimensions.map((d) => DIMENSIONS[d].name[lang]).join(t.common.comma) || '—'}
                  </dd>
                </div>
              </>
            ) : viewing.role === 'counselor' ? (
              <div className="col-span-2">
                <dt className="text-[13px] text-muted">{t.counselor.kpiCaseload}</dt>
                <dd className="num mt-1">{db.beneficiaryProfiles.filter((p) => p.counselorId === viewing.id).length}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}
      </Modal>

      <Modal
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={t.admin.editUserTitle}
        description={t.admin.editUserHint}
        footer={
          <>
            <Button onClick={() => setEditing(null)}>{t.common.cancel}</Button>
            <Button variant="primary" onClick={save} disabled={draft.name.trim().length < 2}>
              {t.common.save}
            </Button>
          </>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t.admin.colName}>
            {(p) => <Input {...p} maxLength={60} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />}
          </Field>
          <Field label={t.admin.colStatus}>
            {(p) => (
              <Select {...p} value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as UserStatus })}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t.enums.userStatus[s]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
      </Modal>
    </>
  )
}

/* ---------- Career content ---------- */

type ContentTab = 'careers' | 'specializations' | 'programs' | 'resources'
const CONTENT_TABS: readonly ContentTab[] = ['careers', 'specializations', 'programs', 'resources']

export function AdminContent() {
  const { t, lang } = useI18n()
  const db = useDb((s) => s.db)
  const [tab, setTab] = useUrlState<ContentTab>('tab', 'careers', CONTENT_TABS)
  const [openCareer, setOpenCareer] = useState<string | null>(null)
  const career = db.careers.find((c) => c.id === openCareer)

  const counts: Record<ContentTab, number> = {
    careers: db.careers.length,
    specializations: db.specializations.length,
    programs: db.trainingPrograms.length,
    resources: db.resources.length,
  }

  return (
    <>
      <PageHeader title={t.admin.contentTitle} lead={t.admin.contentLead} />
      <PreviewNotice>{t.admin.contentNotice}</PreviewNotice>

      <div className="mb-4 max-w-full overflow-x-auto">
        <Segmented<ContentTab>
          label={t.admin.contentTitle}
          value={tab}
          onChange={setTab}
          options={(Object.keys(counts) as ContentTab[]).map((key) => ({ value: key, label: `${t.admin.contentTab[key]} (${counts[key]})` }))}
        />
      </div>

      <Panel>
        {tab === 'careers' ? (
          <ul className="divide-y divide-rule">
            {db.careers.map((c) => (
              <li key={c.id} className="grid items-center gap-x-6 gap-y-1.5 px-5 py-3.5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_auto]">
                <div className="min-w-0">
                  <p className="font-medium">{c.title[lang]}</p>
                  <p className="truncate text-[13px] text-muted">
                    {t.enums.field[c.field]} · {t.enums.level[c.typicalEducation]}
                  </p>
                </div>
                <p className="flex flex-wrap gap-1.5">
                  {Object.entries(c.profile).map(([key, weight]) => (
                    <Pill key={key} tone={weight === 3 ? 'accent' : 'neutral'}>
                      {DIMENSIONS[key as keyof typeof DIMENSIONS].short[lang]} <span className="num ms-1 opacity-75">×{weight}</span>
                    </Pill>
                  ))}
                </p>
                <Button size="sm" onClick={() => setOpenCareer(c.id)}>
                  {t.common.view}
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        {tab === 'specializations' ? (
          <ul className="divide-y divide-rule">
            {db.specializations.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="font-medium">{s.title[lang]}</p>
                  <p className="text-[13px] text-muted">
                    {t.enums.field[s.field]} · {t.enums.level[s.level]}
                  </p>
                </div>
                <div className="text-end">
                  <p className="num text-[14px]">{t.common.years(s.durationYears)}</p>
                  <p className="num text-[13px] text-muted">{t.admin.linkedCareers(db.careers.filter((c) => c.specializationIds.includes(s.id)).length)}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
        {tab === 'programs' ? (
          <ul className="divide-y divide-rule">
            {db.trainingPrograms.map((p) => (
              <li key={p.id} className="grid items-center gap-x-6 gap-y-1.5 px-5 py-3.5 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1.2fr)_90px]">
                <div className="min-w-0">
                  <p className="font-medium">{p.title[lang]}</p>
                  <p className="truncate text-[13px] text-muted">
                    {p.provider[lang]} · {t.enums.programMode[p.mode]}
                  </p>
                </div>
                <p className="flex flex-wrap gap-1.5">
                  {p.builds.map((d) => (
                    <Pill key={d}>{DIMENSIONS[d].short[lang]}</Pill>
                  ))}
                </p>
                <p className="num text-[14px] md:text-end">{t.common.weeks(p.weeks)}</p>
              </li>
            ))}
          </ul>
        ) : null}
        {tab === 'resources' ? (
          <ul className="divide-y divide-rule">
            {db.resources.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="font-medium">{r.title[lang]}</p>
                  <p className="text-[13px] text-muted">
                    {t.enums.resourceKind[r.kind]} · {t.admin.forAudience(t.enums.rolePlural[r.audience])}
                  </p>
                </div>
                <p className="num text-[14px] text-muted">{t.assess.minutes(r.minutes)}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </Panel>

      <Modal open={!!career} onOpenChange={(open) => !open && setOpenCareer(null)} title={career?.title[lang] ?? ''} description={career?.summary[lang]}>
        {career ? (
          <div className="flex flex-col gap-5 text-[14px]">
            <div>
              <h3 className="text-[13px] font-medium text-muted">{t.admin.ruleRow}</h3>
              <ul className="mt-2 flex flex-col gap-2">
                {Object.entries(career.profile).map(([key, weight]) => (
                  <li key={key} className="grid grid-cols-[120px_minmax(0,1fr)_28px] items-center gap-3">
                    <span>{DIMENSIONS[key as keyof typeof DIMENSIONS].name[lang]}</span>
                    <span className="h-1.5 rounded-full bg-active" aria-hidden="true">
                      <span className="block h-full rounded-full bg-teal" style={{ width: `${((weight ?? 0) / 3) * 100}%` }} />
                    </span>
                    <span className="num text-end font-semibold">×{weight}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[13px] text-faint">{t.admin.ruleNote}</p>
            </div>
            <div>
              <h3 className="text-[13px] font-medium text-muted">{t.report.relatedMajors}</h3>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {career.specializationIds.map((id) => {
                  const s = db.specializations.find((x) => x.id === id)
                  return s ? (
                    <li key={id}>
                      <Pill>{s.title[lang]}</Pill>
                    </li>
                  ) : null
                })}
              </ul>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  )
}
