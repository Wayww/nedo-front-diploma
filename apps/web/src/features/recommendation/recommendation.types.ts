export type RecommendationRequest = {
  amountKzt: number
  horizonMonths: number
  maxLossPercent: number
}

export type Recommendation =
  | { status: 'READY'; allocation: { asset: string; weightPercent: number }[] }
  | { status: 'INFEASIBLE'; reason: string }
  | { status: 'INSUFFICIENT_DATA'; reason: string }

export type DemoScenario = Recommendation['status'] | 'FAILED'
