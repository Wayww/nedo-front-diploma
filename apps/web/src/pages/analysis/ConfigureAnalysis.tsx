import { Icon } from '../../shared/ui/Icon'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { getCurrentProfile } from '../../features/risk-profile/profile.api'
import { getPortfolios } from '../../features/portfolio/portfolio.api'
import { startConfiguredAnalysis } from '../../features/recommendation/analysis.api'
import { configurationSchema, getConfigurationDraft, parseTickers, type ConfigurationDraft } from '../../features/recommendation/configuration'
import { ApiError } from '../../shared/api/http'
import '../first-flow/first-flow.css'

type Profile = Awaited<ReturnType<typeof getCurrentProfile>>

export function ConfigureAnalysisPage() {
  const [params] = useSearchParams()
  const ticker = params.get('ticker')?.trim().toUpperCase() ?? ''
  const location = useLocation()
  const restored = getConfigurationDraft(location.state?.analysisDraft)
  const profile = useQuery({ queryKey: ['profile', 'current'], queryFn: ({ signal }) => getCurrentProfile(signal), retry: false })
  const noProfile = profile.error instanceof ApiError && profile.error.status === 404

  return <main className="flow">
    <header className="flow-head"><Link to={ticker ? `/market/${encodeURIComponent(ticker)}` : '/home'} aria-label="Назад"><Icon name="arrow-left" /></Link><strong>Настроить анализ</strong></header>
    {profile.isPending ? <p role="status">Загружаем параметры…</p> : profile.isError ? <section className="flow-card">
      <p role="alert">{noProfile ? 'Для анализа нужны сохранённые параметры.' : 'Не удалось загрузить профиль.'}</p>
      {noProfile ? <Link to={ticker ? `/profile/setup?ticker=${encodeURIComponent(ticker)}` : '/profile/setup'}>Указать параметры</Link> : <button onClick={() => void profile.refetch()}>Повторить</button>}
    </section> : <ConfigurationForm key={`${profile.data.id}:${ticker}`} profile={profile.data} ticker={ticker} restored={restored} />}
  </main>
}

function ConfigurationForm({ profile, ticker, restored }: { profile: Profile; ticker: string; restored?: ConfigurationDraft }) {
  const navigate = useNavigate()
  const client = useQueryClient()
  const lastSubmission = useRef<{ signature: string; key: string } | null>(null)
  const inFlight = useRef(false)
  const { register, watch, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<ConfigurationDraft>({
    resolver: zodResolver(configurationSchema),
    defaultValues: restored ?? {
      amount: String(profile.input.amountKzt - (profile.input.includesReserve ? profile.input.reserveKzt : 0)),
      months: String(profile.input.horizonMonths),
      target: profile.input.annualTargetPercent?.toString() ?? '',
      source: ticker ? 'selected' : 'new',
      portfolioId: '',
      tickers: ticker,
    },
  })
  const draft = watch()
  const source = draft.source
  const portfolios = useQuery({ queryKey: ['portfolios'], queryFn: ({ signal }) => getPortfolios(signal), enabled: source === 'current', retry: false })
  const mutation = useMutation({
    mutationFn: ({ input, key }: { input: Parameters<typeof startConfiguredAnalysis>[0]; key: string }) => startConfiguredAnalysis(input, key),
    onSuccess: run => {
      client.setQueryData(['analysis', run.id], run)
      void client.invalidateQueries({ queryKey: ['home-summary'] })
      void client.invalidateQueries({ queryKey: ['history'] })
    },
  })

  async function submit(values: ConfigurationDraft) {
    if (inFlight.current) return
    if (values.source === 'current' && !portfolios.data?.some(portfolio => portfolio.id === values.portfolioId)) {
      setError('portfolioId', { message: 'Выберите доступный виртуальный портфель.' })
      return
    }
    const input = {
      profileId: profile.id,
      amountKzt: Number(values.amount),
      horizonMonths: Number(values.months),
      maxLossPercent: profile.input.maxLossPercent,
      annualTargetPercent: values.target.trim() === '' ? undefined : Number(values.target),
      source: values.source,
      portfolioId: values.source === 'current' ? values.portfolioId : undefined,
      tickers: values.source === 'selected' ? parseTickers(values.tickers) : undefined,
    }
    const signature = JSON.stringify(input)
    const key = lastSubmission.current?.signature === signature ? lastSubmission.current.key : crypto.randomUUID()
    lastSubmission.current = { signature, key }
    inFlight.current = true
    try {
      await mutation.mutateAsync({ input, key }, { onSuccess: run => void navigate(`/analysis/${encodeURIComponent(run.id)}`) })
    } catch {
      // The mutation state exposes the error while preserving the draft.
    } finally {
      inFlight.current = false
    }
  }

  const isStarting = isSubmitting || mutation.isPending
  return <>
    <p className="flow-muted">Изменения относятся только к этому расчёту; сохранённый профиль и прошлые снимки не меняются.</p>
    <form className="flow-form" noValidate onChange={() => { if (mutation.isError) mutation.reset() }} onSubmit={handleSubmit(submit)}>
      <label>Сумма инвестиций, ₸<input type="number" min="1" step="1" required aria-invalid={!!errors.amount} aria-describedby={errors.amount ? 'analysis-amount-error' : undefined} {...register('amount')} /></label>
      {errors.amount && <p className="flow-error" id="analysis-amount-error" role="alert">{errors.amount.message}</p>}
      <label>Горизонт, месяцев<input type="number" min="1" step="1" required aria-invalid={!!errors.months} aria-describedby={errors.months ? 'analysis-horizon-error' : undefined} {...register('months')} /></label>
      {errors.months && <p className="flow-error" id="analysis-horizon-error" role="alert">{errors.months.message}</p>}
      <section className="flow-card"><span>Ваш лимит потерь</span><strong>{profile.input.maxLossPercent}%</strong><Link to="/profile/setup?edit=1&return=analysis" state={{ analysisDraft: draft }}>Изменить параметры профиля</Link></section>
      <label>Желаемая годовая доходность, % (необязательно)<input type="number" step="any" aria-invalid={!!errors.target} aria-describedby={errors.target ? 'analysis-target-error' : 'analysis-target-note'} {...register('target')} /></label>
      {errors.target && <p className="flow-error" id="analysis-target-error" role="alert">{errors.target.message}</p>}
      <p className="flow-muted" id="analysis-target-note">Это ориентир, а не прогноз или гарантия.</p>
      <fieldset className="optimization-goals"><legend>Источник инструментов</legend>
        <label><input type="radio" value="new" {...register('source')} />Новый портфель</label>
        <label><input type="radio" value="current" {...register('source')} />Текущий виртуальный портфель</label>
        <label><input type="radio" value="selected" {...register('source')} />Выбранные инструменты</label>
      </fieldset>
      {source === 'current' && (portfolios.isPending ? <p role="status">Загрузка портфелей…</p> : portfolios.isError ? <><p role="alert">Не удалось загрузить портфели.</p><button type="button" onClick={() => void portfolios.refetch()}>Повторить</button></> : portfolios.data.length ? <label>Портфель<select aria-invalid={!!errors.portfolioId} aria-describedby={errors.portfolioId ? 'analysis-portfolio-error' : undefined} {...register('portfolioId')}><option value="">Выберите портфель</option>{portfolios.data.map(portfolio => <option key={portfolio.id} value={portfolio.id}>{portfolio.name}</option>)}</select></label> : <p>У вас пока нет виртуальных портфелей. Выберите другой источник.</p>)}
      {source === 'current' && errors.portfolioId && <p className="flow-error" id="analysis-portfolio-error" role="alert">{errors.portfolioId.message}</p>}
      {source === 'selected' && <label>Тикеры через запятую<input placeholder="Например, VOO, BND" aria-invalid={!!errors.tickers} aria-describedby={errors.tickers ? 'analysis-tickers-error' : undefined} {...register('tickers')} /></label>}
      {source === 'selected' && errors.tickers && <p className="flow-error" id="analysis-tickers-error" role="alert">{errors.tickers.message}</p>}
      {mutation.isError && <p role="alert" className="flow-error">Не удалось запустить анализ. {mutation.error instanceof ApiError && <>{mutation.error.message}{mutation.error.requestId && ` Код запроса: ${mutation.error.requestId}.`} </>}Параметры сохранены в форме.</p>}
      <button className="flow-primary" disabled={isStarting || (source === 'current' && !portfolios.data?.length)}>{isStarting ? 'Запускаем…' : 'Запустить анализ'}</button>
    </form>
  </>
}
