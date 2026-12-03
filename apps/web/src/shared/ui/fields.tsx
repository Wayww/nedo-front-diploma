import { useId } from 'react'
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

type FieldCopy = { label: ReactNode; hint?: string; error?: string }

function Field({ id, label, hint, error, children }: FieldCopy & { id: string; children: ReactNode }) {
  return <div className="ui-field">
    <label htmlFor={id} className="ui-field__label">{label}</label>
    {children}
    {hint && <p id={`${id}-hint`} className="ui-field__hint">{hint}</p>}
    {error && <p id={`${id}-error`} className="ui-field__error" role="alert">{error}</p>}
  </div>
}

function controlAttributes(id: string, hint?: string, error?: string, describedBy?: string) {
  return {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': [describedBy, hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
  }
}

export function TextField({ label, hint, error, id, className = '', ...props }:
  FieldCopy & InputHTMLAttributes<HTMLInputElement>) {
  const generated = useId()
  const fieldId = id ?? generated
  return <Field id={fieldId} label={label} hint={hint} error={error}>
    <input {...props} {...controlAttributes(fieldId, hint, error, props['aria-describedby'])} className={`ui-control ${className}`} />
  </Field>
}

export function MoneyField({ currency = '₸', label, ...props }:
  FieldCopy & InputHTMLAttributes<HTMLInputElement> & { currency?: string }) {
  return <TextField type="number" inputMode="decimal" step="any" {...props} label={<>{label}, {currency}</>} />
}

export function PercentField(props: FieldCopy & InputHTMLAttributes<HTMLInputElement>) {
  return <TextField type="number" inputMode="decimal" min={0} max={100} step="any" {...props} />
}

export function TextArea({ label, hint, error, id, className = '', ...props }:
  FieldCopy & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const generated = useId()
  const fieldId = id ?? generated
  return <Field id={fieldId} label={label} hint={hint} error={error}>
    <textarea rows={3} {...props} {...controlAttributes(fieldId, hint, error, props['aria-describedby'])} className={`ui-control ${className}`} />
  </Field>
}

export function SelectField({ label, hint, error, id, className = '', children, ...props }:
  FieldCopy & SelectHTMLAttributes<HTMLSelectElement>) {
  const generated = useId()
  const fieldId = id ?? generated
  return <Field id={fieldId} label={label} hint={hint} error={error}>
    <select {...props} {...controlAttributes(fieldId, hint, error, props['aria-describedby'])} className={`ui-control ${className}`}>{children}</select>
  </Field>
}

export function Choice({ label, type = 'checkbox', ...props }:
  Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { ref?: import('react').Ref<HTMLInputElement>; label: ReactNode; type?: 'checkbox' | 'radio' | 'switch' }) {
  return <label className={`ui-choice ui-choice--${type}`}>
    <input {...props} type={type === 'radio' ? 'radio' : 'checkbox'} role={type === 'switch' ? 'switch' : undefined} />
    <span>{label}</span>
  </label>
}

type Option = { value: string; label: string; disabled?: boolean }
export function ChoiceGroup({ label, name, options, value, onChange, segmented }: {
  label: string; name: string; options: readonly Option[]; value: string
  onChange: (value: string) => void; segmented?: boolean
}) {
  return <fieldset className={`ui-choice-group ${segmented ? 'ui-segmented' : ''}`}>
    <legend>{label}</legend>
    <div className="ui-choice-group__options">
      {options.map(option => <Choice key={option.value} type="radio" name={name} value={option.value}
        checked={option.value === value} disabled={option.disabled} onChange={() => onChange(option.value)} label={option.label} />)}
    </div>
  </fieldset>
}

export function Slider({ label, value, valueText, onValueChange, min = 0, max = 100, step = 1, disabled }: {
  label: string; value: number; valueText?: string; min?: number; max?: number; step?: number
  onValueChange: (value: number) => void; disabled?: boolean
}) {
  const id = useId()
  return <div className="ui-field">
    <div className="ui-slider-heading"><label htmlFor={id}>{label}</label><output htmlFor={id} aria-hidden="true">{valueText ?? value}</output></div>
    <input id={id} className="ui-slider" type="range" min={min} max={max} step={step} value={value}
      aria-valuetext={valueText} disabled={disabled} onChange={event => onValueChange(event.currentTarget.valueAsNumber)} />
  </div>
}
