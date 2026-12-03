import { DecisionCard, PortfolioAllocation } from '../../shared/finance/portfolio'
import { Section } from '../../shared/ui/structure'
import type { Recommendation } from './recommendation.types'

export function RecommendationResult({ result }: { result: Recommendation }) {
  if (result.status === 'READY') {
    return <DecisionCard outcome="ready" title="Виртуальный портфель" rationale="Пример состава для проверки интерфейса.">
      <Section title="Распределение"><PortfolioAllocation items={result.allocation} /></Section>
    </DecisionCard>
  }
  const noPortfolio = result.status === 'INFEASIBLE'
  return <DecisionCard outcome={noPortfolio ? 'infeasible' : 'insufficient'}
    title={noPortfolio ? 'Нет допустимого портфеля' : 'Недостаточно данных'} rationale={result.reason} />
}
