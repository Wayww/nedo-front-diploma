import { fixtures } from './recommendation.fixtures'
import type { DemoScenario, Recommendation, RecommendationRequest } from './recommendation.types'

type RunAnalysis = (request: RecommendationRequest) => Promise<Recommendation>

export function createDemoAnalysis(scenario: DemoScenario): RunAnalysis {
  return async () => {
    await new Promise<void>((resolve) => setTimeout(resolve, 450))
    if (scenario === 'FAILED') throw new Error('Демонстрационный сбой')
    return fixtures[scenario]
  }
}
