import { Icon } from '../../shared/ui/Icon'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { getNotificationSettings, updateNotificationSettings } from '../../features/preferences/preferences.api'
import '../first-flow/first-flow.css'
import './preferences.css'

function Header({ title }: { title: string }) {
  return <header className="flow-head"><Link to="/profile" aria-label="Назад в профиль"><Icon name="arrow-left" /></Link><strong>{title}</strong></header>
}

export function NotificationSettingsPage() {
  const client = useQueryClient()
  const query = useQuery({ queryKey: ['notification-settings'], queryFn: ({ signal }) => getNotificationSettings(signal), retry: false })
  const [draft, setDraft] = useState(() => new Map<string, boolean>())
  const [saved, setSaved] = useState(false)
  const mutation = useMutation({
    mutationFn: updateNotificationSettings,
    onSuccess: async data => {
      await client.cancelQueries({ queryKey: ['notification-settings'] })
      client.setQueryData(['notification-settings'], data)
      setDraft(new Map())
      setSaved(true)
    },
  })
  const changes = (query.data?.categories ?? []).flatMap(item => {
    const enabled = draft.get(item.id)
    return item.available && enabled !== undefined && enabled !== item.enabled ? [{ id: item.id, enabled }] : []
  })
  const dirty = changes.length > 0
  function save() {
    if (!dirty) return
    setSaved(false)
    mutation.mutate(changes)
  }
  return <main className="flow preferences"><Header title="Уведомления"/><h1>Уведомления</h1><p className="flow-muted">Выберите, о каких изменениях сообщать. Доступные категории определяет сервис.</p>
    {query.isPending ? <p role="status">Загружаем настройки…</p> : query.isError ? <section className="flow-card" role="alert"><p>Не удалось загрузить настройки уведомлений.</p><button type="button" onClick={() => void query.refetch()}>Повторить</button></section> : <>
      {query.data.notice && <p className="flow-card">{query.data.notice}</p>}
      {query.data.categories.length ? <fieldset className="preference-list"><legend>Категории уведомлений</legend>{query.data.categories.map(item => <label className="preference-row" key={item.id}><span><strong>{item.title}</strong><small>{item.description}</small>{!item.available && <small>Пока недоступно</small>}</span><input type="checkbox" checked={(item.available ? draft.get(item.id) : undefined) ?? item.enabled} disabled={!item.available || mutation.isPending} onChange={event => { const enabled = event.target.checked; setDraft(current => new Map(current).set(item.id, enabled)); setSaved(false); mutation.reset() }}/></label>)}</fieldset> : <section className="flow-card"><p>Сервис пока не предоставил доступные категории уведомлений.</p></section>}
      {mutation.isError && <p className="flow-error" role="alert">Не удалось сохранить настройки. Изменения остались на экране — попробуйте ещё раз.</p>}
      {saved && !dirty && <p role="status">Настройки сохранены.</p>}
      <button type="button" className="flow-primary analysis-save" disabled={!dirty || mutation.isPending} onClick={save}>{mutation.isPending ? 'Сохраняем…' : 'Сохранить изменения'}</button>
      <Link className="analysis-edit" to="/events">Посмотреть события</Link>
    </>}
  </main>
}

export function LanguageSettingsPage() {
  return <main className="flow preferences"><Header title="Язык"/><h1>Язык приложения</h1><p className="flow-muted">Сейчас интерфейс доступен на русском языке.</p><fieldset className="preference-list"><legend>Язык интерфейса</legend>
    <label className="preference-row"><span><strong>Русский</strong><small>Текущий язык</small></span><input type="radio" name="language" checked readOnly /></label>
    <label className="preference-row"><span><strong>Қазақша</strong><small>Перевод пока недоступен</small></span><input type="radio" name="language" disabled /></label>
    <label className="preference-row"><span><strong>English</strong><small>Перевод пока недоступен</small></span><input type="radio" name="language" disabled /></label>
  </fieldset><p className="flow-muted">Другие языки появятся после подготовки перевода всего интерфейса.</p></main>
}
