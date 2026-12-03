import { PercentField, Slider } from '../ui/fields'
import { formatMoney, formatPercent } from './values'

export function RiskBudget({ name, value, onChange, capitalKzt, required, slider = true }: {
  name?: string; value?: number; onChange: (value: number | undefined) => void
  capitalKzt?: number; required?: boolean; slider?: boolean
}) {
  const valid = value !== undefined && Number.isFinite(value) && value >= 0 && value <= 100
  return <div className="finance-risk-budget">
    <PercentField label="Максимальная допустимая потеря, %" name={name} required={required} value={value ?? ''}
      error={value !== undefined && !valid ? 'Введите процент от 0 до 100.' : undefined}
      onChange={event => {
        const next = event.currentTarget.valueAsNumber
        onChange(Number.isFinite(next) ? next : undefined)
      }} />
    {slider && <Slider label="Установить лимит" value={valid ? value : 0} valueText={valid ? formatPercent(value) : 'Лимит не задан'}
      onValueChange={onChange} />}
    {valid && capitalKzt !== undefined && Number.isFinite(capitalKzt) && capitalKzt > 0 &&
      <output className="numeric">{formatPercent(value)} = {formatMoney(capitalKzt * value / 100, 'KZT')}</output>}
    <p className="muted">Это лимит для расчёта. Фактические потери могут быть выше.</p>
  </div>
}
