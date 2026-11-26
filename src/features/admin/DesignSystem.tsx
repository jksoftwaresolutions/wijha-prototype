import { Plus } from 'lucide-react'
import { useState } from 'react'
import { ProfileHexagon } from '@/components/charts'
import {
  Avatar,
  Button,
  Checkbox,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Panel,
  PanelHeader,
  Pill,
  ProgressBar,
  Segmented,
  Select,
  type Tone,
} from '@/components/ui'
import { useI18n } from '@/i18n'

const COLOURS: { token: string; hex: string; group: 'surface' | 'ink' | 'accent' | 'status' }[] = [
  { token: 'ground', hex: '#f2f4f7', group: 'surface' },
  { token: 'surface', hex: '#ffffff', group: 'surface' },
  { token: 'raised', hex: '#f7f8fa', group: 'surface' },
  { token: 'active', hex: '#e4e8ee', group: 'surface' },
  { token: 'line', hex: '#e1e5eb', group: 'surface' },
  { token: 'control', hex: '#c9cfd8', group: 'surface' },
  { token: 'ink / navy', hex: '#0e1f3c', group: 'ink' },
  { token: 'muted', hex: '#4d5870', group: 'ink' },
  { token: 'faint', hex: '#626b7e', group: 'ink' },
  { token: 'teal', hex: '#0b7a75', group: 'accent' },
  { token: 'teal-bright', hex: '#2bb5a6', group: 'accent' },
  { token: 'teal-soft', hex: '#dcf1ee', group: 'accent' },
  { token: 'positive', hex: '#247b50', group: 'status' },
  { token: 'negative', hex: '#b4232a', group: 'status' },
  { token: 'warning-bg', hex: '#fdf3d7', group: 'status' },
]

const TONES: Tone[] = ['neutral', 'accent', 'positive', 'warning', 'negative']

export function DesignSystem() {
  const { t } = useI18n()
  const [seg, setSeg] = useState<'a' | 'b' | 'c'>('a')
  const [checked, setChecked] = useState(true)
  const groups = ['surface', 'ink', 'accent', 'status'] as const

  return (
    <>
      <PageHeader title={t.ds.title} lead={t.ds.lead} />

      <div className="grid gap-4 lg:grid-cols-12">
        <Panel className="lg:col-span-12">
          <PanelHeader title={t.ds.colour} hint={t.ds.colourHint} />
          <div className="grid gap-x-8 gap-y-6 p-5 sm:grid-cols-2 lg:grid-cols-4">
            {groups.map((group) => (
              <div key={group}>
                <h3 className="text-[13px] text-muted">{t.ds.colourGroup[group]}</h3>
                <ul className="mt-2 flex flex-col gap-2">
                  {COLOURS.filter((c) => c.group === group).map((c) => (
                    <li key={c.token} className="flex items-center gap-3">
                      <span className="size-9 flex-none rounded-control border border-line" style={{ background: c.hex }} aria-hidden="true" />
                      <span className="min-w-0 leading-tight">
                        <span className="block text-[14px] font-medium" dir="ltr">
                          {c.token}
                        </span>
                        <span className="num block text-[12px] text-faint" dir="ltr">
                          {c.hex}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="lg:col-span-7">
          <PanelHeader title={t.ds.type} hint={t.ds.typeHint} />
          <dl className="divide-y divide-rule px-5 pb-2">
            {[
              { role: t.ds.typeRole.title, cls: 'text-2xl font-semibold tracking-tight', px: '24 / 600' },
              { role: t.ds.typeRole.section, cls: 'text-lg font-semibold', px: '18 / 600' },
              { role: t.ds.typeRole.body, cls: '', px: '14–15 / 400' },
              { role: t.ds.typeRole.meta, cls: 'text-[13px] text-muted', px: '13 / 400' },
              { role: t.ds.typeRole.figure, cls: 'num text-2xl font-medium', px: '24 / 500' },
            ].map((row) => (
              <div key={row.role} className="grid grid-cols-[110px_minmax(0,1fr)_auto] items-baseline gap-4 py-3.5">
                <dt className="text-[13px] text-muted">{row.role}</dt>
                <dd className={row.cls}>{row.role === t.ds.typeRole.figure ? '1,284 · 76%' : t.ds.sample}</dd>
                <dd className="num text-[12px] text-faint" dir="ltr">
                  {row.px}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel className="lg:col-span-5">
          <PanelHeader title={t.ds.signature} hint={t.ds.signatureHint} />
          <div className="chart-ltr mx-auto max-w-[300px] px-5 pb-5">
            <ProfileHexagon
              title={t.ds.signature}
              size={150}
              scores={[
                { dimension: 'analytical', score: 84 },
                { dimension: 'creative', score: 52 },
                { dimension: 'social', score: 38 },
                { dimension: 'practical', score: 61 },
                { dimension: 'organizational', score: 77 },
                { dimension: 'enterprising', score: 45 },
              ]}
            />
          </div>
        </Panel>

        <Panel className="lg:col-span-6">
          <PanelHeader title={t.ds.buttons} hint={t.ds.buttonsHint} />
          <div className="flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary">{t.common.save}</Button>
              <Button>{t.common.cancel}</Button>
              <Button variant="ghost">{t.common.back}</Button>
              <Button variant="danger">{t.common.delete}</Button>
              <Button variant="primary" disabled>
                {t.common.save}
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" icon={<Plus size={15} aria-hidden="true" />}>
                {t.common.add}
              </Button>
              <Button size="md">{t.common.next}</Button>
              <Button size="lg" variant="primary">
                {t.landing.ctaStart}
              </Button>
            </div>
          </div>
        </Panel>

        <Panel className="lg:col-span-6">
          <PanelHeader title={t.ds.status} hint={t.ds.statusHint} />
          <div className="flex flex-col gap-4 p-5">
            <div className="flex flex-wrap gap-2">
              {TONES.map((tone) => (
                <Pill key={tone} tone={tone}>
                  {t.ds.tone[tone]}
                </Pill>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <ProgressBar value={64} label={t.ds.progress} />
              <span className="num text-[14px] font-semibold">64%</span>
            </div>
            <div className="flex items-center gap-3">
              <Avatar user={{ name: { ar: 'سارة', en: 'Sara' }, hue: 172 }} size={36} />
              <Avatar user={{ name: { ar: 'يوسف', en: 'Yousef' }, hue: 205 }} size={36} />
              <Avatar user={{ name: { ar: 'ريم', en: 'Reem' }, hue: 330 }} size={36} />
              <span className="text-[13px] text-muted">{t.ds.avatarNote}</span>
            </div>
          </div>
        </Panel>

        <Panel className="lg:col-span-7">
          <PanelHeader title={t.ds.forms} hint={t.ds.formsHint} />
          <div className="grid gap-5 p-5 sm:grid-cols-2">
            <Field label={t.onb.name} hint={t.ds.fieldHint}>
              {(p) => <Input {...p} defaultValue={t.ds.sampleName} />}
            </Field>
            <Field label={t.onb.level}>
              {(p) => (
                <Select {...p} defaultValue="bachelor">
                  <option value="diploma">{t.enums.level.diploma}</option>
                  <option value="bachelor">{t.enums.level.bachelor}</option>
                </Select>
              )}
            </Field>
            <Field label={t.onb.stage} error={t.onb.errStage}>
              {(p) => <Input {...p} defaultValue="" />}
            </Field>
            <div className="flex flex-col gap-3">
              <Segmented
                label={t.ds.segmented}
                value={seg}
                onChange={setSeg}
                options={[
                  { value: 'a', label: t.enums.priority.high },
                  { value: 'b', label: t.enums.priority.medium },
                  { value: 'c', label: t.enums.priority.low },
                ]}
                className="self-start"
              />
              <Checkbox checked={checked} onChange={setChecked} label={t.ds.checkbox} />
            </div>
          </div>
        </Panel>

        <Panel className="lg:col-span-5">
          <PanelHeader title={t.ds.principles} />
          <ul className="flex flex-col gap-3 p-5">
            {t.ds.principleList.map((line) => (
              <li key={line} className="flex gap-3">
                <span aria-hidden="true" className="mt-[0.6em] size-1.5 flex-none rounded-full bg-teal" />
                {line}
              </li>
            ))}
          </ul>
          <div className="px-5 pb-5">
            <EmptyState title={t.ds.emptyTitle} body={t.ds.emptyBody} />
          </div>
        </Panel>
      </div>
    </>
  )
}
