import { Icon } from '../../shared/ui/Icon'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { changeObservation, getObservation, getPortfolioHistory, getPortfolioVersion } from '../../features/portfolio/portfolio.api'
import { formatDataDate, formatHorizon, formatMoney } from '../../shared/finance/values'
import { Sheet } from '../../shared/ui/Sheet'
import { InstrumentAvatar } from '../../shared/ui/InstrumentAvatar'
import '../first-flow/first-flow.css'
export function PortfolioHistoryPage(){const {id=''}=useParams();const query=useQuery({queryKey:['portfolio-history',id],queryFn:({signal})=>getPortfolioHistory(id,signal),retry:false});return <main className="flow"><header className="flow-head"><Link to={`/portfolios/${encodeURIComponent(id)}`} aria-label="Назад"><Icon name="arrow-left" /></Link><strong>История портфеля</strong></header><p className="flow-muted">Виртуальные версии и снимки</p>{query.isPending ? <p role="status">Загружаем историю…</p> : query.isError ? <section className="flow-card" role="alert"><p>Не удалось загрузить историю.</p><button onClick={()=>void query.refetch()}>Повторить</button></section> : query.data.length ? <div className="dashboard-list">{query.data.map(event=><section className="flow-card" key={event.id}><span className="flow-muted">{event.date}</span><h2>{event.title}</h2><p>{event.description}</p>{event.versionId && <Link to={`/portfolios/${encodeURIComponent(id)}/versions/${encodeURIComponent(event.versionId)}`}>Открыть версию <Icon name="arrow-right" size="sm" /></Link>}{event.analysisId && <Link to={`/history/${encodeURIComponent(event.analysisId)}`}>Открыть решение <Icon name="arrow-right" size="sm" /></Link>}</section>)}</div> : <section className="flow-card"><h1>История пока пуста</h1><p>Здесь появятся сохранённые версии и снимки наблюдения.</p></section>}</main>}
const observationTitles = {
  NOT_STARTED: 'Наблюдение ещё не началось',
  PENDING: 'Ожидается первый срез',
  ACTIVE: 'Наблюдение продолжается',
  COMPLETE: 'Наблюдение завершено',
  UNAVAILABLE: 'Данные наблюдения недоступны',
}

export function ObservationPage() {
  const { id = '' } = useParams()
  const client = useQueryClient()
  const [action, setAction] = useState<{ type: 'start' | 'complete'; key: string } | null>(null)
  const queryKey = ['portfolio-observation', id]
  const query = useQuery({ queryKey, queryFn: ({ signal }) => getObservation(id, signal), retry: false })
  const mutation = useMutation({
    mutationFn: ({ type, key }: NonNullable<typeof action>) => changeObservation(id, type, key),
    onSuccess: async data => {
      await client.cancelQueries({ queryKey })
      client.setQueryData(queryKey, data)
      void client.invalidateQueries({ queryKey: ['portfolio-history', id] })
      setAction(null)
    },
  })
  function open(type: 'start' | 'complete') {
    mutation.reset()
    setAction({ type, key: crypto.randomUUID() })
  }
  const data = query.data
  return <main className="flow">
    <header className="flow-head"><Link to={`/portfolios/${encodeURIComponent(id)}`} aria-label="Назад к портфелю"><Icon name="arrow-left" /></Link><strong>Виртуальное наблюдение</strong></header>
    {query.isPending ? <p role="status">Загружаем наблюдение…</p> : query.isError ? <section className="flow-card" role="alert"><p>Не удалось загрузить наблюдение.</p><button onClick={() => void query.refetch()}>Повторить</button></section> : data && <>
      <h1>{observationTitles[data.status]}</h1>
      <p className="flow-muted">Виртуальные данные · {data.asOf ? `на ${formatDataDate(data.asOf)}` : 'дата среза недоступна'}</p>
      <section className="flow-card">
        {data.startKzt !== null && <div className="detail-row"><span>Стартовая сумма</span><strong>{formatMoney(data.startKzt, 'KZT')}</strong></div>}
        {data.currentKzt !== null && <div className="detail-row"><span>Текущая виртуальная оценка</span><strong>{formatMoney(data.currentKzt, 'KZT')}</strong></div>}
        {data.startedAt && <div className="detail-row"><span>Дата начала</span><strong>{formatDataDate(data.startedAt)}</strong></div>}
        {data.horizonMonths !== null && <div className="detail-row"><span>Горизонт</span><strong>{formatHorizon(data.horizonMonths)}</strong></div>}
        {data.note && <p>{data.note}</p>}
      </section>
      {data.status === 'NOT_STARTED' && data.canStart && <button className="flow-primary analysis-save" onClick={() => open('start')}>Начать наблюдение</button>}
      {['PENDING', 'ACTIVE'].includes(data.status) && data.canComplete && <button className="flow-primary analysis-save" onClick={() => open('complete')}>Завершить наблюдение</button>}
      {data.analysisId && <Link className="analysis-edit" to={`/analysis/${encodeURIComponent(data.analysisId)}/details/outcome?fromPortfolio=${encodeURIComponent(id)}`}>Прогноз и фактический результат <Icon name="arrow-right" size="sm" /></Link>}
    </>}
    {action && <Sheet labelId="observation-action" onClose={() => { if (!mutation.isPending) setAction(null) }}>
      <h2 id="observation-action">{action.type === 'start' ? 'Начать виртуальное наблюдение?' : 'Завершить наблюдение?'}</h2>
      <p>{action.type === 'start' ? 'Начальный срез будет сохранён для сравнения.' : 'Зафиксируем последний доступный срез виртуальной стоимости.'}</p>
      {mutation.isError && <p className="flow-error" role="alert">Не удалось выполнить действие. Проверьте статус и повторите.</p>}
      <button className="flow-primary" disabled={mutation.isPending} onClick={() => mutation.mutate(action)}>{mutation.isPending ? 'Отправляем…' : action.type === 'start' ? 'Начать' : 'Завершить'}</button>
      <button onClick={() => setAction(null)} disabled={mutation.isPending}>Назад</button>
    </Sheet>}
  </main>
}

export function PortfolioVersionPage(){const {id='',versionId=''}=useParams();const query=useQuery({queryKey:['portfolio-version',id,versionId],queryFn:({signal})=>getPortfolioVersion(id,versionId,signal),retry:false});return <main className="flow"><header className="flow-head"><Link to={`/portfolios/${encodeURIComponent(id)}/history`} aria-label="Назад"><Icon name="arrow-left" /></Link><strong>Версия портфеля</strong></header>{query.isPending ? <p role="status">Загружаем снимок…</p> : query.isError ? <section className="flow-card" role="alert"><p>Сохранённая версия недоступна.</p><button onClick={()=>void query.refetch()}>Повторить</button></section> : <><h1>{query.data.name}</h1><p className="flow-muted">Виртуальная версия · только чтение · {query.data.createdAt}</p><section className="flow-card"><h2>Сохранённый состав</h2>{query.data.holdings.length ? query.data.holdings.map(item=><div className="detail-row" key={item.ticker}><span className="instrument-identity"><InstrumentAvatar ticker={item.ticker} logoUrl={item.logoUrl}/><span>{item.ticker}</span></span><strong>{item.weightPercent == null ? 'Вес недоступен' : `${item.weightPercent}%`}</strong></div>) : <p>Состав недоступен.</p>}{query.data.asOf && <p className="flow-muted">Данные на {query.data.asOf}</p>}</section></>}</main>}
