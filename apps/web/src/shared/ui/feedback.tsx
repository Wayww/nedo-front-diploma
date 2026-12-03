import type { ReactNode } from 'react'
import { Spinner } from './actions'

export type Tone = 'neutral' | 'success' | 'warning' | 'danger'
const toneText: Record<Tone, string> = {
  neutral: 'Информация', success: 'Успешно', warning: 'Внимание', danger: 'Ошибка',
}

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className="ui-badge" data-tone={tone}>{children}</span>
}

export function Notice({ tone = 'neutral', title, children, actions, live }: {
  tone?: Tone; title: string; children?: ReactNode; actions?: ReactNode; live?: 'polite' | 'assertive'
}) {
  return <div className="ui-notice" data-tone={tone}>
    <div aria-live={live}>
      <strong><span className="sr-only">{toneText[tone]}. </span>{title}</strong>
      {children && <div>{children}</div>}
    </div>
    {actions && <div className="actions">{actions}</div>}
  </div>
}

export function StatusPanel({ title, message, state, actions }: {
  title: string; message?: string; state: 'loading' | 'empty' | 'error' | 'offline' | 'unavailable'
  actions?: ReactNode
}) {
  return <div className="ui-status" data-state={state}>
    <div role={state === 'error' ? 'alert' : 'status'}>
      {state === 'loading' && <Spinner />}
      <h2>{title}</h2>
      {message && <p>{message}</p>}
    </div>
    {actions && <div className="actions">{actions}</div>}
  </div>
}

export function Skeleton({ label = 'Загрузка', rows = 3 }: { label?: string; rows?: number }) {
  return <div role="status" aria-label={label} className="ui-skeleton">
    {Array.from({ length: rows }, (_, index) => <span key={index} aria-hidden="true" />)}
  </div>
}

export function Progress({ label, value, max = 100 }: { label: string; value?: number; max?: number }) {
  return <label className="ui-progress">{label}<progress value={value} max={max} /></label>
}

const stageLabel = { done: 'Готово', current: 'В работе', waiting: 'Ожидает', failed: 'Ошибка' } as const
export function Stepper({ label, steps }: {
  label: string; steps: readonly { label: string; state: keyof typeof stageLabel }[]
}) {
  return <ol className="ui-steps" aria-label={label}>
    {steps.map(step => <li key={step.label} aria-current={step.state === 'current' ? 'step' : undefined}>
      <span>{step.label}</span><small>{stageLabel[step.state]}</small>
    </li>)}
  </ol>
}

export function Toast({ message, action }: { message: string; action?: ReactNode }) {
  return <div className="ui-toast"><span role="status">{message}</span>{action}</div>
}
