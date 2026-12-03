import { Icon } from '../../shared/ui/Icon'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { OutcomeEvidence } from './OutcomeEvidence'
import { API_TIMEOUT_MS, resolveApiFileUrl } from '../../shared/api/http'
import { getEvidence } from '../../features/evidence/evidence.api'
import { createReport, createReportPreview, getReport, getReportPreview, type ReportSection } from '../../features/report/report.api'
import '../first-flow/first-flow.css'

type EvidenceRow={label:string;value:string;context?:string;numeric?:number}
function FactorRows({rows}:{rows:EvidenceRow[]}) { const [table,setTable]=useState(false);const max=Math.max(...rows.map(row=>Math.abs(row.numeric ?? 0)),0);const chart=rows.length>0 && rows.every(row=>row.numeric!==undefined);return chart ? <><div className="market-chips"><button aria-pressed={!table} onClick={()=>setTable(false)}>График</button><button aria-pressed={table} onClick={()=>setTable(true)}>Таблица</button></div>{table ? <table className="factor-table"><thead><tr><th>Фактор</th><th>Вклад</th></tr></thead><tbody>{rows.map(row=><tr key={row.label}><td>{row.label}<small>{row.context}</small></td><td>{row.value}</td></tr>)}</tbody></table> : <div className="factor-chart">{rows.map(row=>{const v=row.numeric??0;const width=max?Math.abs(v)/max*50:0;return <div key={row.label}><div className="detail-row"><span>{row.label}<small>{row.context}</small></span><strong>{row.value}</strong></div><div className="factor-track" aria-hidden="true"><span style={{left:v<0?`${50-width}%`:'50%',width:`${width}%`}}/></div></div>})}</div>}</> : <>{rows.map(row=><div className="detail-row" key={row.label}><span>{row.label}<small>{row.context}</small></span><strong>{row.value}</strong></div>)}</> }
const names = { explanation:'Почему такой портфель', factors:'Факторы модели', sources:'Данные и источники', uncertainty:'Неопределённость оценки', assumptions:'Допущения расчёта', outcome:'Прогноз и фактический результат' } as const
export function EvidencePage() {
  const {id='',view=''}=useParams();const [params]=useSearchParams();const fromHistory=params.get('from')==='history';const fromPortfolio=params.get('fromPortfolio');const origin=fromHistory?'?from=history':'';const valid = Object.hasOwn(names,view)
  const query=useQuery({queryKey:['evidence',id,view],queryFn:({signal})=>getEvidence(id,view,signal),enabled:valid,retry:false})
  return <main className="flow"><header className="flow-head"><Link to={fromHistory ? `/history/${encodeURIComponent(id)}` : fromPortfolio ? `/portfolios/${encodeURIComponent(fromPortfolio)}/observation` : `/analysis/${encodeURIComponent(id)}`} aria-label="Назад"><Icon name="arrow-left" /></Link><strong>{valid ? names[view as keyof typeof names] : 'Данные сценария'}</strong></header>{!valid ? <p>Раздел не найден.</p> : query.isPending ? <p role="status">Загружаем данные…</p> : query.isError ? <section className="flow-card" role="alert"><p>Не удалось загрузить данные снимка.</p><button onClick={()=>void query.refetch()}>Повторить</button></section> : <><h1>{query.data.title}</h1><p className="flow-muted">{query.data.source ?? 'Источник не указан'} · {query.data.asOf ?? 'дата не указана'}</p>{query.data.warning && <section className="flow-card">{query.data.warning}</section>}{view==='outcome' && <OutcomeEvidence status={query.data.status} comparison={query.data.comparison}/>}{query.data.sections.length ? query.data.sections.map(section=><section className="flow-card" key={section.title}><h2>{section.title}</h2>{section.text && <p>{section.text}</p>}{section.rows && (view==='factors' ? <FactorRows rows={section.rows}/> : section.rows.map(row=><div className="detail-row" key={row.label}><span>{row.label}<small>{row.context}</small></span><strong>{row.value}</strong></div>))}</section>) : !query.data.comparison && <p>Подробности для этого снимка недоступны.</p>}{view==='outcome' && <div className="dashboard-list"><Link to={`/analysis/${encodeURIComponent(id)}/details/sources${origin}`}>Данные и источники <Icon name="arrow-right" size="sm" /></Link><Link to={`/analysis/${encodeURIComponent(id)}/report${origin}`}>Создать отчёт <Icon name="arrow-right" size="sm" /></Link></div>}{view==='explanation' && <div className="dashboard-list"><Link to={`/analysis/${encodeURIComponent(id)}/details/factors${origin}`}>Факторы модели <Icon name="arrow-right" size="sm" /></Link><Link to={`/analysis/${encodeURIComponent(id)}/details/sources${origin}`}>Данные и источники <Icon name="arrow-right" size="sm" /></Link><Link to={`/analysis/${encodeURIComponent(id)}/details/uncertainty${origin}`}>Неопределённость оценки <Icon name="arrow-right" size="sm" /></Link></div>}</>}</main>
}
const reportOptions: {id:ReportSection; label:string}[] = [{id:'allocation',label:'Состав портфеля'},{id:'risk',label:'Риск'},{id:'scenarios',label:'Сценарии, если доступны'},{id:'explanation',label:'Объяснение'},{id:'sources',label:'Данные и источники'}]
export function ReportSetupPage() {
  const {id=''}=useParams();const [params]=useSearchParams();const fromHistory=params.get('from')==='history';const origin=fromHistory?'?from=history':'';const navigate=useNavigate();const [sections,setSections]=useState<ReportSection[]>(['allocation','risk','explanation','sources']);const [key,setKey]=useState(()=>crypto.randomUUID())
  const create=useMutation({mutationFn:()=>createReportPreview(id,sections,key),onSuccess:preview=>void navigate(`/reports/preview/${encodeURIComponent(preview.id)}${origin}`)})
  function toggle(section:ReportSection) { setSections(current=>current.includes(section)?current.filter(item=>item!==section):[...current,section]);setKey(crypto.randomUUID()) }
  return <main className="flow"><header className="flow-head"><Link to={fromHistory ? `/history/${encodeURIComponent(id)}` : `/analysis/${encodeURIComponent(id)}`} aria-label="Назад"><Icon name="arrow-left" /></Link><strong>Создать отчёт</strong></header><h1>Выберите разделы</h1><p className="flow-muted">Отчёт будет сформирован из выбранного снимка сценария. Дата, данные и допущения останутся неизменными.</p><fieldset className="optimization-goals"><legend>Содержание отчёта</legend>{reportOptions.map(option=><label key={option.id}><input type="checkbox" checked={sections.includes(option.id)} onChange={()=>toggle(option.id)}/>{option.label}</label>)}</fieldset>{create.isError && <p className="flow-error" role="alert">Не удалось создать отчёт. Повторите попытку.</p>}<button className="flow-primary analysis-save" disabled={!sections.length || create.isPending} onClick={()=>create.mutate()}>{create.isPending?'Создаём…':'Подготовить предпросмотр'}</button></main>
}
function usePdfPreview(url: string | undefined, attempt: number) {
  const [state,setState]=useState<{url?:string; source?:string; status:'idle'|'loading'|'ready'|'error'}>({status:'idle'})
  useEffect(()=>{
    if(!url){setState({status:'idle'});return}
    const controller=new AbortController();let objectUrl:string|undefined
    setState({status:'loading'})
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(API_TIMEOUT_MS)])
    void fetch(url,{credentials:'include',redirect:'error',signal}).then(async response=>{
      if(!response.ok || !response.headers.get('content-type')?.toLowerCase().includes('application/pdf')) throw new Error('PDF unavailable')
      const blob=await response.blob()
      if(blob.size===0 || new TextDecoder().decode(await blob.slice(0,5).arrayBuffer()) !== '%PDF-') throw new Error('PDF unavailable')
      if(controller.signal.aborted) return
      objectUrl=URL.createObjectURL(blob);setState({status:'ready',url:objectUrl,source:url})
    }).catch(()=>{if(!controller.signal.aborted)setState({status:'error'})})
    return ()=>{controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl)}
  },[url,attempt])
  return state
}
export function ReportPreviewPage() {
  const {id=''}=useParams();const [params]=useSearchParams();const origin=params.get('from')==='history'?'?from=history':'';const navigate=useNavigate();const [key]=useState(()=>crypto.randomUUID())
  const query=useQuery({queryKey:['report-preview',id],queryFn:({signal})=>getReportPreview(id,signal),retry:false})
  const create=useMutation({mutationFn:()=>createReport(id,key),onSuccess:report=>void navigate(`/reports/${encodeURIComponent(report.id)}?preview=${encodeURIComponent(id)}${origin ? '&from=history' : ''}`)})
  const url=resolveApiFileUrl(query.data?.previewUrl ?? undefined)
  const [attempt, setAttempt] = useState(0)
  const preview = usePdfPreview(url, attempt)
  return <main className="flow"><header className="flow-head"><Link to={query.data ? `/analysis/${encodeURIComponent(query.data.runId)}/report${origin}` : '/history'} aria-label="Назад"><Icon name="arrow-left" /></Link><strong>Предпросмотр отчёта</strong></header>{query.isPending ? <p role="status">Загружаем предпросмотр…</p> : query.isError ? <section className="flow-card" role="alert"><p>Не удалось загрузить предпросмотр.</p><button onClick={()=>void query.refetch()}>Повторить</button></section> : <><p className="flow-muted">Снимок на {query.data.asOf ?? 'дату, не указанную сервисом'}</p>{query.data.warning && <p className="flow-card">{query.data.warning}</p>}{preview.status === 'ready' && preview.source === url
    ? <iframe className="report-preview" title="Предпросмотр PDF" src={preview.url}/>
    : preview.status === 'loading' || query.isFetching
      ? <section className="flow-card"><p role="status">Загружаем PDF…</p></section>
      : <section className="flow-card"><p role="alert">Предпросмотр PDF недоступен или повреждён.</p><button type="button" onClick={() => {
          if (url) setAttempt(current => current + 1)
          else void query.refetch()
        }}>Повторить загрузку PDF</button></section>}{create.isError && <p className="flow-error" role="alert">Не удалось создать PDF. Повторите попытку.</p>}<button className="flow-primary analysis-save" disabled={preview.status!=='ready' || preview.source!==url || create.isPending} onClick={()=>create.mutate()}>{create.isPending?'Создаём…':'Создать PDF'}</button></>}</main>
}
export function ReportPage() {
  const {id=''}=useParams();const [params]=useSearchParams();const previewId=params.get('preview');const origin=params.get('from')==='history'?'?from=history':''
  const query=useQuery({queryKey:['report',id],queryFn:({signal})=>getReport(id,signal),retry:false,refetchInterval:q=>['QUEUED','RUNNING'].includes(q.state.data?.status ?? '')?2000:false})
  const downloadUrl=resolveApiFileUrl(query.data?.downloadUrl)
  return <main className="flow"><header className="flow-head"><Link to={previewId ? `/reports/preview/${encodeURIComponent(previewId)}${origin}` : '/history'} aria-label="Назад"><Icon name="arrow-left" /></Link><strong>Скачать отчёт</strong></header>{query.isPending ? <p role="status">Загружаем статус отчёта…</p> : query.isError ? <section className="flow-card" role="alert"><p>Не удалось загрузить отчёт.</p><button onClick={()=>void query.refetch()}>Повторить</button></section> : ['QUEUED','RUNNING'].includes(query.data.status) ? <p role="status">Создаём отчёт…</p> : query.data.status==='FAILED' ? <section className="flow-card"><h1>Не удалось создать отчёт</h1><p>{query.data.reason ?? 'Причина недоступна.'}</p></section> : <><h1>{query.data.fileName ?? 'Отчёт готов'}</h1><p className="flow-muted">{query.data.generatedAt && `Создан ${query.data.generatedAt} · `}{query.data.asOf && `Данные на ${query.data.asOf}`}</p>{query.data.sizeBytes !== undefined && <p className="flow-muted">Размер: {(query.data.sizeBytes/1024).toLocaleString('ru-RU',{maximumFractionDigits:0})} КБ</p>}{downloadUrl ? <a className="flow-primary dashboard-action" href={downloadUrl} download>Скачать PDF</a> : <p>Ссылка на скачивание недоступна.</p>}{previewId && <Link className="analysis-edit" to={`/reports/preview/${encodeURIComponent(previewId)}${origin}`}>К предпросмотру</Link>}</>}</main>
}
