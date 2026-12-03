import { useSyncExternalStore } from 'react'
import { z } from 'zod'

const STORAGE_KEY = 'investment-dss.local-session.v1'

const answer = z.enum(['yes', 'no', 'unsure'])
const modelAssumptions = z.object({ includeFx: z.boolean(), includeCosts: z.boolean() })
const profileInput = z.object({
  amountKzt: z.number().int().positive(),
  horizonMonths: z.number().int().positive(),
  includesReserve: z.boolean().optional(),
  reserveKzt: z.number().int().nonnegative().optional(),
  maxLossPercent: z.number().min(0).max(100),
  affectsExpenses: answer.optional(),
  followHorizon: answer.optional(),
  goal: z.string().optional(),
  annualTargetPercent: z.number().optional(),
  assumptions: modelAssumptions.optional(),
}).refine((value) => !value.includesReserve || (value.reserveKzt ?? 0) < value.amountKzt, {
  path: ['reserveKzt'],
  message: 'Резерв должен быть меньше общей суммы.',
})

const requestSchema = z.object({
  amountKzt: z.number().int().positive(),
  horizonMonths: z.number().int().positive(),
  maxLossPercent: z.number().min(0).max(100),
  annualTargetPercent: z.number().optional(),
  assumptions: modelAssumptions.optional(),
  source: z.enum(['new', 'current', 'selected']).optional(),
  tickers: z.array(z.string().trim().min(1)).optional(),
})

const holdingSchema = z.object({
  asset: z.string().trim().min(1),
  weightPercent: z.number().finite().min(0).max(100),
})

const recommendationSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('READY'), allocation: z.array(holdingSchema).min(1) }),
  z.object({ status: z.literal('INFEASIBLE'), reason: z.string() }),
  z.object({ status: z.literal('INSUFFICIENT_DATA'), reason: z.string() }),
])

const outcomeSchema = z.discriminatedUnion('status', [
  ...recommendationSchema.options,
  z.object({ status: z.literal('RUNNING') }),
  z.object({ status: z.literal('FAILED'), reason: z.string() }),
  z.object({ status: z.literal('OFFLINE'), reason: z.string() }),
])

const analysisSchema = z.object({
  id: z.string(),
  request: requestSchema,
  profileId: z.string().nullable(),
  createdAt: z.string(),
  outcome: outcomeSchema,
})

const versionSchema = z.object({
  id: z.string(),
  previousVersionId: z.string().nullable(),
  analysisId: z.string(),
  createdAt: z.string(),
  allocation: z.array(holdingSchema).min(1),
  request: requestSchema,
  valuation: z.object({
    asOf: z.iso.datetime(),
    amountKzt: z.number().nonnegative(),
    datasetId: z.string().min(1),
  }).optional(),
})

const portfolioSchema = z.object({
  id: z.string(),
  name: z.string(),
  archived: z.boolean(),
  versions: z.array(versionSchema).min(1),
})

export const reportSections = {
  allocation: 'Состав портфеля',
  risk: 'Параметры риска',
  comparison: 'Сравнение с ориентиром',
  scenarios: 'Сценарии',
  explanation: 'Объяснение результата',
  sources: 'Данные и источник',
} as const

const sectionsSchema = z.enum(['allocation', 'risk', 'comparison', 'scenarios', 'explanation', 'sources'])
const reportSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  snapshotId: z.string(),
  snapshotAt: z.string(),
  request: requestSchema,
  allocation: z.array(holdingSchema),
  sections: z.array(sectionsSchema),
  status: z.enum(['READY', 'INFEASIBLE', 'INSUFFICIENT_DATA']).default('READY'),
  reason: z.string().optional(),
})

const sessionSchema = z.object({
  onboarded: z.boolean().default(false),
  signedIn: z.boolean().default(false),
  profile: z.object({
    input: profileInput,
    id: z.string(),
    savedAt: z.string(),
  }).nullable().default(null),
  watchlist: z.array(z.string()).default([]),
  analyses: z.array(analysisSchema).default([]),
  activeAnalysisId: z.string().nullable().default(null),
  portfolios: z.array(portfolioSchema).default([]),
  selectedPortfolioId: z.string().nullable().default(null),
  briefSeenOn: z.string().nullable().default(null),
  acknowledgedNotices: z.array(z.string()).default([]),
  report: reportSchema.nullable().default(null),
})

export type ProfileInput = z.infer<typeof profileInput>
export type AnalysisRequest = z.infer<typeof requestSchema>
export type AnalysisOutcome = z.infer<typeof outcomeSchema>
export type AnalysisSnapshot = z.infer<typeof analysisSchema>
export type Holding = z.infer<typeof holdingSchema>
export type VirtualPortfolio = z.infer<typeof portfolioSchema>
export type PortfolioVersion = z.infer<typeof versionSchema>
export type ReportSection = z.infer<typeof sectionsSchema>
export type ReportSnapshot = z.infer<typeof reportSchema>
export type DemoScenario = z.infer<typeof recommendationSchema>['status'] | 'FAILED' | 'OFFLINE'
export type AnalysisExecutor = (request: AnalysisRequest) => Promise<z.infer<typeof recommendationSchema>>

type StoredSession = z.infer<typeof sessionSchema>

const DEMO_CODE = '123456'

export const demoAuthCode = DEMO_CODE

export function validateDemoEmail(email: string) {
  return z.email().safeParse(email.trim()).success
}

export function verifyDemoCode(code: string) {
  return code.replace(/\s/g, '') === DEMO_CODE
}

export function availableCapital(input: Pick<ProfileInput, 'amountKzt' | 'includesReserve' | 'reserveKzt'>) {
  return input.amountKzt - (input.includesReserve ? input.reserveKzt ?? 0 : 0)
}

export function makeAnalysisRequest(input: ProfileInput): AnalysisRequest {
  return {
    amountKzt: availableCapital(input), horizonMonths: input.horizonMonths,
    maxLossPercent: input.maxLossPercent,
    annualTargetPercent: input.annualTargetPercent, assumptions: input.assumptions,
  }
}

export function validateProfile(input: ProfileInput) {
  return profileInput.safeParse(input)
}

function localDay() {
  const date = new Date()
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

function readStoredSession(): StoredSession {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      const parsed = sessionSchema.safeParse(raw ? JSON.parse(raw) : {})
      if (parsed.success) return parsed.data
    } catch {
      // Storage is optional when the browser blocks it.
    }
  }
  return sessionSchema.parse({})
}

const recovered = readStoredSession()
recovered.analyses = recovered.analyses.map((analysis) => analysis.outcome.status === 'RUNNING'
  ? { ...analysis, outcome: { status: 'FAILED', reason: 'Расчёт прерван после перезагрузки. Его можно повторить.' } }
  : analysis)
const withDerived = (session: StoredSession) => {
  const activeAnalysis = session.analyses.find(({ id }) => id === session.activeAnalysisId) ?? null
  const selectedPortfolio = session.portfolios.find(({ id, archived }) => id === session.selectedPortfolioId && !archived)
    ?? session.portfolios.find(({ archived }) => !archived) ?? null
  const valuations = selectedPortfolio?.versions.flatMap(({ valuation }) => valuation ? [valuation] : []) ?? []
  const latest = valuations.at(-1)
  const previous = valuations.at(-2)
  const comparable = latest && previous && latest.datasetId === previous.datasetId && latest.asOf > previous.asOf
  return {
    ...session, activeAnalysis, selectedPortfolio,
    selectedVersion: selectedPortfolio?.versions.at(-1) ?? null,
    hasDailyBrief: Boolean(comparable && session.briefSeenOn !== localDay()),
  }
}

let snapshot = withDerived(recovered)
const subscribers = new Set<() => void>()
const pending = new Map<string, Promise<AnalysisSnapshot>>()

function subscribe(listener: () => void) {
  subscribers.add(listener)
  return () => { subscribers.delete(listener) }
}

function update(change: (value: StoredSession) => StoredSession) {
  const previous = snapshot
  const next = change(previous)
  if (next === previous) return
  snapshot = withDerived(next)
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionSchema.parse(snapshot)))
  } catch {
    // Navigation and interactions still work in memory for this visit.
  }
  subscribers.forEach((listener) => listener())
}

function now() {
  return new Date().toISOString()
}

function key() {
  return globalThis.crypto.randomUUID?.()
    ?? [...globalThis.crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

function completeOnboarding() {
  update((value) => ({ ...value, onboarded: true }))
}

function signIn() {
  update((value) => ({ ...value, onboarded: true, signedIn: true }))
}

function signOut() {
  update((value) => ({ ...value, signedIn: false }))
}

function saveProfile(input: ProfileInput) {
  const validated = profileInput.safeParse(input)
  if (!validated.success) return null
  const profile = { id: key(), savedAt: now(), input: validated.data }
  update((value) => ({ ...value, profile }))
  return profile
}

async function fallbackExecutor(request: AnalysisRequest, scenario: DemoScenario): Promise<AnalysisOutcome> {
  switch (scenario) {
    case 'OFFLINE':
      return { status: 'OFFLINE', reason: 'Соединение недоступно. Откройте предыдущий результат или повторите позже.' }
    case 'FAILED':
      return { status: 'FAILED', reason: 'Не удалось завершить расчёт. Попробуйте ещё раз.' }
    case 'INSUFFICIENT_DATA':
      return { status: 'INSUFFICIENT_DATA', reason: 'Не хватает сопоставимых наблюдений по котировкам или USD/KZT.' }
    case 'INFEASIBLE':
      return { status: 'INFEASIBLE', reason: 'В учебном наборе нет допустимого сценария при заданных ограничениях.' }
    default:
      if (request.maxLossPercent === 0) {
        return { status: 'INFEASIBLE', reason: 'В учебном наборе нет допустимого сценария с нулевым лимитом потерь.' }
      }
      return { status: 'READY', allocation: [
        { asset: 'VOO', weightPercent: 45 },
        { asset: 'BND', weightPercent: 35 },
        { asset: 'KZT', weightPercent: 20 },
      ] }
  }
}

function runAnalysis(request: AnalysisRequest, scenario: DemoScenario = 'READY', executor?: AnalysisExecutor) {
  const cleanRequest = requestSchema.parse(request)
  const dedupKey = JSON.stringify([scenario, cleanRequest, snapshot.profile?.id])
  const active = pending.get(dedupKey)
  if (active) return active

  const run: AnalysisSnapshot = {
    id: key(), request: cleanRequest, profileId: snapshot.profile?.id ?? null,
    createdAt: now(), outcome: { status: 'RUNNING' },
  }
  const execute = async (): Promise<AnalysisSnapshot> => {
    let outcome: AnalysisOutcome
    try {
      outcome = executor && scenario !== 'OFFLINE' && !(scenario === 'READY' && cleanRequest.maxLossPercent === 0)
        ? recommendationSchema.parse(await executor(cleanRequest))
        : await fallbackExecutor(cleanRequest, scenario)
    } catch {
      outcome = { status: 'FAILED', reason: 'Не удалось завершить расчёт. Повторите запрос.' }
    }
    const result = { ...run, outcome }
    update((value) => ({
      ...value,
      analyses: value.analyses.map((item) => item.id === run.id ? result : item),
    }))
    return result
  }

  update((value) => ({ ...value, activeAnalysisId: run.id, analyses: [run, ...value.analyses] }))
  const result = Promise.resolve().then(execute).finally(() => pending.delete(dedupKey))
  pending.set(dedupKey, result)
  return result
}

function setActiveAnalysis(id: string) {
  if (snapshot.analyses.some((item) => item.id === id)) update((value) => ({ ...value, activeAnalysisId: id }))
}

function toggleWatchlist(ticker: string) {
  const symbol = ticker.trim().toUpperCase()
  if (!symbol) return false
  const added = !snapshot.watchlist.includes(symbol)
  update((value) => ({
    ...value,
    watchlist: added ? [...value.watchlist, symbol] : value.watchlist.filter((item) => item !== symbol),
  }))
  return added
}

function selectPortfolio(id: string) {
  if (!snapshot.portfolios.some((p) => p.id === id && !p.archived)) return false
  update((value) => ({ ...value, selectedPortfolioId: id }))
  return true
}

function savePortfolio(runId = snapshot.activeAnalysisId, name = 'Мой виртуальный портфель') {
  const run = snapshot.analyses.find((item) => item.id === runId)
  if (run?.outcome.status !== 'READY') return null
  const existing = snapshot.portfolios.find((item) => item.versions[0]?.analysisId === run.id)
  if (existing) {
    selectPortfolio(existing.id)
    return existing
  }
  const version: PortfolioVersion = {
    id: key(), analysisId: run.id, createdAt: now(),
    allocation: run.outcome.allocation, request: run.request, previousVersionId: null,
  }
  const portfolio: VirtualPortfolio = {
    id: key(), name: name.trim() || 'Мой виртуальный портфель', archived: false, versions: [version],
  }
  update((value) => ({
    ...value, selectedPortfolioId: portfolio.id, portfolios: [portfolio, ...value.portfolios],
  }))
  return portfolio
}

function renamePortfolio(id: string, name: string) {
  if (!name.trim() || !snapshot.portfolios.some((p) => p.id === id && !p.archived)) return false
  update((value) => ({
    ...value, portfolios: value.portfolios.map((p) => p.id === id ? { ...p, name: name.trim() } : p),
  }))
  return true
}

function archivePortfolio(id: string) {
  if (!snapshot.portfolios.some((p) => p.id === id && !p.archived)) return false
  update((value) => ({
    ...value,
    selectedPortfolioId: value.selectedPortfolioId === id ? null : value.selectedPortfolioId,
    portfolios: value.portfolios.map((p) => p.id === id ? { ...p, archived: true } : p),
  }))
  return true
}

function saveOptimization(allocation: Holding[], baseVersionId = snapshot.selectedVersion?.id) {
  const parsed = z.array(holdingSchema).min(1).safeParse(allocation)
  if (!parsed.success || Math.abs(parsed.data.reduce((sum, holding) => sum + holding.weightPercent, 0) - 100) > 0.001) return null
  if (new Set(parsed.data.map((holding) => holding.asset)).size !== parsed.data.length) return null
  const portfolio = snapshot.selectedPortfolio
  const base = snapshot.selectedVersion
  if (!portfolio || !base || !baseVersionId) return null
  const existing = portfolio.versions.find((version) => version.previousVersionId === baseVersionId)
  if (existing) return existing
  if (baseVersionId !== base.id) return null
  const version: PortfolioVersion = {
    ...base, id: key(), createdAt: now(), allocation: parsed.data, previousVersionId: base.id, valuation: undefined,
  }
  update((value) => ({
    ...value,
    portfolios: value.portfolios.map((item) => item.id === portfolio.id
      ? { ...item, versions: [...item.versions, version] }
      : item),
  }))
  return version
}

function markBriefSeen() {
  update((value) => ({ ...value, briefSeenOn: localDay() }))
}

function acknowledgeNotice(id: string) {
  update((value) => value.acknowledgedNotices.includes(id)
    ? value : { ...value, acknowledgedNotices: [...value.acknowledgedNotices, id] })
}

type ReportSource = { type: 'analysis' | 'portfolio'; id: string }

function prepareReport(sections: ReportSection[], source?: ReportSource) {
  let version: PortfolioVersion | null = null
  let analysis: AnalysisSnapshot | null = null
  if (source?.type === 'portfolio') {
    version = snapshot.portfolios.flatMap((p) => p.versions).find((v) => v.id === source.id) ?? null
  } else if (source?.type === 'analysis') {
    analysis = snapshot.analyses.find((r) => r.id === source.id) ?? null
  } else {
    version = snapshot.selectedVersion
    analysis = version ? null : snapshot.activeAnalysis
  }
  if (!version && (!analysis || ['RUNNING', 'OFFLINE', 'FAILED'].includes(analysis.outcome.status))) return null
  const saved = version ?? analysis
  if (!saved) return null
  const status = analysis?.outcome.status === 'INFEASIBLE' || analysis?.outcome.status === 'INSUFFICIENT_DATA'
    ? analysis.outcome.status : 'READY'
  const requestSections = [...new Set(sections)]
  if (snapshot.report?.snapshotId === saved.id
    && snapshot.report.sections.length === requestSections.length
    && snapshot.report.sections.every((section, index) => section === requestSections[index])) return snapshot.report
  const report: ReportSnapshot = {
    id: key(),
    createdAt: now(),
    snapshotId: saved.id,
    snapshotAt: saved.createdAt,
    request: saved.request,
    allocation: version?.allocation ?? (analysis?.outcome.status === 'READY' ? analysis.outcome.allocation : []),
    sections: requestSections,
    status,
    reason: analysis?.outcome.status === 'INFEASIBLE' || analysis?.outcome.status === 'INSUFFICIENT_DATA'
      ? analysis.outcome.reason : undefined,
  }
  update((value) => ({ ...value, report }))
  return report
}

function clearLocalData() {
  pending.clear()
  update(() => sessionSchema.parse({}))
}

const operations = {
  completeOnboarding, signIn, signOut, saveProfile, runAnalysis, setActiveAnalysis,
  toggleWatchlist, savePortfolio, selectPortfolio, renamePortfolio, archivePortfolio,
  saveOptimization, markBriefSeen, acknowledgeNotice, prepareReport, clearLocalData,
}

export function useDiplomaSession() {
  const state = useSyncExternalStore(subscribe, () => snapshot, () => snapshot)
  return { state, ...operations }
}
