import type { ReactNode } from 'react'
import { SelectField } from '../shared/ui/fields'

export function Sample({ title, children }: { title: string; children: ReactNode }) {
  return <section className="showcase-sample"><h3>{title}</h3>{children}</section>
}

export function SampleState<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: ReadonlyArray<readonly [T, string]>; onChange: (value: T) => void
}) {
  return <SelectField label={label} value={value} onChange={event => {
    const option = options.find(([key]) => key === event.currentTarget.value)
    if (option) onChange(option[0])
  }}>{options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</SelectField>
}
