// Local development fixture only. No real authentication, data or investment calculation.
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { buildTestPdf } from './mock-pdf.mjs'
const date = '2026-12-01'
const quote = { ticker:'VOO', name:'Пример ETF', kind:'ETF', price:100, currency:'USD', asOf:date, changePercent:1.2, changePeriod:'1 день', source:'Тестовый источник', sector:'Индексы', exchange:'TEST', logoUrl:'fixtures/logos/index-sample.png' }
const instruments = [
  quote,
  { ...quote, ticker:'BND', name:'Пример облигационного ETF', logoUrl:null },
  { ...quote, ticker:'TESTE', kind:'Акция', name:'Тестовая акция', sector:'Пример сектора', logoUrl:'fixtures/logos/equity-sample.png' },
  { ...quote, ticker:'TESTB', kind:'Облигация', name:'Тестовая облигация', sector:'Долговые инструменты', logoUrl:'fixtures/logos/bond-sample.png' },
]
const instrumentByTicker = new Map(instruments.map(item => [item.ticker, item]))
const logoFiles = new Set(instruments.map(item => item.logoUrl).filter(Boolean))
const initialNotificationSettings = {notice:'Тестовый сервис сохраняет выбор только до перезапуска и не отправляет уведомления.',categories:[{id:'risk',title:'Изменение оценочного риска',description:'События об изменениях риска виртуального портфеля.',enabled:true,available:true},{id:'data',title:'Статус данных',description:'Сообщения об актуальности рыночных данных.',enabled:true,available:true},{id:'email',title:'Уведомления по email',description:'Доставка на электронную почту.',enabled:false,available:false}]}
const sessions = new Map()
const accounts = new Map()
function createAccount(email, password) {
  const account = {
    email, password, profile: null, notificationSettings: structuredClone(initialNotificationSettings),
    watch: [], portfolios: [], runs: [], reports: [], previews: [], optimizations: [], imports: [],
    jobs: new Map(), idempotency: new Map(), acknowledgedAlerts: new Set(),
  }
  accounts.set(email, account)
  return account
}
function resetAccounts() {
  sessions.clear()
  accounts.clear()
  createAccount('demo@example.com', 'demo-password')
}
resetAccounts()

const mockPort = Number(process.env.DSS_MOCK_PORT ?? 4178)
const mockBase = `http://127.0.0.1:${mockPort}`
const analysisDelay = Number(process.env.DSS_MOCK_ANALYSIS_MS ?? 2800)
const responseDelay = Number(process.env.DSS_MOCK_RESPONSE_MS ?? 0)
const outcomes = new Set(['READY','INFEASIBLE','INSUFFICIENT_DATA','STALE_DATA','MODEL_UNAVAILABLE','FAILED'])
const fixtureSource = 'Тестовый источник'
const findPortfolio = (account, id) => account.portfolios.find(item => item.id === id)
const snapshot = ({ id, status, input, allocation }) => ({
  id, status, ...input, asOf: date, source: fixtureSource,
  ...(status === 'READY' ? { allocation, rationale: 'Тестовый состав для проверки интерфейса.', forecast: { lowerPercent: -5, upperPercent: 8, period: `${input.horizonMonths} мес.` } } : {}),
  ...(status === 'INFEASIBLE' ? { reason: 'Тестовый отказ при заданных ограничениях.' } : {}),
  ...(status === 'INSUFFICIENT_DATA' ? { reason: 'Тестовый инструмент без достаточной истории.', sampleSize: 12, missingMetrics: ['CVaR'] } : {}),
  ...(status === 'STALE_DATA' ? { reason: 'Тестовые котировки требуют обновления.' } : {}),
  ...(status === 'MODEL_UNAVAILABLE' ? { reason: 'Тестовая модель недоступна.' } : {}),
  ...(status === 'FAILED' ? { reason: 'Тестовый сбой расчёта.' } : {}),
  ...(status === 'CANCELLED' ? { reason: 'Тестовый расчёт отменён.' } : {}),
})

function analysisResult(account, job) {
  const elapsed = Date.now() - job.startedAt
  const status = job.cancelled ? 'CANCELLED' : elapsed >= analysisDelay ? job.outcome : elapsed < analysisDelay / 5 ? 'QUEUED' : 'RUNNING'
  const result = snapshot({ ...job, status })
  const saved = account.portfolios.find(item => item.analysisId === job.id)
  if (saved) result.portfolioId = saved.id
  if (status === 'QUEUED') result.stage = 'В очереди на расчёт'
  if (status === 'RUNNING') result.stage = elapsed < analysisDelay * .6 ? 'Проверяем тестовые котировки и исходные данные' : 'Готовим тестовый сценарий и объяснение'
  return result
}

function startJob(account, input) {
  const { profile, jobs, runs } = account
  const selectedPortfolio = input.source === 'current' ? findPortfolio(account, input.portfolioId) : undefined
  const amountKzt = input.amountKzt ?? (profile.amountKzt - (profile.includesReserve ? profile.reserveKzt : 0))
  const horizonMonths = input.horizonMonths ?? profile.horizonMonths
  const maxLossPercent = input.maxLossPercent ?? profile.maxLossPercent
  const tickers = input.source === 'selected' ? input.tickers : selectedPortfolio?.holdings.map(item => item.ticker) ?? ['VOO', 'BND']
  if (!Array.isArray(tickers) || !tickers.length || tickers.some(ticker => typeof ticker !== 'string' || !ticker.trim())) return null
  const supported = tickers.every(ticker => instrumentByTicker.has(ticker))
  const scenario = process.env.DSS_MOCK_ANALYSIS_STATUS
  const outcome = outcomes.has(scenario) ? scenario : !supported ? 'INSUFFICIENT_DATA' : maxLossPercent === 0 ? 'INFEASIBLE' : 'READY'
  const unique = [...new Set(tickers)]
  const allocation = unique.map((asset, index) => {
    const instrument = instrumentByTicker.get(asset)
    const weightPercent = unique.length === 2 ? (index === 0 ? 60 : 40) : 100 / unique.length
    return { asset, weightPercent, name: instrument?.name, kind: instrument?.kind, currency: instrument?.currency, logoUrl: instrument?.logoUrl, rationale: 'Тестовое объяснение' }
  })
  const job = { id: randomUUID(), startedAt: Date.now(), input: { amountKzt, horizonMonths, maxLossPercent }, outcome, allocation, cancelled: false }
  jobs.set(job.id, job)
  runs.unshift(job.id)
  return job
}

function savePortfolio(account, result) {
  const item = {
    id: randomUUID(), name: 'Тестовый портфель', valuationKzt: result.amountKzt, asOf: date,
    changePercent: null, period: null, versionId: randomUUID(), analysisId: result.id,
    horizonMonths: result.horizonMonths, initialKzt: result.amountKzt,
    holdings: result.allocation.map(position => ({ ticker: position.asset, name: position.name, logoUrl: position.logoUrl, weightPercent: position.weightPercent, valueKzt: result.amountKzt * position.weightPercent / 100 })),
    risk: [], diversification: [], attribution: [], events: [], versions: [],
  }
  if (process.env.DSS_MOCK_BRIEF === 'true') {
    item.changePercent = 1
    item.period = '1 день'
    item.asOf = '2026-12-02'
    item.valuationKzt = Math.round(result.amountKzt * 1.01)
    item.holdings = item.holdings.map(holding => ({ ...holding, valueKzt: item.valuationKzt * holding.weightPercent / 100 }))
  }
  item.versions.push({ id: item.versionId, createdAt: date, name: item.name, holdings: structuredClone(item.holdings), asOf: date })
  item.events.push({ id: randomUUID(), date, title: 'Тестовое создание портфеля', description: 'Исходная виртуальная версия.', versionId: item.versionId, analysisId: result.id })
  account.portfolios.unshift(item)
  return item
}
const serviceInfo = () => ({title:'Тестовые сведения',asOf:date,source:fixtureSource,sections:[{title:'Информация',text:'Содержимое для проверки интерфейса.'}]})
const server=http.createServer(async(req,res)=>{
 const origin=req.headers.origin;if(origin&&/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Access-Control-Allow-Credentials','true')}
 res.setHeader('Access-Control-Allow-Headers','Content-Type, Idempotency-Key');res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,DELETE,PATCH,OPTIONS');if(req.method==='OPTIONS'){res.writeHead(204);return res.end()}
 const url=new URL(req.url,'http://localhost');const path=url.pathname;const method=req.method;const chunks=[];for await(const chunk of req)chunks.push(chunk);let body={};try{body=JSON.parse(Buffer.concat(chunks).toString()||'{}')}catch{ /* Multipart fixture routes read no JSON fields. */ }
 const send=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
 const decode=value=>decodeURIComponent(value);let m
 if (responseDelay > 0) await new Promise(resolve => setTimeout(resolve, responseDelay))
 if (process.env.DSS_MOCK_FAIL_PATH === path) return send({ requestId: 'mock-failure' }, 503)
 if(path==='/api/test/reset' && method==='POST' && process.env.DSS_MOCK_TEST_RESET==='true'){resetAccounts();return send(null)}
 if (method === 'GET' && logoFiles.has(path.slice('/api/'.length)) && path.startsWith('/api/')) {
   const file = await readFile(new URL(`./${path.slice('/api/'.length)}`, import.meta.url))
   res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=3600' })
   return res.end(file)
 }
 const token = req.headers.cookie?.split('; ').find(cookie => cookie.startsWith('dss_mock_session='))?.slice('dss_mock_session='.length)
 const account = sessions.get(token)
 const sessionData = (user) => ({ user: { email: user.email }, hasProfile: Boolean(user.profile) })
 if (path === '/api/session') return account ? send(sessionData(account)) : send({}, 401)
 if (method === 'POST' && (path === '/api/auth/login' || path === '/api/auth/register')) {
   const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
   const password = body.password
   if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' || password.length < 8) return send({}, 422)
   let user = accounts.get(email)
   if (path === '/api/auth/register') {
     if (user) return send({}, 409)
     user = createAccount(email, password)
   } else if (user?.password !== password) return send({}, 401)
   sessions.delete(token)
   const nextToken = randomUUID()
   sessions.set(nextToken, user)
   res.setHeader('Set-Cookie', `dss_mock_session=${nextToken}; Path=/api; HttpOnly; SameSite=Lax`)
   return send(sessionData(user))
 }
 if (path === '/api/auth/password-reset') return send(null)
 if (path === '/api/auth/logout') {
   sessions.delete(token)
   res.setHeader('Set-Cookie', 'dss_mock_session=; Path=/api; HttpOnly; SameSite=Lax; Max-Age=0')
   return send(null)
 }
 if (['/api/service/terms', '/api/service/privacy'].includes(path)) return send(serviceInfo())
 if (!account) return send({}, 401)
 const { portfolios, jobs, runs, reports, previews, optimizations, imports, idempotency, acknowledgedAlerts } = account
 const portfolio = id => findPortfolio(account, id)
 if(path==='/api/account/export')return send({downloadUrl:''})
 if(path==='/api/account'&&method==='DELETE')return send({status:'PENDING'})
 if(path==='/api/profiles/current')return account.profile?send({id:'profile1',input:account.profile}):send({},404)
 if(path==='/api/profiles'&&method==='POST'){const key=req.headers['idempotency-key'];if(key&&idempotency.has(key))return send(idempotency.get(key));account.profile=body;const result={id:'profile1'};if(key)idempotency.set(key,result);return send(result)}
 if (path === '/api/home') {
   const primary = portfolios.find(item => !item.archived)
   const latest = runs.length ? analysisResult(account, jobs.get(runs[0])) : null
   return send({
     portfolio: primary ? { ...primary, valueKzt: primary.valuationKzt } : null,
     decision: latest ? { runId: latest.id, status: latest.status, summary: latest.rationale ?? latest.stage ?? latest.reason, asOf: latest.asOf } : null,
     risk: null,
   })
 }
 if (path === '/api/daily-brief') {
   const comparable = portfolios.find(item => !item.archived && item.changePercent != null && item.period)
   return send({ eligible: Boolean(comparable), asOf: comparable?.asOf ?? null, period: comparable?.period ?? null, cards: comparable ? [{ id:'brief1', title:'Тестовое изменение стоимости', value:`${comparable.changePercent}%`, text:'Пример виртуального изменения.', actionPath:`/portfolios/${comparable.id}`, actionLabel:'Открыть портфель' }] : [] })
 }
 if(path==='/api/instruments')return send(instruments.filter(q=>`${q.ticker} ${q.name}`.toLowerCase().includes((url.searchParams.get('q')||'').toLowerCase())))
 if(path==='/api/watchlist')return send(account.watch)
 if((m=path.match(/^\/api\/watchlist\/([^/]+)$/))){const ticker=decode(m[1]);account.watch=method==='PUT'?[...new Set([...account.watch,ticker])]:account.watch.filter(t=>t!==ticker);return send(null)}
 if((m=path.match(/^\/api\/instruments\/([^/]+)(?:\/(history|risk|model|fundamentals))?$/))){const item=instrumentByTicker.get(decode(m[1]));if(!item)return send({},404);if(!m[2])return send(item);if(m[2]==='history')return send({points:[{date:'2026-11-01',price:98},{date,price:100}],currency:'USD',source:'Тестовый источник',asOf:date});return send({items:[],asOf:date,source:'Тестовый источник',warning:'Тестовые показатели отсутствуют.'})}
 if (path === '/api/analysis-runs' && method === 'POST') {
   const key = req.headers['idempotency-key']
   const existing = key && idempotency.get(`run:${key}`)
   if (existing) return send(analysisResult(account, jobs.get(existing)))
   if (!account.profile || body.profileId !== 'profile1' || (body.source === 'current' && !portfolios.some(item => item.id === body.portfolioId && !item.archived))) return send({}, 400)
   const job = startJob(account, body)
   if (!job) return send({}, 400)
   if (key) idempotency.set(`run:${key}`, job.id)
   return send(analysisResult(account, job))
 }
 if (path === '/api/analysis-runs') return send(runs.map(id => {
   const result = analysisResult(account, jobs.get(id))
   return { id, status: result.status, createdAt: new Date(jobs.get(id).startedAt).toISOString(), horizonMonths: result.horizonMonths }
 }))
 if ((m = path.match(/^\/api\/analysis-runs\/([^/]+)(?:\/([^/]+))?$/))) {
   const job = jobs.get(decode(m[1]))
   if (!job) return send({}, 404)
   const result = analysisResult(account, job)
   if (!m[2]) return send(result)
   if (m[2] === 'cancel' && method === 'POST') {
     if (!['QUEUED', 'RUNNING', 'CANCELLED'].includes(result.status)) return send({}, 409)
     job.cancelled = true
     return send(analysisResult(account, job))
   }
   if (m[2] === 'alternatives') return send({ asOf: date, items: [] })
   if (m[2] === 'outcome') {
     if (result.status !== 'READY') return send({}, 409)
     return send({
       title: 'Прогноз и фактический результат', asOf: result.asOf, source: fixtureSource,
       status: 'PENDING_OUTCOME', comparison: { period: result.forecast.period, forecast: result.forecast }, sections: [],
     })
   }
   if (['explanation','factors','sources','uncertainty','assumptions'].includes(m[2])) {
     return send({ title:'Тестовые данные снимка', asOf:date, source:fixtureSource, sections:[{ title:'Сведения', text:'Демонстрационный текст для проверки интерфейса.' }] })
   }
   return send({}, 404)
 }
 if (path === '/api/portfolios' && method === 'POST') {
   const key = req.headers['idempotency-key']
   if (key && idempotency.has(`portfolio:${key}`)) return send(idempotency.get(`portfolio:${key}`))
   const job = jobs.get(body.analysisId)
   if (!job) return send({}, 404)
   const result = analysisResult(account, job)
   if (result.status !== 'READY') return send({}, 409)
   const item = portfolios.find(record => record.analysisId === result.id) ?? savePortfolio(account, result)
   const response = { id: item.id }
   if (key) idempotency.set(`portfolio:${key}`, response)
   return send(response)
 }
 if(path==='/api/portfolios')return send(portfolios.filter(item => !item.archived))
 if((m=path.match(/^\/api\/portfolios\/([^/]+)\/valuations$/))){const item=portfolio(decode(m[1]));if(!item)return send({},404);return send({points:item.valuationKzt===null?[]:[...(item.changePercent == null ? [] : [{date,valueKzt:item.initialKzt}]),{date:item.asOf,valueKzt:item.valuationKzt}],asOf:item.asOf,source:fixtureSource})}
 if((m=path.match(/^\/api\/portfolios\/([^/]+)\/versions\/([^/]+)$/))){const version=portfolio(decode(m[1]))?.versions.find(v=>v.id===decode(m[2]));return version?send(version):send({},404)}
 if ((m = path.match(/^\/api\/portfolios\/([^/]+)\/history$/))) {
   const item = portfolio(decode(m[1]))
   return item ? send(item.events) : send({}, 404)
 }
 if ((m = path.match(/^\/api\/portfolios\/([^/]+)\/observation(?:\/(start|complete))?$/))) {
   const item = portfolio(decode(m[1]))
   if (!item) return send({}, 404)
   const canStart = Boolean(!item.archived && item.analysisId && item.valuationKzt !== null)
   const observation = item.observation ?? {
     status:'NOT_STARTED', asOf:item.asOf, startKzt:null, currentKzt:null, horizonMonths:item.horizonMonths ?? null,
     startedAt:null, analysisId:item.analysisId, canStart,
     note:canStart ? 'Тестовый эксперимент с виртуальной стоимостью.' : 'Для запуска нужен сохранённый тестовый сценарий с начальной оценкой.',
   }
   if (!m[2] && method === 'GET') return send(observation)
   if (!m[2] || method !== 'POST') return send({}, 405)
   const key = req.headers['idempotency-key']
   const cacheKey = key && `observation:${item.id}:${m[2]}:${key}`
   if (cacheKey && idempotency.has(cacheKey)) return send(idempotency.get(cacheKey))
   const starting = m[2] === 'start'
   const allowed = starting ? observation.status === 'NOT_STARTED' && observation.canStart : observation.status === 'ACTIVE' && observation.canComplete
   if (!allowed) return send({}, 409)
   const timestamp = new Date().toISOString()
   item.observation = {
     ...observation, status:starting ? 'ACTIVE' : 'COMPLETE', startedAt:starting ? timestamp : observation.startedAt,
     currentKzt:item.valuationKzt, startKzt:starting ? item.valuationKzt : observation.startKzt,
     canStart:false, canComplete:starting,
   }
   item.events.unshift({ id:randomUUID(), date:timestamp, title:starting ? 'Тестовое наблюдение начато' : 'Тестовое наблюдение завершено', description:'Сохранено состояние виртуального эксперимента.', analysisId:item.analysisId })
   if (cacheKey) idempotency.set(cacheKey, item.observation)
   return send(item.observation)
 }
 if (method === 'POST' && (m = path.match(/^\/api\/portfolios\/([^/]+)\/archive$/))) {
   const item = portfolio(decode(m[1]))
   if (!item) return send({}, 404)
   item.archived = true
   return send(null)
 }
 if ((m = path.match(/^\/api\/portfolios\/([^/]+)\/optimizations$/)) && method === 'POST') {
   const item = portfolio(decode(m[1]))
   if (!item) return send({}, 404)
   const key = req.headers['idempotency-key']
   const cacheKey = key && `optimization:${item.id}:${key}`
   if (cacheKey && idempotency.has(cacheKey)) return send(idempotency.get(cacheKey))
   if (item.archived || item.versionId !== body.versionId) return send({}, 409)
   const usable = item.holdings.length === 2 && item.valuationKzt !== null && body.maxTurnoverPercent !== 0
   const response = usable ? {
     id: randomUUID(), status: 'READY', summary: 'Тестовое сравнение с равными долями.', canSave: true,
     comparison: [{ label:'Оценка риска', before:'−10%', proposed:'−8%' }],
     changes: item.holdings.map(position => ({ ticker: position.ticker, logoUrl: position.logoUrl, before: position.weightPercent, proposed: 50 })),
   } : { id: randomUUID(), status: 'INSUFFICIENT_DATA', reason: 'В этой тестовой конфигурации нет варианта для сравнения.', canSave: false }
   optimizations.push({ portfolioId: item.id, baseVersionId: item.versionId, response })
   if (cacheKey) idempotency.set(cacheKey, response)
   return send(response)
 }
 if ((m = path.match(/^\/api\/portfolios\/([^/]+)\/optimizations\/([^/]+)(\/save)?$/))) {
   const item = portfolio(decode(m[1]))
   const optimization = item && optimizations.find(entry => entry.portfolioId === item.id && entry.response.id === decode(m[2]))
   if (!item || !optimization) return send({}, 404)
   if (!m[3]) return send(optimization.response)
   const key = req.headers['idempotency-key']
   const cacheKey = key && `optimization-save:${item.id}:${optimization.response.id}:${key}`
   if (cacheKey && idempotency.has(cacheKey)) return send(idempotency.get(cacheKey))
   if (item.archived || optimization.response.status !== 'READY' || item.versionId !== optimization.baseVersionId) return send({}, 409)
   const newWeights = new Map(optimization.response.changes.map(position => [position.ticker, position.proposed]))
   item.holdings = item.holdings.map(position => {
     const weightPercent = newWeights.get(position.ticker)
     return { ...position, weightPercent, valueKzt: item.valuationKzt * weightPercent / 100 }
   })
   item.versionId = randomUUID()
   const createdAt = new Date().toISOString()
   item.versions.push({ id: item.versionId, createdAt, name: item.name, holdings: structuredClone(item.holdings), asOf: item.asOf })
   item.events.unshift({ id: randomUUID(), date: createdAt, title: 'Тестовая версия оптимизации', description: 'Веса изменены в локальном тестовом стенде.', versionId: item.versionId })
   const response = { id: item.id }
   if (cacheKey) idempotency.set(cacheKey, response)
   return send(response)
 }
 if((m=path.match(/^\/api\/portfolios\/([^/]+)$/))){const p=portfolio(decode(m[1]));if(!p)return send({},404);if(method==='PATCH'){if(p.archived)return send({},409);p.name=body.name};return send(p)}
 if(path==='/api/notification-settings'&&method==='GET')return send(account.notificationSettings)
 if(path==='/api/notification-settings'&&method==='PUT'){if(!Array.isArray(body.categories)||body.categories.some(item=>typeof item?.id!=='string'||typeof item?.enabled!=='boolean'||!account.notificationSettings.categories.some(category=>category.available&&category.id===item.id)))return send({},400);account.notificationSettings={...account.notificationSettings,categories:account.notificationSettings.categories.map(category=>{const update=body.categories.find(item=>item.id===category.id);return update&&category.available?{...category,enabled:update.enabled}:category})};return send(account.notificationSettings)}
 if (path === '/api/alerts') return send(portfolios.filter(item => item.analysisId).map(item => ({
   id: item.id, title: 'Тестовый срез портфеля', text: 'Виртуальная оценка доступна в карточке портфеля.',
   createdAt: item.asOf, read: acknowledgedAlerts.has(item.id), actionPath: `/portfolios/${item.id}`,
 })))
 if ((m = path.match(/^\/api\/alerts\/([^/]+)\/acknowledge$/)) && method === 'POST') {
   const item = portfolio(decode(m[1]))
   if (!item?.analysisId) return send({}, 404)
   acknowledgedAlerts.add(item.id)
   return send(null)
 }

 if(path==='/api/imports'&&method==='POST'){const draft={id:randomUUID(),asOf:date,warning:'Тестовый стенд показывает заранее заданные строки и не разбирает файл.',rows:[{id:'row1',ticker:'VOO',logoUrl:quote.logoUrl,quantity:2,status:'OK'},{id:'row2',ticker:'UNKNOWN',quantity:1,status:'UNKNOWN',message:'Пример ошибки распознавания'}]};imports.push(draft);return send(draft)}
 if (method === 'PATCH' && (m = path.match(/^\/api\/imports\/([^/]+)\/rows\/([^/]+)$/))) {
   const draft = imports.find(item => item.id === decode(m[1]))
   const row = draft?.rows.find(item => item.id === decode(m[2]))
   if (!row) return send({}, 404)
   const instrument = instrumentByTicker.get(body.ticker)
   if (!instrument || draft.rows.some(item => item !== row && item.ticker === body.ticker)) return send({}, 422)
   if (draft.portfolioId) return send({}, 409)
   Object.assign(row, { ticker: instrument.ticker, logoUrl: instrument.logoUrl, status: 'OK', message: 'Тестовое исправление' })
   return send(draft)
 }
 if (method === 'POST' && (m = path.match(/^\/api\/imports\/([^/]+)\/confirm$/))) {
   const draft = imports.find(item => item.id === decode(m[1]))
   if (!draft) return send({}, 404)
   if (draft.portfolioId) return send({ portfolioId: draft.portfolioId })
   if (draft.rows.some(row => row.status !== 'OK' || !(row.quantity > 0))) return send({}, 422)
   const holdings = draft.rows.map(row => ({
     ticker: row.ticker, logoUrl: row.logoUrl, quantity: row.quantity, weightPercent: null,
     name: instrumentByTicker.get(row.ticker)?.name, valueKzt: null,
   }))
   const item = {
     id: randomUUID(), name: 'Тестовый импорт', valuationKzt: null, asOf: date, changePercent: null, period: null,
     versionId: randomUUID(), holdings, risk: [], diversification: [], attribution: [], events: [], versions: [],
   }
   item.versions.push({ id: item.versionId, createdAt: date, name: item.name, holdings: structuredClone(holdings), asOf: date })
   item.events.push({ id: randomUUID(), date, title: 'Тестовый импорт позиций', description: 'Сохранены проверенные позиции.', versionId: item.versionId })
   portfolios.unshift(item)
   draft.portfolioId = item.id
   return send({ portfolioId: item.id })
 }
 if(path==='/api/connections/paper')return send({status:'UNAVAILABLE',asOf:null,message:'Тестовый сервис не подключает брокера.'})
 if((m=path.match(/^\/api\/(service|methodology)\/([^/]+)$/)))return send(serviceInfo())
 if (path === '/api/report-previews' && method === 'POST') {
   const job = jobs.get(body.runId)
   if (!job) return send({}, 404)
   const existing = req.headers['idempotency-key'] && idempotency.get(`preview:${req.headers['idempotency-key']}`)
   if (existing) return send(existing)
   const result = analysisResult(account, job)
   if (['QUEUED', 'RUNNING', 'CANCELLED', 'FAILED'].includes(result.status)) return send({}, 409)
   const allowedSections = ['allocation', 'risk', 'scenarios', 'explanation', 'sources']
   if (!Array.isArray(body.sections) || !body.sections.length || body.sections.some(section => !allowedSections.includes(section))) return send({}, 400)
   const id = randomUUID()
   const preview = { id, runId: job.id, asOf: result.asOf, previewUrl: `/api/report-previews/${id}/file`, warning: 'PDF содержит тестовый снимок сценария.' }
   previews.push({ ...preview, file: buildTestPdf(result, [...new Set(body.sections)]) })
   const key = req.headers['idempotency-key']
   if (key) idempotency.set(`preview:${key}`, preview)
   return send(preview)
 }
 if ((m = path.match(/^\/api\/report-previews\/([^/]+)(\/file)?$/))) {
   const entry = previews.find(preview => preview.id === decode(m[1]))
   if (!entry) return send({}, 404)
   const { file, ...preview } = entry
   if (!m[2]) return send(preview)
   res.writeHead(200, { 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store', 'Content-Disposition': 'inline' })
   return res.end(file)
 }
 if (path === '/api/reports' && method === 'POST') {
   const preview = previews.find(item => item.id === body.previewId)
   if (!preview) return send({}, 404)
   const key = req.headers['idempotency-key']
   const cacheKey = key && `report:${key}`
   if (cacheKey && idempotency.has(cacheKey)) return send(idempotency.get(cacheKey))
   const id = randomUUID()
   const report = {
     id, status: 'READY', fileName: 'test-scenario.pdf', generatedAt: new Date().toISOString(), asOf: preview.asOf,
     downloadUrl: `/api/reports/${id}/file`, sizeBytes: preview.file.length,
   }
   const queued = { id, status: 'QUEUED' }
   reports.push({ ...report, file: preview.file, readyAt: Date.now() + 1000 })
   if (cacheKey) idempotency.set(cacheKey, queued)
   return send(queued)
 }
 if ((m = path.match(/^\/api\/reports\/([^/]+)(\/file)?$/))) {
   const entry = reports.find(item => item.id === decode(m[1]))
   if (!entry) return send({}, 404)
   const { file, readyAt, ...report } = entry
   if (Date.now() < readyAt) return m[2] ? send({}, 409) : send({ id: report.id, status: 'RUNNING' })
   if (!m[2]) return send(report)
   res.writeHead(200, { 'Content-Type': 'application/pdf', 'Cache-Control': 'no-store', 'Content-Disposition': 'attachment; filename="test-scenario.pdf"' })
   return res.end(file)
 }
 return send({message:'Тестовый обработчик отсутствует'},404)
})
server.listen(mockPort,'127.0.0.1',()=>console.log(`Тестовый API: ${mockBase}/api`))
const viteArgs = ['node_modules/vite/bin/vite.js', ...(process.argv.includes('--preview') ? ['preview'] : []), '--host', '127.0.0.1']
if (process.env.DSS_MOCK_WEB_PORT) viteArgs.push('--port', process.env.DSS_MOCK_WEB_PORT, '--strictPort')
const vite=spawn(process.execPath,viteArgs,{cwd:process.cwd(),stdio:'inherit',env:{...process.env,DSS_MOCK_PROXY:mockBase,VITE_API_BASE_URL:'/api',VITE_MOCK_DATA:'true'}})
const stop=()=>{vite.kill('SIGTERM');server.close()};process.on('SIGINT',stop);process.on('SIGTERM',stop);vite.on('exit',()=>server.close())
