import { useState } from 'react'
import { PriceChart, ChartPlaceholder } from '../shared/finance/PriceChart'
import { RiskBudget } from '../shared/finance/RiskBudget'
import { DailyBrief, ModelFactors, OptimizationSummary } from '../shared/finance/analysis'
import { DataAvailability, DecisionCard, ForecastComparison, Holdings, PortfolioAllocation, PortfolioSummary, Provenance, ReportSummary, RiskMetric, StressScenario } from '../shared/finance/portfolio'
import { Sample, SampleState } from './Sample'

export function FinanceSamples({theme}: {theme:'light'|'dark'}) {
  const [risk, setRisk] = useState<number | undefined>(10)
  const states = ['ready','loading','empty','stale','unavailable','private'] as const
  const [state,setState] = useState<typeof states[number]>('ready')
  const date = '2026-12-01'
  const points = [{date:'2026-11-30',label:'30 ноя',value:98},{date,label:'1 дек',value:100}]
  return <>
    <Sample title="Виртуальный портфель">
      <SampleState label="Состояние оценки" value={state} options={states.map(s=>[s,s])} onChange={setState}/>
      <PortfolioSummary currency="KZT" value={500000} state={state} asOf={date} asOfLabel="1 декабря"/>
      <PortfolioAllocation items={[{asset:'ETF',weightPercent:60},{asset:'Облигации',weightPercent:40}]}/>
      <Holdings items={[{id:'1',ticker:'VOO',name:'Пример позиции',currency:'USD',value:300000,weight:60}]}/>
      <Provenance source="Тестовый срез" asOf={date} asOfLabel="1 декабря"/>
    </Sample>
    <Sample title="Котировки и риск">
      {state==='loading' ? <ChartPlaceholder/> : <PriceChart title="Цена инструмента" currency="USD" theme={theme} points={state==='empty'?[]:points}/>}
      <RiskBudget value={risk} onChange={setRisk} capitalKzt={500000}/>
      <RiskMetric metric="CVaR" period="12 мес." value={8} limit={risk}/>
      <StressScenario label="Стресс-сценарий" assumption="Тестовое снижение стоимости" change={-40000} currency="KZT"/>
    </Sample>
    <Sample title="Анализ и отчёт">
      <DecisionCard outcome="ready" title="Пример сценария"/>
      <ForecastComparison predicted={520000} actual={505000} unit="KZT" period="12 мес."/>
      <OptimizationSummary result={{state:'ready',rationale:'Тестовый пересмотр',weights:[{asset:'ETF',before:60,after:50}]}}/>
      <DailyBrief date={date} dateLabel="1 декабря" events={[]}/>
      <ModelFactors factors={[]} unavailableReason="В тестовом срезе нет факторов."/>
      <DataAvailability kind="partial" message="Отсутствует курс за предыдущий день."/>
      <ReportSummary name="Снимок сценария" version="1" dateTime={date} dateLabel="1 декабря" sections={['Состав','Риск']}/>
    </Sample>
  </>
}
