import { Badge } from '../ui/feedback'

export type Currency = 'KZT' | 'USD' | 'EUR'
export type ValueState = 'unavailable' | 'stale' | 'private'
const numberFormat = new Intl.NumberFormat('ru-KZ', { maximumFractionDigits: 2 })
const calendarDate = new Intl.DateTimeFormat('ru-KZ', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })
const dateAndTime = new Intl.DateTimeFormat('ru-KZ', { dateStyle: 'short', timeStyle: 'short' })
const signFormat = new Intl.NumberFormat('ru-KZ', { maximumFractionDigits: 2, signDisplay: 'exceptZero' })

export function formatMoney(value: number, currency: Currency, signed = false) {
  return `${(signed ? signFormat : numberFormat).format(value)}\u00a0${currency === 'KZT' ? '₸' : currency}`
}

export function formatPercent(value: number, signed = false) {
  return `${(signed ? signFormat : numberFormat).format(value)}%`
}

export function formatDataDate(value: string) {
  const isCalendarDate = /^\d{4}-\d{2}-\d{2}$/.test(value)
  const isTimestamp = /^\d{4}-\d{2}-\d{2}T/.test(value)
  if (!isCalendarDate && !isTimestamp) return value
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return value
  return (isCalendarDate ? calendarDate : dateAndTime).format(date)
}

export function formatHorizon(months: number) {
  return `${numberFormat.format(months)} мес.`
}

export function DataTime({ dateTime, children }: { dateTime: string; children: string }) {
  return <time className="finance-time" dateTime={dateTime}>{children}</time>
}

export function MoneyAmount({ value, currency, state, display, signed }: {
  value?: number; currency: Currency; state?: ValueState; display?: boolean; signed?: boolean
}) {
  if (state === 'private') return <span className="numeric" aria-label="Сумма скрыта">••••</span>
  if (state === 'unavailable' || value === undefined || !Number.isFinite(value)) return <span className="muted">Недоступно</span>
  const direction = signed ? Math.sign(value) : 0
  return <span className={`finance-money numeric ${display ? 'finance-money--display' : ''}`} data-direction={direction}>
    {formatMoney(value, currency, signed)}{state === 'stale' && <Badge tone="warning">Устарело</Badge>}
  </span>
}
