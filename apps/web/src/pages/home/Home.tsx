import { Icon } from '../../shared/ui/Icon'
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { BriefDeck } from './BriefDeck'
import { Link, Navigate } from 'react-router'
import { getSession } from '../../features/auth/auth.api'
import { CachedDataNotice } from '../../shared/ui/CachedDataNotice'
import { formatMoney, formatPercent } from '../../shared/finance/values'
import { getDailyBrief, getHomeSummary } from '../../features/home/home.api'
import { PrimaryNavigation } from '../../shared/ui/PrimaryNavigation'
import '../first-flow/first-flow.css'
import './home.css'
function localDay(){const date=new Date();return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
function seen(email?:string){if(!email)return false;try{return sessionStorage.getItem('investment-dss:brief-day:'+email)===localDay() || localStorage.getItem('investment-dss:brief-day:'+email)===localDay()}catch{return false}}
function markSeen(email?:string){if(!email)return;try{localStorage.setItem('investment-dss:brief-day:'+email,localDay())}catch{try{sessionStorage.setItem('investment-dss:brief-day:'+email,localDay())}catch{/* optional preference */}}}
export function DashboardHome() {
  const session=useQuery({queryKey:['session'],queryFn:({signal})=>getSession(signal),retry:false}); const email=session.data?.user.email
  const brief=useQuery({queryKey:['daily-brief',email],queryFn:({signal})=>getDailyBrief(signal),retry:false,staleTime:30_000,enabled:Boolean(email) && !seen(email)})
  const home=useQuery({queryKey:['home-summary'],queryFn:({signal})=>getHomeSummary(signal),retry:false})
  if(brief.data?.eligible && !seen(email)) return <Navigate to="/brief" replace />
  return <main className="flow dashboard home"><header className="market-head"><div><h1>Главная</h1><p className="flow-muted">Виртуальные инвестиционные сценарии</p></div><Link to="/profile" aria-label="Профиль" className="home-profile"><Icon name="user-circle" /></Link></header>{home.isPending ? <p role="status">Загружаем главную…</p> : !home.data ? <section className="flow-card" role="alert"><h2>Не удалось загрузить сводку</h2><p>Проверьте соединение и повторите.</p><button onClick={()=>void home.refetch()}>Повторить</button></section> : <>{home.isRefetchError && <CachedDataNotice retry={() => void home.refetch()} pending={home.isFetching} />}{home.data.portfolio ? <Link className="flow-card home-value" to={`/portfolios/${encodeURIComponent(home.data.portfolio.id)}`}><span>Стоимость виртуального портфеля</span><strong>{home.data.portfolio.valueKzt===null?'Оценка недоступна':formatMoney(home.data.portfolio.valueKzt, 'KZT')}</strong>{home.data.portfolio.changePercent!==null && home.data.portfolio.period && <span>{formatPercent(home.data.portfolio.changePercent, true)} · {home.data.portfolio.period}</span>}<small>Данные на {home.data.portfolio.asOf ?? 'неизвестно'}</small></Link> : <section className="flow-card"><h2>Портфеля пока нет</h2><p>Создайте виртуальный сценарий на основе ваших параметров.</p></section>}<Link className="flow-primary dashboard-action" to="/analysis/new">{home.data.portfolio?'Пересмотреть портфель':'Провести анализ'}</Link>{home.data.risk && <section className="flow-card"><h2>Оценка риска</h2><p>{home.data.risk}</p></section>}{home.data.decision && <section className="flow-card"><h2>Последнее решение</h2><p>{home.data.decision.summary ?? 'Подробности доступны в снимке.'}</p><span className="flow-muted">{home.data.decision.asOf ? `Данные на ${home.data.decision.asOf}` : 'Дата данных не указана'}</span><Link to={`/analysis/${encodeURIComponent(home.data.decision.runId)}`}>{['QUEUED','RUNNING'].includes(home.data.decision.status) ? 'Проверить ход анализа' : 'Подробнее'} <Icon name="arrow-right" size="sm" /></Link></section>}<Link className="home-brief-link" to="/brief">Сводка за сегодня <Icon name="arrow-right" size="sm" /></Link></>}<PrimaryNavigation /></main>
}
export function DailyBriefPage() {
  const session = useQuery({ queryKey: ['session'], queryFn: ({ signal }) => getSession(signal), staleTime: 30_000, retry: false })
  const account = session.data?.user.email
  const query = useQuery({ queryKey: ['daily-brief', account], queryFn: ({ signal }) => getDailyBrief(signal), staleTime: 30_000, enabled: Boolean(account), retry: false })
  useEffect(() => { if (query.data?.eligible) markSeen(account) }, [account, query.data?.eligible])

  return <main className="flow brief">
    <header className="flow-head"><Link to="/home">Пропустить</Link><strong>Сводка за сегодня</strong></header>
    {query.isPending ? <p role="status">Загружаем сводку…</p> : query.isError ? <section className="flow-card" role="alert"><p>Не удалось загрузить сводку.</p><button onClick={() => void query.refetch()}>Повторить</button><Link to="/home">Открыть главную</Link></section> : !query.data.eligible ? <section className="flow-card"><h1>Сводка пока недоступна</h1><p>Для неё нужны сравнимые снимки виртуального портфеля.</p><Link to="/home">Открыть главную</Link></section> : <>
      <p className="flow-muted">{query.data.period ?? 'Период не указан'} · данные на {query.data.asOf ?? 'неизвестно'}</p>
      <BriefDeck cards={query.data.cards} />
    </>}
  </main>
}
