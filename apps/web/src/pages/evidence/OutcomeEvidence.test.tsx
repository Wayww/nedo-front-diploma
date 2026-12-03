import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { OutcomeEvidence } from './OutcomeEvidence'

const comparison = {
  period: '12 мес.', forecast: { lowerPercent: -5, upperPercent: 8 },
  observed: { valuationKzt: 300000, returnPercent: 0, asOf: '2026-12-01' },
}
afterEach(cleanup)

it('оставляет исходный диапазон, пока результат ожидается', () => {
  render(<OutcomeEvidence status="PENDING_OUTCOME" comparison={comparison}/>)
  expect(screen.getByText('Исходный прогнозный диапазон')).toBeTruthy()
  expect(screen.queryByText('Наблюдаемая доходность в ₸')).toBeNull()
})

it('отображает нулевой результат при готовой оценке', () => {
  render(<OutcomeEvidence status="EVALUATED" comparison={comparison}/>)
  expect(screen.getByText('Наблюдаемая доходность в ₸')).toBeTruthy()
  expect(screen.getByText('0%')).toBeTruthy()
})
