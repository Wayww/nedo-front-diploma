import type { OutcomeComparison, OutcomeStatus } from '../../features/evidence/evidence.api'
import { formatDataDate, formatMoney, formatPercent } from '../../shared/finance/values'

const headings: Record<OutcomeStatus, string> = {
  PENDING_OUTCOME: 'Ожидается завершение горизонта',
  EVALUATED: 'Сравнение доступно',
  OUTCOME_UNAVAILABLE: 'Результат недоступен',
}

export function OutcomeEvidence({ status, comparison }: { status?: OutcomeStatus; comparison?: OutcomeComparison }) {
  const forecast = comparison?.forecast
  const observed = status === 'EVALUATED' ? comparison?.observed : undefined
  return <section className="flow-card">
    <h2>{status ? headings[status] : 'Статус сравнения не указан'}</h2>
    {status === 'PENDING_OUTCOME' && <p>Фактический результат можно оценить после завершения выбранного горизонта при наличии данных.</p>}
    {status === 'OUTCOME_UNAVAILABLE' && <p>Для оценки исхода пока недостаточно данных.</p>}
    {comparison?.period && <p className="flow-muted">Период сравнения · {comparison.period}</p>}
    {forecast && <div className="detail-row"><span>Исходный прогнозный диапазон</span><strong>{formatPercent(forecast.lowerPercent)} … {formatPercent(forecast.upperPercent)}</strong></div>}
    {observed && <>
      <div className="detail-row"><span>Наблюдаемая виртуальная стоимость<small>Данные на {formatDataDate(observed.asOf)}</small></span><strong>{observed.valuationKzt == null ? 'Недоступно' : formatMoney(observed.valuationKzt, 'KZT')}</strong></div>
      <div className="detail-row"><span>Наблюдаемая доходность в ₸</span><strong>{observed.returnPercent == null ? 'Недоступно' : formatPercent(observed.returnPercent, true)}</strong></div>
      {comparison?.deviationPoints != null && <div className="detail-row"><span>Отклонение по методике сравнения</span><strong>{comparison.deviationPoints.toLocaleString('ru-KZ')} п.п.</strong></div>}
      {comparison?.fxImpactKzt != null && <div className="detail-row"><span>Влияние USD/KZT</span><strong>{formatMoney(comparison.fxImpactKzt, 'KZT', true)}</strong></div>}
      {comparison?.costsKzt != null && <div className="detail-row"><span>Издержки</span><strong>{formatMoney(comparison.costsKzt, 'KZT')}</strong></div>}
    </>}
    {comparison?.method && <details><summary>Метод сравнения</summary><p>{comparison.method}</p></details>}
  </section>
}
