import { useState } from 'react'
import { ActionLink, Button, IconButton, StickyActions, ToggleButton } from '../shared/ui/actions'
import { Badge, Notice, Progress, Skeleton, StatusPanel, Stepper, Toast } from '../shared/ui/feedback'
import type { Tone } from '../shared/ui/feedback'
import { Choice, ChoiceGroup, MoneyField, PercentField, SelectField, Slider, TextArea, TextField } from '../shared/ui/fields'
import { AppBar, BottomNav, DataRow, Disclosure, Overlay, Table, Tabs } from '../shared/ui/structure'
import { Sheet } from '../shared/ui/Sheet'
import { PrimaryNavigation } from '../shared/ui/PrimaryNavigation'
import { CachedDataNotice } from '../shared/ui/CachedDataNotice'
import { Icon } from '../shared/ui/Icon'
import { Sample, SampleState } from './Sample'

const actionNames = {
  primary: 'Основная', secondary: 'Вторичная', tertiary: 'Текстовая',
  ghost: 'Без фона', destructive: 'Опасное действие', accent: 'С акцентом',
} as const

export function ActionSamples() {
  const [size, setSize] = useState<'sm' | 'md' | 'lg'>('md')
  const [state, setState] = useState<'ready' | 'busy' | 'disabled'>('ready')
  const [wide, setWide] = useState(false)
  const [pressed, setPressed] = useState(false)
  const [result, setResult] = useState('')
  const disabled = state === 'disabled'
  const loading = state === 'busy'
  return <>
    <div className="showcase-grid">
      <SampleState label="Размер кнопок" value={size} onChange={setSize} options={[
        ['sm', 'Малый · sm'], ['md', 'Средний · md'], ['lg', 'Большой · lg'],
      ]} />
      <SampleState label="Состояние кнопок" value={state} onChange={setState} options={[
        ['ready', 'Доступна'], ['busy', 'Загрузка'], ['disabled', 'Отключена'],
      ]} />
    </div>
    <Choice label="Во всю ширину" checked={wide} onChange={event => setWide(event.target.checked)} />
    <Sample title="Варианты кнопок">
      <div className="actions">{(Object.keys(actionNames) as Array<keyof typeof actionNames>).map(variant =>
        <Button key={variant} variant={variant} size={size} fullWidth={wide} disabled={disabled}
          loading={loading} loadingLabel="Загрузка" onClick={() => setResult(actionNames[variant])}>{actionNames[variant]}</Button>)}</div>
      <output className="showcase-interaction-result">{result && 'Нажата кнопка «' + result + '»'}</output>
    </Sample>
    <Sample title="Иконка, выбор и ссылка">
      <div className="actions">
        <IconButton label="Показать уведомления" icon={<Icon name="bell" />} disabled={disabled || loading}
          onClick={() => setResult('Показать уведомления')} />
        <ToggleButton pressed={pressed} onPressedChange={setPressed} disabled={disabled} loading={loading}>В избранном</ToggleButton>
        <ActionLink href="?section=fields">Открыть образцы полей</ActionLink>
      </div>
      <StickyActions><Button fullWidth size={size} disabled={disabled} loading={loading}
        leading={<Icon name="shield-check" />} trailing={<Icon name="caret-right" />}
        onClick={() => setResult('Сохранить параметры')}>Сохранить параметры</Button></StickyActions>
    </Sample>
  </>
}

export function FieldSamples() {
  const [state, setState] = useState<'ready' | 'invalid' | 'disabled' | 'readonly'>('ready')
  const [query, setQuery] = useState('')
  const [risk, setRisk] = useState(10)
  const [period, setPeriod] = useState('month')
  const [currency, setCurrency] = useState('KZT')
  const [method, setMethod] = useState('close')
  const [selected, setSelected] = useState([true, false])
  const disabled = state === 'disabled'
  const editable = { readOnly: state === 'readonly', disabled }
  const error = state === 'invalid' ? 'Проверьте значение поля.' : undefined
  const checkedCount = selected.filter(Boolean).length
  return <>
    <SampleState label="Состояние полей" value={state} onChange={setState} options={[
      ['ready', 'Обычное'], ['invalid', 'Ошибка'], ['disabled', 'Отключено'], ['readonly', 'Текст доступен для чтения'],
    ]} />
    <Sample title="Ввод и поиск">
      <div className="showcase-grid">
        <TextField label="Название портфеля" defaultValue="Мой портфель" {...editable} error={error} />
        <TextField type="search" label="Поиск инструмента" placeholder="Название или тикер" value={query}
          {...editable} error={error} onChange={event => setQuery(event.target.value)} />
        <MoneyField label="Капитал" defaultValue={1000000} {...editable} error={error} />
        <PercentField label="Доля резерва, %" defaultValue={15} {...editable} error={error} />
      </div>
      <TextArea label="Комментарий" placeholder="Комментарий к сценарию" hint="Только для этого примера." {...editable} error={error} />
    </Sample>
    <Sample title="Список и переключатели">
      <SelectField label="Валюта" value={currency} disabled={disabled} error={error}
        onChange={event => setCurrency(event.target.value)}>
        <option value="KZT">Тенге (KZT)</option><option value="USD">Доллар США (USD)</option><option value="EUR" disabled>Евро (EUR) · недоступно</option>
      </SelectField>
      <ChoiceGroup label="Режим оценки" name="method" value={method} onChange={setMethod} options={[
        { value: 'close', label: 'На закрытие', disabled }, { value: 'latest', label: 'Последняя цена', disabled },
        { value: 'intraday', label: 'Внутри дня', disabled: true },
      ]} />
      <ChoiceGroup label="Период" name="period" segmented value={period} onChange={setPeriod}
        options={[{ value: 'month', label: 'Месяц', disabled }, { value: 'year', label: 'Год', disabled }]} />
      <fieldset className="ui-choice-group">
        <legend>Разделы отчёта</legend>
        <Choice label="Выбрать всё" disabled={disabled} checked={checkedCount === selected.length}
          ref={element => { if (element) element.indeterminate = checkedCount > 0 && checkedCount < selected.length }}
          onChange={event => setSelected(selected.map(() => event.target.checked))} />
        {['Риск', 'Распределение'].map((label, index) => <Choice key={label} label={label} disabled={disabled}
          checked={selected[index]} onChange={event => setSelected(selected.map((value, i) => i === index ? event.target.checked : value))} />)}
      </fieldset>
      <Choice label="Показывать уведомления" type="switch" defaultChecked disabled={disabled} />
      <Slider label="Допустимая потеря" value={risk} valueText={risk + '%'} disabled={disabled} onValueChange={setRisk} />
    </Sample>
  </>
}

export function NavigationSamples() {
  const [tab, setTab] = useState('allocation')
  return <>
    <Sample title="Верхняя панель и вкладки">
      <AppBar title="Портфель" leading={<Icon name="chart-pie-slice" />} trailing={<Badge>Демо</Badge>} />
      <Tabs label="Данные портфеля" value={tab} onChange={setTab} tabs={[
        { id: 'allocation', label: 'Состав', content: <ul className="ui-data-list"><DataRow label="DEMO" detail="Тестовая позиция" value="100%" /></ul> },
        { id: 'risk', label: 'Риск', content: <p>Лимит потерь в тестовом сценарии — 10%.</p> },
      ]} />
      <Disclosure title="Таблица позиций"><Table caption="Позиции" columns={[{ label: 'Актив' }, { label: 'Доля', numeric: true }]}
        rows={[{ id: 'demo', cells: ['DEMO', '100%'] }]} /></Disclosure>
    </Sample>
    <Sample title="Нижняя навигация">
      <BottomNav label="Переходы между примерами" items={[
        { href: '?section=navigation', label: 'Навигация', current: true, icon: <Icon name="house" /> },
        { href: '?section=finance', label: 'Финансовые данные', icon: <Icon name="chart-line-up" /> },
      ]} />
      <p className="muted">Ниже показана навигация приложения. Ссылки открывают соответствующий раздел.</p>
      <PrimaryNavigation />
    </Sample>
  </>
}

export function LayerSamples() {
  const [layer, setLayer] = useState<'modal' | 'overlay-sheet' | 'sheet' | null>(null)
  return <>
    <Sample title="Открытие и закрытие">
      <div className="actions">
        <Button onClick={() => setLayer('modal')}>Открыть диалог</Button>
        <Button variant="secondary" onClick={() => setLayer('overlay-sheet')}>Открыть нижний диалог</Button>
        <Button variant="secondary" onClick={() => setLayer('sheet')}>Открыть панель фильтров</Button>
      </div>
      <Overlay open={layer === 'modal'} onOpenChange={open => setLayer(open ? 'modal' : null)} title="Сохранить сценарий"
        actions={<Button onClick={() => setLayer(null)}>Сохранить</Button>}>
        <TextField label="Название сценария" defaultValue="Базовый" />
      </Overlay>
      <Overlay sheet open={layer === 'overlay-sheet'} onOpenChange={open => setLayer(open ? 'overlay-sheet' : null)}
        title="Параметры отчёта" actions={<Button onClick={() => setLayer(null)}>Готово</Button>}>
        <Choice label="Включить источники" defaultChecked />
      </Overlay>
      {layer === 'sheet' && <Sheet labelId="sample-filter-title" onClose={() => setLayer(null)}>
        <h2 id="sample-filter-title">Фильтры рынка</h2>
        <SelectField label="Тип инструмента"><option>Все типы</option><option>Акции</option><option>Облигации</option></SelectField>
        <Button onClick={() => setLayer(null)}>Применить</Button>
      </Sheet>}
    </Sample>
    <Sample title="Изменение состояния">
      <Choice type="switch" label="Уведомления о новых расчётах" />
      <Disclosure title="Детали расчёта"><p>Горизонт тестового сценария — 12 месяцев.</p></Disclosure>
    </Sample>
  </>
}

const toneNames: Record<Tone, string> = { neutral: 'Информация', success: 'Сохранено', warning: 'Требуется проверка', danger: 'Ошибка' }
const statusNames = {
  loading: 'Расчёт выполняется', empty: 'История пуста', error: 'Не удалось загрузить результат',
  offline: 'Нет соединения', unavailable: 'Результат недоступен',
} as const

export function FeedbackSamples() {
  const [status, setStatus] = useState<keyof typeof statusNames>('empty')
  const [step, setStep] = useState(1)
  const [failed, setFailed] = useState(false)
  const [unknown, setUnknown] = useState(false)
  const [cached, setCached] = useState(true)
  const [toasts, setToasts] = useState<number[]>([])
  const [sequence, setSequence] = useState(0)
  return <>
    <Sample title="Статусы и уведомления">
      <div className="actions">{(Object.keys(toneNames) as Tone[]).map(tone => <Badge tone={tone} key={tone}>{toneNames[tone]}</Badge>)}</div>
      <div className="showcase-grid">{(Object.keys(toneNames) as Tone[]).map(tone =>
        <Notice key={tone} title={toneNames[tone]} tone={tone}>{{
          neutral: 'Расчёт использует тестовые данные.', success: 'Параметры сценария сохранены.',
          warning: 'Котировка старше выбранного периода.', danger: 'Данные не прошли проверку.',
        }[tone]}</Notice>)}</div>
      <SampleState label="Состояние панели" value={status} onChange={setStatus}
        options={(Object.keys(statusNames) as Array<keyof typeof statusNames>).map(key => [key, statusNames[key]])} />
      <StatusPanel state={status} title={statusNames[status]} actions={status === 'error' || status === 'offline'
        ? <Button variant="secondary" onClick={() => setStatus('loading')}>Повторить</Button> : undefined} />
      {cached ? <CachedDataNotice pending={status === 'loading'} retry={() => setCached(false)} /> :
        <Button variant="tertiary" onClick={() => setCached(true)}>Показать сохранённый срез</Button>}
    </Sample>
    <Sample title="Ход расчёта">
      <Skeleton label="Пример заглушки" rows={2} />
      <Slider label="Этап расчёта" min={0} max={3} value={step} onValueChange={setStep} />
      <div className="actions"><Choice label="Без точного прогресса" checked={unknown} onChange={e => setUnknown(e.target.checked)} />
        <Choice label="Ошибка текущего этапа" checked={failed} disabled={step === 3} onChange={e => setFailed(e.target.checked)} /></div>
      <Progress label="Подготовка портфеля" max={3} value={unknown ? undefined : step} />
      <Stepper label="Этапы подготовки" steps={['Проверка данных', 'Расчёт', 'Сохранение'].map((label, i) => ({
        label, state: i < step ? 'done' : i > step ? 'waiting' : failed ? 'failed' : 'current',
      }))} />
    </Sample>
    <Sample title="Очередь сообщений">
      <Button onClick={() => { setToasts([...toasts, sequence + 1]); setSequence(sequence + 1) }}>Добавить сообщение</Button>
      {toasts.length > 0 && <Toast message={'Сохранено · ' + toasts[0]}
        action={<Button variant="ghost" onClick={() => setToasts(current => current.slice(1))}>Закрыть</Button>} />}
      <p className="muted">Сообщений в очереди: {toasts.length}</p>
    </Sample>
  </>
}
