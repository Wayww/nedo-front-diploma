import { Icon } from '../../shared/ui/Icon'
import { useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Sheet } from '../../shared/ui/Sheet'
import './onboarding.css'

function ScenarioPreview() {
  return <div className="intro-preview" aria-label="Иллюстрация примера инвестиционного сценария">
    <div className="preview-heading"><span>Пример сценария</span><span>Иллюстрация</span></div>
    <div className="preview-values"><div><small>Сумма · 12 мес</small><strong>500 000 ₸</strong></div><div><small>Лимит потерь</small><strong>−10%</strong></div></div>
    <svg className="preview-chart" viewBox="0 0 300 70" fill="none" aria-hidden="true"><path d="M0 54C35 51 48 57 75 47S115 43 145 36 181 40 210 26 257 23 300 11" stroke="currentColor" strokeWidth="2"/><path d="M0 54C35 51 48 57 75 47S115 43 145 36 181 40 210 26 257 23 300 11V70H0Z" fill="currentColor" opacity=".06"/></svg>
    <div className="preview-legend"><span>ETF 45%</span><span>Облигации 35%</span><span>Акции 20%</span></div>
  </div>
}

function FeaturesPreview() {
  return <div className="features-preview">{([
    ['chart-pie-slice', 'Состав', 'Доли акций, ETF и облигаций под ваши лимиты'],
    ['shield-check', 'Риск', 'Оценка просадки и стресс-сценарии на горизонте'],
    ['list-bullets', 'Объяснение', 'Почему выбрана каждая позиция и какие риски есть'],
  ] as const).map(([icon, title, text]) => <div className="feature-row" key={title}><span className="feature-icon" aria-hidden="true"><Icon name={icon} /></span><div><strong>{title}</strong><p>{text}</p></div></div>)}</div>
}

export function OnboardingPage() {
  const [params, setParams] = useSearchParams()
  const step = params.get('step') === '2' ? 1 : 0
  const [direction, setDirection] = useState<'forward' | 'back'>()
  function setStep(next: number) {
    if (step === next) return
    setDirection(next > step ? 'forward' : 'back')
    const nextParams = new URLSearchParams(params)
    if (next === 1) nextParams.set('step', '2')
    else nextParams.delete('step')
    setParams(nextParams, { replace: true, preventScrollReset: true })
  }
  const [limitsOpen, setLimitsOpen] = useState(false)
  const start = useRef<{ x: number; y: number } | null>(null)
  const navigate = useNavigate()
  function finish() {
    try { localStorage.setItem('investment-dss:intro-seen', 'true') } catch { /* Storage can be unavailable. */ }
    void navigate('/auth', { state: { introStep: step + 1 } })
  }
  return <main className="intro" onTouchStart={event => {
    const touch = event.touches[0]
    start.current = !limitsOpen && event.touches.length === 1 && touch ? { x: touch.clientX, y: touch.clientY } : null
  }} onTouchCancel={() => { start.current = null }} onTouchEnd={event => {
    const origin = start.current
    start.current = null
    const touch = event.changedTouches[0]
    if (!origin || !touch) return
    const dx = touch.clientX - origin.x
    const dy = touch.clientY - origin.y
    if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.5) setStep(dx < 0 ? 1 : 0)
  }}>
    <header className="intro-header">
      {step === 1 && <button className="intro-back" aria-label="Назад" onClick={() => setStep(0)}><Icon name="arrow-left" /></button>}
      <div className="intro-progress" aria-label={`Экран ${step + 1} из 2`}><span>{step + 1}/2</span><span className="progress-track"><span style={{ transform: `scaleX(${step === 0 ? .5 : 1})` }} /></span></div>
      {step === 0 && <button className="intro-skip" onClick={finish}>Пропустить</button>}
    </header>
    <section key={step} className="intro-content" aria-labelledby="intro-title" data-direction={direction}>
      {step === 0 ? <ScenarioPreview /> : <FeaturesPreview />}
      <div className="intro-copy"><h1 id="intro-title">{step === 0 ? 'Инвестируйте с пониманием риска' : 'Понимайте состав и основания рекомендаций'}</h1><p>{step === 0 ? 'Оценивайте акции и ETF с учётом вашей суммы, срока и допустимых потерь ещё до принятия решения.' : 'Сервис предоставляет аналитические сценарии. Сделки не исполняются, доходность не гарантируется.'}</p>
      {step === 1 && <button className="limits-link" onClick={() => setLimitsOpen(true)}><Icon name="info" /> Ограничения сервиса</button>}</div>
    </section>
    <footer className="intro-footer"><button className="intro-primary" onClick={() => step === 0 ? setStep(1) : finish()}>{step === 0 ? <>Далее <span aria-hidden="true"><Icon name="arrow-right" /></span></> : 'Начать'}</button></footer>
    {limitsOpen && <Sheet labelId="limits-title" onClose={() => setLimitsOpen(false)}><h2 id="limits-title">Ограничения сервиса</h2><p>Сервис предоставляет исследовательскую аналитику и виртуальные сценарии. Реальные сделки не совершаются, а доходность и сохранность капитала не гарантируются.</p><button className="intro-primary" onClick={() => setLimitsOpen(false)}>Понятно</button></Sheet>}
  </main>
}
