import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { getValuations } from '../../features/portfolio/portfolio.api'
import { ChartPlaceholder, PriceChart } from '../../shared/finance/PriceChart'

const periods = [['1m', '1 мес'], ['3m', '3 мес'], ['1y', '1 год'], ['all', 'Вся']] as const

export function PortfolioChart({ id }: { id: string }) {
  const [params, setParams] = useSearchParams()
  const period = periods.find(([key]) => key === params.get('period'))?.[0] ?? '1y'
  const query = useQuery({
    queryKey: ['portfolio-valuations', id, period],
    queryFn: ({ signal }) => getValuations(id, period, signal),
    retry: false,
  })

  function selectPeriod(value: string) {
    const next = new URLSearchParams(params)
    if (value === '1y') next.delete('period')
    else next.set('period', value)
    setParams(next, { replace: true, preventScrollReset: true })
  }

  return <section className="flow-card">
    <h2>История виртуальной стоимости</h2>
    <div className="market-chips" role="group" aria-label="Период истории стоимости">
      {periods.map(([value, label]) => <button type="button" key={value} aria-pressed={period === value}
        onClick={() => selectPeriod(value)}>{label}</button>)}
    </div>
    {query.isPending ? <ChartPlaceholder /> : query.isError ? <div role="alert">
      <p>История стоимости недоступна.</p><button onClick={() => void query.refetch()}>Повторить</button>
    </div> : <>
      {query.data.warning && <p>{query.data.warning}</p>}
      {query.data.points.length ? <PriceChart key={period} title="Оценка виртуального портфеля" currency="KZT"
        points={query.data.points.map(point => ({ date: point.date, label: point.date, value: point.valueKzt }))} />
        : <p>Для выбранного периода нет доступных оценок.</p>}
      <p className="flow-muted">{query.data.source ?? 'Источник не указан'} · данные на {query.data.asOf ?? 'неизвестно'}</p>
    </>}
  </section>
}
