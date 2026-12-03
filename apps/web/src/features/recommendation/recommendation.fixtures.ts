import type { Recommendation } from './recommendation.types'

export const fixtures: Record<Recommendation['status'], Recommendation> = {
  READY: {
    status: 'READY',
    allocation: [
      { asset: 'Условный ETF A', weightPercent: 60 },
      { asset: 'Условный ETF B', weightPercent: 40 },
    ],
  },
  INFEASIBLE: {
    status: 'INFEASIBLE',
    reason: 'Для этого сценария нет портфеля, который укладывается в заданные ограничения.',
  },
  INSUFFICIENT_DATA: {
    status: 'INSUFFICIENT_DATA',
    reason: 'Для этого сценария недостаточно исторических данных.',
  },
}
