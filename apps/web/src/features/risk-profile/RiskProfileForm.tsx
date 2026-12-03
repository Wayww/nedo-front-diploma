import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../shared/ui/actions'
import { MoneyField, TextField } from '../../shared/ui/fields'
import { RiskBudget } from '../../shared/finance/RiskBudget'
import { capitalSchema, riskSchema } from './profile'
import type { CapitalInput, RiskInput } from './profile'

type Props = {
  step: 1 | 2
  capital: CapitalInput | null
  risk: RiskInput | null
  onContinue: (capital: CapitalInput) => void
  onSubmit: (risk: RiskInput) => void
  onBack: () => void
}

export function RiskProfileForm({ step, capital, risk, onContinue, onSubmit, onBack }: Props) {
  const [error, setError] = useState('')
  const [loss, setLoss] = useState(risk?.maxLossPercent)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    if (step === 2) {
      const entered = fields.get('maxLossPercent')
      const result = riskSchema.safeParse({ maxLossPercent: entered ? Number(entered) : undefined })
      if (!result.success) {
        setError(result.error.issues[0].message)
        return
      }
      setError('')
      onSubmit(result.data)
      return
    }

    const result = capitalSchema.safeParse({
      amountKzt: Number(fields.get('amountKzt')),
      horizonMonths: Number(fields.get('horizonMonths')),
    })
    if (!result.success) {
      setError(result.error.issues[0].message)
      return
    }
    setError('')
    onContinue(result.data)
  }

  return (
    <section className="panel" aria-labelledby="form-title">
      <p className="step">Шаг {step} из 2</p>
      <h1 id="form-title">{step === 2 ? 'Допустимый риск' : 'Сумма и срок'}</h1>
      <form key={step} onSubmit={submit}>
        {step === 2 ? (
          <RiskBudget name="maxLossPercent" value={loss} onChange={setLoss}
            capitalKzt={capital?.amountKzt} required />
        ) : (
          <>
            <MoneyField label="Сумма" name="amountKzt" inputMode="numeric" step="1"
              defaultValue={capital?.amountKzt} required />
            <TextField label="Срок, месяцев" name="horizonMonths" type="number" inputMode="numeric" step="1"
              defaultValue={capital?.horizonMonths} required />
          </>
        )}
        {error && <p className="ui-field__error" role="alert">{error}</p>}
        <div className="actions">
          {step === 2 && (
            <Button variant="secondary" onClick={() => {
              setError('')
              onBack()
            }}>Назад</Button>
          )}
          <Button type="submit">{step === 2 ? 'Сформировать портфель' : 'Продолжить'}</Button>
        </div>
      </form>
    </section>
  )
}
