import { useRef, type CSSProperties, type PointerEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Icon } from '../../shared/ui/Icon'
import type { getDailyBrief } from '../../features/home/home.api'

type BriefCards = Awaited<ReturnType<typeof getDailyBrief>>['cards']
type Drag = { pointer: number; x: number; y: number; time: number; horizontal: boolean }

export function BriefDeck({ cards }: { cards: BriefCards }) {
  const [params, setParams] = useSearchParams()
  const requested = Number(params.get('card') ?? 1)
  const index = Number.isInteger(requested) ? Math.max(0, Math.min(cards.length, requested - 1)) : 0
  const total = cards.length + 1
  const drag = useRef<Drag | null>(null)
  const track = useRef<HTMLDivElement>(null)
  const dragged = useRef(false)
  const final = index === cards.length
  const finishTitle = cards.length ? 'Пересмотреть виртуальный портфель?' : 'Существенных изменений нет'

  function move(delta: number) {
    const next = Math.max(0, Math.min(cards.length, index + delta))
    if (next === index) return
    const search = new URLSearchParams(params)
    if (next) search.set('card', String(next + 1))
    else search.delete('card')
    setParams(search, { replace: true, preventScrollReset: true })
  }

  function resetDrag() {
    drag.current = null
    if (!track.current) return
    delete track.current.dataset.dragging
    track.current.style.removeProperty('--drag-x')
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const start = drag.current
    if (!start || event.pointerId !== start.pointer || !track.current) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (!start.horizontal) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return
      if (Math.abs(dx) <= Math.abs(dy) * 1.5) { resetDrag(); return }
      start.horizontal = true
      dragged.current = true
      event.currentTarget.setPointerCapture(event.pointerId)
      track.current.dataset.dragging = 'true'
    }
    const width = event.currentTarget.clientWidth
    const edge = (index === 0 && dx > 0) || (final && dx < 0)
    const offset = edge ? dx * .15 : dx
    track.current.style.setProperty('--drag-x', Math.max(-width, Math.min(width, offset)) + 'px')
  }

  function onPointerUp(event: PointerEvent<HTMLElement>) {
    const start = drag.current
    if (!start || event.pointerId !== start.pointer) return
    const dx = event.clientX - start.x
    const elapsed = Math.max(1, event.timeStamp - start.time)
    const distance = Math.min(70, event.currentTarget.clientWidth * .22)
    if (start.horizontal && (Math.abs(dx) >= distance || (Math.abs(dx) > 24 && Math.abs(dx) / elapsed > .45))) {
      move(dx < 0 ? 1 : -1)
    }
    resetDrag()
  }

  return <>
    <div className="brief-progress" aria-hidden="true">
      <span style={{ transform: `scaleX(${(index + 1) / total})` }} />
    </div>
    <span className="sr-only" aria-live="polite">{index + 1} из {total}. {cards[index]?.title ?? finishTitle}</span>
    <section className="brief-card" aria-label="Карточки сводки" tabIndex={0}
      onKeyDown={event => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault()
          event.currentTarget.focus({ preventScroll: true })
          move(event.key === 'ArrowRight' ? 1 : -1)
        }
      }}
      onPointerDown={event => {
        dragged.current = false
        if (!event.isPrimary || event.button !== 0) { resetDrag(); return }
        drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, horizontal: false }
      }}
      onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={resetDrag}
      onLostPointerCapture={event => { if (event.target === event.currentTarget) resetDrag() }}
      onDragStart={event => event.preventDefault()}
      onClickCapture={event => {
        if (dragged.current && event.detail) { event.preventDefault(); event.stopPropagation() }
      }}>
      <div ref={track} className="brief-track" style={{ '--slide-x': `-${index * 100}%` } as CSSProperties}>
        {cards.map((card, position) => <article className="brief-slide" key={card.id} inert={position !== index}>
          <p className="brief-count">{position + 1} / {cards.length}</p>
          <h1>{card.title}</h1>{card.value && <strong>{card.value}</strong>}<p>{card.text}</p>
          {card.actionLabel && card.actionPath?.startsWith('/') && !card.actionPath.startsWith('//') && !card.actionPath.includes('\\') &&
            <Link to={card.actionPath}>{card.actionLabel} <Icon name="arrow-right" size="sm" /></Link>}
        </article>)}
        <article className="brief-slide" inert={!final}><h1>{finishTitle}</h1><p>Вы можете открыть главную или настроить новый анализ.</p></article>
      </div>
    </section>
    <div className="brief-actions">
      {index > 0 && <button type="button" onClick={event => {
        if (!event.detail && index === 1) track.current?.parentElement?.focus({ preventScroll: true })
        move(-1)
      }}>Назад</button>}
      {final ? <><Link className="flow-primary dashboard-action" to="/analysis/new">Да, пересмотреть</Link><Link to="/home">Нет, открыть главную</Link></>
        : <button className="flow-primary" type="button" onClick={event => {
          if (!event.detail && index === cards.length - 1) track.current?.parentElement?.focus({ preventScroll: true })
          move(1)
        }}>Далее</button>}
    </div>
  </>
}
