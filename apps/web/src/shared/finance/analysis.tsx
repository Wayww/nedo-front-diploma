import type { ReactNode } from 'react'
import { Notice, Skeleton, StatusPanel } from '../ui/feedback'
import { DataRow, Section, Table } from '../ui/structure'
import { DataTime, formatPercent } from './values'

export function DailyBrief({ date, dateLabel, events, action }: {
  date: string; dateLabel: string
  events: readonly { id: string; title: string; description: string; value?: string }[]
  action?: ReactNode
}) {
  return <Section title="Сводка за день" aside={<DataTime dateTime={date}>{dateLabel}</DataTime>}>
    {events.length ? <ul className="ui-data-list">{events.map(event => <DataRow key={event.id}
      label={event.title} detail={event.description} value={event.value} />)}</ul> : <p className="muted">Новых событий за этот день нет.</p>}
    {action}
  </Section>
}

export type OptimizationResult =
  | { state: 'loading' }
  | { state: 'infeasible' | 'unavailable'; reason: string }
  | { state: 'ready'; rationale: string; weights: readonly { asset: string; before: number; after: number }[] }

export function OptimizationSummary({ result }: { result: OptimizationResult }) {
  return <Section title="Оптимизация портфеля">
    {result.state === 'loading' ? <Skeleton label="Загрузка сравнения" /> : result.state === 'ready' ? <>
      <p>{result.rationale}</p>
      <Table caption="Веса до и после пересмотра"
        columns={[{ label: 'Актив' }, { label: 'Сейчас', numeric: true }, { label: 'Предложено', numeric: true }]}
        rows={result.weights.map(item => ({ id: item.asset, cells: [item.asset, formatPercent(item.before), formatPercent(item.after)] }))} />
    </> : <StatusPanel state="unavailable" title={result.state === 'infeasible' ? 'Подходящего варианта нет' : 'Недостаточно данных'}
      message={result.reason} />}
  </Section>
}

export function ModelFactors({ factors, modelLabel, unavailableReason }: {
  factors: readonly { id: string; label: string; effect: string; detail?: string }[]
  modelLabel?: string; unavailableReason?: string
}) {
  return <Section title="Факторы модели" aside={modelLabel && <span className="muted">{modelLabel}</span>}>
    {factors.length ? <>
      <ul className="ui-data-list">{factors.map(factor => <DataRow key={factor.id}
        label={factor.label} detail={factor.detail} value={factor.effect} />)}</ul>
      <p className="muted">Вклад описывает результат модели. Он не устанавливает причину рыночного движения.</p>
    </> : <Notice title="Объяснение недоступно" tone="warning">{unavailableReason}</Notice>}
  </Section>
}
