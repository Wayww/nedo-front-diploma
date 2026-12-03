export const instruments = [
  { ticker: 'VOO', name: 'Vanguard S&P 500 ETF', kind: 'ETF', sector: 'Широкий рынок', risk: 'Умеренный', price: '540,20 USD', change: '+1,24%' },
  { ticker: 'BND', name: 'Vanguard Total Bond Market ETF', kind: 'Облигационные ETF', sector: 'Облигации', risk: 'Низкий', price: '73,15 USD', change: '−0,18%' },
  { ticker: 'AAPL', name: 'Apple Inc.', kind: 'Акции', sector: 'Технологии', risk: 'Высокий', price: '228,40 USD', change: '+0,85%' },
  { ticker: 'MSFT', name: 'Microsoft Corporation', kind: 'Акции', sector: 'Технологии', risk: 'Высокий', price: '421,90 USD', change: '−0,42%' },
  { ticker: 'QQQ', name: 'Invesco QQQ Trust', kind: 'ETF', sector: 'Технологии', risk: 'Высокий', price: '508,60 USD', change: '+1,56%' },
] as const
export type Instrument = (typeof instruments)[number]

export const emptyFilters = { kind: 'Все', sector: '', risk: '', exchange: '', historyOnly: false }
export type MarketFilters = typeof emptyFilters

export function matchingInstruments(query: string, filters: MarketFilters, sort: boolean, watchlist?: readonly string[]) {
  const search = query.trim().toLocaleLowerCase('ru')
  const result = instruments.filter(instrument => {
    const kindMatch = filters.kind === 'Все' || filters.kind === instrument.kind
      || filters.kind === 'ETF' && instrument.kind === 'Облигационные ETF'
    return kindMatch
      && (!filters.sector || filters.sector === instrument.sector)
      && (!filters.risk || filters.risk === instrument.risk)
      && (!watchlist || watchlist.includes(instrument.ticker))
      && (!search || `${instrument.ticker} ${instrument.name}`.toLocaleLowerCase('ru').includes(search))
  })
  const changeValue = (value: string) => Number.parseFloat(value.replace('−', '-').replace(',', '.'))
  return sort ? result.sort((a, b) => changeValue(b.change) - changeValue(a.change)) : result
}
