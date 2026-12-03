import { Icon } from './Icon'
import { useEffect, useId, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { IconButton } from './actions'

export function AppBar({ title, leading, trailing }: { title: ReactNode; leading?: ReactNode; trailing?: ReactNode }) {
  return <header className="ui-app-bar">{leading}<strong>{title}</strong>{trailing}</header>
}

export function BottomNav({ label = 'Разделы приложения', items }: {
  label?: string; items: readonly { href: string; label: string; icon?: ReactNode; current?: boolean }[]
}) {
  return <nav aria-label={label} className="ui-bottom-nav">
    {items.map(item => <a key={item.href} href={item.href} aria-current={item.current ? 'page' : undefined}>
      {item.icon && <span aria-hidden="true">{item.icon}</span>}{item.label}
    </a>)}
  </nav>
}

export function Tabs({ label, tabs, value, onChange }: {
  label: string; tabs: readonly { id: string; label: string; content: ReactNode }[]
  value: string; onChange: (id: string) => void
}) {
  const id = useId()
  const controls = useRef<(HTMLButtonElement | null)[]>([])
  function handleKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = tabs.length
    const target = {
      ArrowRight: (index + 1) % count,
      ArrowLeft: (index + count - 1) % count,
      Home: 0,
      End: count - 1,
    }[event.key]
    if (target === undefined) return
    event.preventDefault()
    onChange(tabs[target].id)
    controls.current[target]?.focus()
  }

  return <div className="ui-tabs">
    <div role="tablist" aria-label={label} className="ui-tablist">
      {tabs.map((tab, index) => <button key={tab.id} id={`${id}-tab-${index}`}
        ref={element => { controls.current[index] = element }} type="button" role="tab"
        aria-selected={value === tab.id} aria-controls={`${id}-panel-${index}`}
        tabIndex={value === tab.id ? 0 : -1} onClick={() => onChange(tab.id)} onKeyDown={event => handleKey(event, index)}>
        {tab.label}
      </button>)}
    </div>
    {tabs.map((tab, index) => <div key={tab.id} role="tabpanel" id={`${id}-panel-${index}`}
      aria-labelledby={`${id}-tab-${index}`} hidden={value !== tab.id} tabIndex={0}>{tab.content}</div>)}
  </div>
}

export function Overlay({ open, onOpenChange, title, children, actions, sheet }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; children: ReactNode
  actions?: ReactNode; sheet?: boolean
}) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, [open])

  return <dialog ref={dialog} aria-labelledby={id} className={`ui-overlay ${sheet ? 'ui-overlay--sheet' : ''}`}
    onCancel={event => { event.preventDefault(); onOpenChange(false) }}
    onClick={event => { if (event.currentTarget === event.target) onOpenChange(false) }}>
    <div className="ui-overlay__inside">
      <header className="ui-overlay__head">
        <h2 id={id}>{title}</h2>
        <IconButton label="Закрыть" icon={<Icon name="x" />} onClick={() => onOpenChange(false)} />
      </header>
      <div className="ui-overlay__body">{children}</div>
      {actions && <footer className="actions">{actions}</footer>}
    </div>
  </dialog>
}

export function Disclosure({ title, children, defaultOpen }: {
  title: ReactNode; children: ReactNode; defaultOpen?: boolean
}) {
  return <details className="ui-disclosure" open={defaultOpen}>
    <summary>{title}</summary>
    <div className="ui-disclosure__body">{children}</div>
  </details>
}

export function Section({ title, aside, children }: { title: ReactNode; aside?: ReactNode; children: ReactNode }) {
  const id = useId()
  return <section aria-labelledby={id} className="ui-section">
    <header><h2 id={id}>{title}</h2>{aside}</header>
    {children}
  </section>
}

export function DataRow({ label, detail, value, meta }: {
  label: ReactNode; detail?: ReactNode; value?: ReactNode; meta?: ReactNode
}) {
  return <li className="ui-data-row">
    <span><strong>{label}</strong>{detail && <small>{detail}</small>}</span>
    {(value != null || meta != null) && <span className="ui-data-row__value">
      {value != null && <strong>{value}</strong>}{meta != null && <small>{meta}</small>}
    </span>}
  </li>
}

export function Table({ caption, columns, rows }: {
  caption: string; columns: readonly { label: string; numeric?: boolean }[]
  rows: readonly { id: string; cells: readonly ReactNode[] }[]
}) {
  return <div className="ui-table-wrap" role="region" aria-label={caption} tabIndex={0}>
    <table className="ui-table">
      <caption>{caption}</caption>
      <thead><tr>{columns.map(column => <th key={column.label} scope="col" className={column.numeric ? 'numeric' : undefined}>{column.label}</th>)}</tr></thead>
      <tbody>{rows.map(row => <tr key={row.id}>{row.cells.map((cell, index) =>
        <td key={columns[index].label} className={columns[index].numeric ? 'numeric' : undefined}>{cell}</td>)}</tr>)}</tbody>
    </table>
  </div>
}
