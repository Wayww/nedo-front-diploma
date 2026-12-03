import type { QueryClient } from '@tanstack/react-query'

export function refreshPortfolioViews(client: QueryClient, id?: string) {
  const commonKeys = [['portfolios'], ['home-summary'], ['daily-brief'], ['alerts']]
  const detailKeys = id ? [['portfolio', id], ['portfolio-history', id], ['portfolio-valuations', id], ['portfolio-observation', id]] : []
  void Promise.all([...commonKeys, ...detailKeys].map(queryKey => client.invalidateQueries({ queryKey })))
}
