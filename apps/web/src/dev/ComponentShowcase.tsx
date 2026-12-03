import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Choice } from '../shared/ui/fields'
import { ActionSamples, FieldSamples, LayerSamples, NavigationSamples, FeedbackSamples } from './Controls'
import { FinanceSamples } from './Finance'
import { FoundationSamples } from './Foundation'
import './showcase.css'

const panels = [
  { id: 'actions', label: 'Кнопки' }, { id: 'fields', label: 'Поля и выбор' },
  { id: 'navigation', label: 'Навигация' }, { id: 'layers', label: 'Окна и движение' },
  { id: 'feedback', label: 'Обратная связь' }, { id: 'finance', label: 'Финансовые данные' },
  { id: 'foundation', label: 'Токены и иконки' },
]

export default function ComponentShowcase() {
  const [params] = useSearchParams()
  const [dark, setDark] = useState(false)
  const panel = panels.find(item => item.id === params.get('section')) ?? panels[0]
  const theme = dark ? 'dark' : 'light'

  return <main className="showcase" data-theme={theme}>
    <div className="showcase-layout">
      <header className="showcase-heading">
        <div><p>Investment DSS · Тестовые данные</p><h1>Каталог компонентов</h1></div>
        <Choice label="Тёмная тема токенов" type="switch" checked={dark} onChange={event => setDark(event.target.checked)} />
      </header>
      <nav className="showcase-index" aria-label="Разделы каталога">
        {panels.map(item => <Link key={item.id} to={'?section=' + item.id}
          aria-current={item.id === panel.id ? 'page' : undefined}>{item.label}</Link>)}
      </nav>
      <section key={panel.id} className="showcase-panel" aria-labelledby="showcase-panel-title">
        <h2 id="showcase-panel-title">{panel.label}</h2>
        {panel.id === 'actions' && <ActionSamples />}
        {panel.id === 'fields' && <FieldSamples />}
        {panel.id === 'navigation' && <NavigationSamples />}
        {panel.id === 'layers' && <LayerSamples />}
        {panel.id === 'feedback' && <FeedbackSamples />}
        {panel.id === 'finance' && <FinanceSamples theme={theme} />}
        {panel.id === 'foundation' && <FoundationSamples />}
      </section>
    </div>
  </main>
}
