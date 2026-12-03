import { describe, expect, it } from 'vitest'
import { configurationSchema, parseTickers, type ConfigurationDraft } from './configuration'

const draft: ConfigurationDraft = { amount: '300000', months: '12', target: '', source: 'new', portfolioId: '', tickers: '' }

describe('анализ с изменёнными параметрами', () => {
  it('принимает расчёт без целевой доходности и не учитывает поля другого источника', () => {
    expect(configurationSchema.safeParse({ ...draft, tickers: ', ; ' }).success).toBe(true)
  })

  it('отличает пустой список инструментов от списка с повторяющимися тикерами', () => {
    const result = configurationSchema.safeParse({ ...draft, source: 'selected', tickers: ', ; ' })
    expect(result.error?.issues[0]?.path).toEqual(['tickers'])
    expect(parseTickers(' voo, BND; VOO ')).toEqual(['VOO', 'BND'])
  })

  it('привязывает ошибки к сумме, горизонту и портфелю', () => {
    const result = configurationSchema.safeParse({ ...draft, amount: '9007199254740992', months: '1.5', source: 'current' })
    expect(result.error?.issues.map(issue => issue.path[0])).toEqual(['amount', 'months', 'portfolioId'])
  })
})
