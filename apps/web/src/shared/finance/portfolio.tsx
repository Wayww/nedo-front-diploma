import type { ReactNode } from 'react'
import { DataRow, Disclosure, Section } from '../ui/structure'
import { Badge, Notice, Skeleton, StatusPanel } from '../ui/feedback'
import type { Currency } from './values'
import { DataTime, formatPercent, MoneyAmount } from './values'

export type AllocationItem = { asset: string; weightPercent: number }

export function PortfolioAllocation({ items }: { items: readonly AllocationItem[] }) {
  const valid = items.length > 0 && items.every(item => Number.isFinite(item.weightPercent) && item.weightPercent >= 0)
  const total = valid ? items.reduce((sum, item) => sum + item.weightPercent, 0) : 0
  const series = ['--series-1', '--series-2', '--series-3', '--series-4']
  return <>
    {total > 0 && Math.abs(total - 100) <= 0.1 && <div className="finance-allocation-bar" aria-hidden="true">
      {items.filter(item => item.weightPercent > 0).map((item, index) => <span key={item.asset}
        style={{ flexGrow: item.weightPercent, background: `var(${series[index % series.length]})` }} />)}
    </div>}
    {items.length ? <ul className="ui-data-list">
      {items.map(item => <DataRow key={item.asset} label={item.asset}
        value={Number.isFinite(item.weightPercent) && item.weightPercent >= 0 ? formatPercent(item.weightPercent) : 'Недоступно'} />)}
    </ul> : <p className="muted">Распределение пока недоступно</p>}
  </>
}

export function PortfolioSummary({ value, currency, change, period, asOf, asOfLabel, state = 'ready' }: {
  value?: number; currency: Currency; change?: number; period?: string; asOf?: string; asOfLabel?: string
  state?: 'ready' | 'loading' | 'empty' | 'stale' | 'unavailable' | 'private'
}) {
  if (state === 'loading') return <Skeleton label="Загрузка портфеля" />
  if (state === 'empty') return <StatusPanel state="empty" title="Пока нет портфеля" />
  return <div className="finance-summary">
    <span className="muted">Виртуальная оценка</span>
    <MoneyAmount value={value} currency={currency} display
      state={state === 'ready' ? undefined : state} />
    {change !== undefined && period && (state === 'ready' || state === 'stale') &&
      <p><MoneyAmount value={change} currency={currency} signed /> <span className="muted">{period}</span></p>}
    {asOf && asOfLabel && <DataTime dateTime={asOf}>{asOfLabel}</DataTime>}
  </div>
}

export type Holding = {
  id: string; ticker: string; name: string; currency: Currency
  value?: number; quote?: number; weight?: number; stale?: boolean
}
export function Holdings({ items, currencyConversionUnavailable = false }: {
  items: readonly Holding[]; currencyConversionUnavailable?: boolean
}) {
  if (!items.length) return <StatusPanel state="empty" title="Позиций пока нет" />
  return <ul className="ui-data-list">{items.map(item => <DataRow key={item.id} label={item.ticker}
    detail={item.name}
    value={<MoneyAmount value={currencyConversionUnavailable ? item.quote : item.value}
      currency={currencyConversionUnavailable ? item.currency : 'KZT'} state={item.stale ? 'stale' : undefined} />}
    meta={!currencyConversionUnavailable && item.weight !== undefined ? formatPercent(item.weight) : undefined}
  />)}</ul>
}

export function Provenance({ asOf, asOfLabel, source, method, children }: {
  asOf?: string; asOfLabel?: string; source?: string; method?: string; children?: ReactNode
}) {
  return <Disclosure title="Источники и метод">
    <dl className="finance-definition">
      <div><dt>Данные на</dt><dd>{asOf && asOfLabel ? <DataTime dateTime={asOf}>{asOfLabel}</DataTime> : 'Дата недоступна'}</dd></div>
      {source && <div><dt>Источник</dt><dd>{source}</dd></div>}
      {method && <div><dt>Метод</dt><dd>{method}</dd></div>}
    </dl>
    {children}
  </Disclosure>
}

export function DecisionCard({ outcome, title, rationale, children, actions }: {
  outcome: 'ready' | 'infeasible' | 'insufficient' | 'stale'; title: string; rationale?: string
  children?: ReactNode; actions?: ReactNode
}) {
  return <div className="finance-decision">
    {outcome === 'ready' && <Badge>Виртуальный сценарий</Badge>}
    {outcome === 'stale' && <Badge tone="warning">Требуется обновление</Badge>}
    <h1>{title}</h1>
    {rationale && <p>{rationale}</p>}
    {children}
    {actions && <div className="actions">{actions}</div>}
  </div>
}

export function RiskMetric({ metric, period, value, limit, state = 'ready', asOf, asOfLabel }: {
  metric: string; period: string; value?: number; limit?: number
  state?: 'ready' | 'stale' | 'unavailable'; asOf?: string; asOfLabel?: string
}) {
  return <Section title="Оценка риска" aside={<span className="muted">{metric} · {period}</span>}>
    {state === 'unavailable' || value === undefined || !Number.isFinite(value)
      ? <p className="muted">Актуальная оценка недоступна</p>
      : <div className="finance-risk-values">
          <div><strong className="numeric">{formatPercent(value)}</strong> {state === 'stale' && <Badge tone="warning">Устарело</Badge>}</div>
          {limit !== undefined && <p>Ваш лимит потерь — <strong className="numeric">{formatPercent(limit)}</strong></p>}
          {asOf && asOfLabel && <DataTime dateTime={asOf}>{asOfLabel}</DataTime>}
        </div>}
  </Section>
}

export function StressScenario({ label, assumption, change, currency }: {
  label: string; assumption: string; change: number; currency: Currency
}) {
  return <Disclosure title={label}>
    <p>{assumption}</p>
    <p><MoneyAmount value={change} currency={currency} signed /></p>
    <p className="muted">Условная симуляция. Возможные потери могут быть выше.</p>
  </Disclosure>
}

export function ForecastComparison({ predicted, actual, unit, period }: {
  predicted?: number; actual?: number; unit: Currency; period: string
}) {
  return <Section title="Прогноз и наблюдение" aside={<span className="muted">{period}</span>}>
    <ul className="ui-data-list">
      <DataRow label="Прогноз модели" value={<MoneyAmount value={predicted} currency={unit} />} />
      <DataRow label="Наблюдаемое значение" value={<MoneyAmount value={actual} currency={unit} />} />
    </ul>
  </Section>
}

export function DataAvailability({ kind, message, actions }: {
  kind: 'partial' | 'stale' | 'offline'; message: string; actions?: ReactNode
}) {
  const title = { partial: 'Часть данных недоступна', stale: 'Данные устарели', offline: 'Нет соединения' }[kind]
  return <Notice tone="warning" title={title} actions={actions}>{message}</Notice>
}

export function ReportSummary({ name, version, dateTime, dateLabel, sections, actions }: {
  name: string; version: string; dateTime: string; dateLabel: string; sections: readonly string[]; actions?: ReactNode
}) {
  return <Section title={name} aside={<span className="muted">Версия {version}</span>}>
    <DataTime dateTime={dateTime}>{dateLabel}</DataTime>
    <ul className="ui-data-list">{sections.map(section => <DataRow key={section} label={section} />)}</ul>
    {actions}
  </Section>
}
