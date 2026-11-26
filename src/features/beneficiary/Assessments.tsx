import { Clock, ListChecks } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { DEMO_USER } from '@/app/session'
import { Button, EmptyState, PageHeader, Panel, PanelHeader, Pill, ProgressBar } from '@/components/ui'
import { useI18n } from '@/i18n'
import { useDb } from '@/store/db'
import { completedAttempts } from '@/store/selectors'

export function Assessments() {
  const { t, tx, fmt } = useI18n()
  const navigate = useNavigate()
  const db = useDb((s) => s.db)
  const userId = DEMO_USER.beneficiary

  const versionOf = (id: string) => db.assessmentVersions.find((v) => v.id === id)
  const available = db.assessments.filter(
    (a) => a.status === 'active' && (versionOf(a.currentVersionId)?.questions.length ?? 0) > 0,
  )
  const history = completedAttempts(db, userId)

  return (
    <>
      <PageHeader title={t.assess.title} lead={t.assess.lead} />

      {available.length === 0 ? (
        <EmptyState title={t.assess.noneTitle} body={t.assess.noneBody} />
      ) : (
        <ul className="flex flex-col gap-4">
          {available.map((assessment) => {
            const version = versionOf(assessment.currentVersionId)
            const total = version?.questions.length ?? 0
            const open = db.attempts.find(
              (a) =>
                a.assessmentId === assessment.id &&
                a.beneficiaryId === userId &&
                a.status === 'in_progress' &&
                a.versionId === assessment.currentVersionId,
            )
            const last = history.find((a) => a.assessmentId === assessment.id)
            const answered = open ? open.answers.filter((x) => version?.questions.some((q) => q.id === x.questionId)).length : 0
            const takeUrl = `/app/beneficiary/assessments/${assessment.id}/take`
            // The questions changed since the last completed run.
            const updated = last && last.versionId !== assessment.currentVersionId

            return (
              <li key={assessment.id}>
                <Panel
                  as="article"
                  data-tour={`assessment-${assessment.id}`}
                  className="grid gap-x-8 gap-y-4 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <h2 className="text-lg font-semibold">{tx(assessment.title)}</h2>
                      {open ? (
                        <Pill tone="warning">{t.assess.statusInProgress}</Pill>
                      ) : last ? (
                        <Pill tone="positive">{t.assess.statusDone}</Pill>
                      ) : (
                        <Pill>{t.assess.statusNew}</Pill>
                      )}
                      {updated && !open ? <Pill tone="accent">{t.assess.updated}</Pill> : null}
                    </div>
                    <p className="mt-1.5 max-w-2xl text-muted">{tx(assessment.description)}</p>
                    <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[13px] text-muted">
                      <div className="flex items-center gap-1.5">
                        <ListChecks size={15} aria-hidden="true" />
                        <dt className="sr-only">{t.assess.questions}</dt>
                        <dd>{t.assess.questionCount(total)}</dd>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock size={15} aria-hidden="true" />
                        <dt className="sr-only">{t.assess.time}</dt>
                        <dd>{t.assess.minutes(assessment.estimatedMinutes)}</dd>
                      </div>
                      <div>
                        <dt className="sr-only">{t.assess.category}</dt>
                        <dd>{t.enums.assessmentCategory[assessment.category]}</dd>
                      </div>
                      {last?.completedAt ? (
                        <div>
                          <dt className="inline">{t.assess.lastTaken} </dt>
                          <dd className="inline">{fmt.date(last.completedAt)}</dd>
                        </div>
                      ) : null}
                    </dl>
                    {open ? (
                      <div className="mt-4 max-w-sm">
                        <ProgressBar value={total ? (100 * answered) / total : 0} label={t.assess.answeredOf(answered, total)} />
                        <p className="num mt-1.5 text-[13px] text-muted">{t.assess.answeredOf(answered, total)}</p>
                      </div>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-stretch">
                    <Button variant="primary" onClick={() => navigate(takeUrl)}>
                      {open ? t.assess.resume : last ? t.assess.retake : t.assess.start}
                    </Button>
                    {last ? (
                      <Button onClick={() => navigate(`/app/beneficiary/reports/${last.id}`)}>{t.assess.viewReport}</Button>
                    ) : null}
                  </div>
                </Panel>
              </li>
            )
          })}
        </ul>
      )}

      <Panel className="mt-6">
        <PanelHeader title={t.assess.historyTitle} hint={t.assess.historyHint} />
        {history.length === 0 ? (
          <div className="p-5">
            <EmptyState title={t.assess.historyEmpty} />
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-rule border-t border-rule">
            {history.map((attempt) => {
              const version = versionOf(attempt.versionId)
              const top = attempt.result?.topDimensions[0]
              return (
                <li key={attempt.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3.5">
                  <div className="min-w-0">
                    <Link
                      to={`/app/beneficiary/reports/${attempt.id}`}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {tx(attempt.titleSnapshot)}
                    </Link>
                    <p className="text-[13px] text-muted">
                      {attempt.completedAt ? fmt.date(attempt.completedAt) : ''} · {t.assess.version(version?.number ?? 1)}
                      {top ? ` · ${t.assess.topIs(t.enums.dimension[top])}` : ''}
                    </p>
                  </div>
                  {attempt.sharedWithCounselorAt ? (
                    <Pill tone="accent">{t.assess.shared}</Pill>
                  ) : (
                    <Pill>{t.assess.notShared}</Pill>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
    </>
  )
}
