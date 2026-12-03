import { Icon } from '../ui/Icon'
import { useEffect, useRef, useState } from 'react'
import { IconButton } from '../ui/actions'
import { Disclosure, Table } from '../ui/structure'
import { Skeleton, StatusPanel } from '../ui/feedback'
import { formatMoney } from './values'
import type { Currency } from './values'

export type ChartPoint = { date: string; label: string; value: number }

export function ChartPlaceholder() {
  return <div className="finance-chart-placeholder">
    <p>Загружаем историю…</p><Skeleton label="Загрузка истории" rows={3} />
  </div>
}

export function PriceChart({ title, currency, points, theme = 'light' }: {
  title: string; currency: Currency; points: readonly ChartPoint[]; theme?: 'light' | 'dark'
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [selection, setSelection] = useState<number | null>(null)
  const hasData = points.length > 0 && points.every(point => Number.isFinite(point.value))
  const activeIndex = Math.min(selection ?? points.length - 1, points.length - 1)
  const active = points[activeIndex]
  const times = points.map(point => Date.parse(point.date))
  const first = times[0]
  const duration = times[times.length - 1] - first
  const useTimeScale = duration > 0 && times.every((time, index) => Number.isFinite(time) && (index === 0 || time >= times[index - 1]))
  const positions = points.map((_, index) => useTimeScale ? (times[index] - first) / duration
    : points.length > 1 ? index / (points.length - 1) : .5)
  const extent = points.reduce(({ min, max }, point) => ({ min: Math.min(min, point.value), max: Math.max(max, point.value) }),
    { min: Number.POSITIVE_INFINITY, max: Number.NEGATIVE_INFINITY })

  useEffect(() => {
    const element = canvas.current
    if (!element || !hasData) return
    const context = element.getContext('2d')
    if (!context) return
    function draw() {
      if (!element || !context) return
      const { width, height } = element.getBoundingClientRect()
      if (!width || !height) return
      const ratio = window.devicePixelRatio || 1
      const deviceWidth = Math.round(width * ratio)
      const deviceHeight = Math.round(height * ratio)
      if (element.width !== deviceWidth) element.width = deviceWidth
      if (element.height !== deviceHeight) element.height = deviceHeight
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      context.clearRect(0, 0, width, height)
      const styles = getComputedStyle(element)
      const green = styles.getPropertyValue('--series-1').trim()
      const line = styles.getPropertyValue('--control-border').trim()
      const pad = 8
      const x = (index: number) => pad + positions[index] * (width - 2 * pad)
      const y = (value: number) => extent.max === extent.min
        ? height / 2
        : height - pad - (value - extent.min) / (extent.max - extent.min) * (height - 2 * pad)

      context.strokeStyle = line
      context.lineWidth = 1
      context.beginPath()
      for (const fraction of [0, .5, 1]) {
        const level = pad + fraction * (height - 2 * pad)
        context.moveTo(pad, level)
        context.lineTo(width - pad, level)
      }
      context.stroke()
      context.setLineDash([3, 4])
      context.beginPath()
      context.moveTo(x(activeIndex), pad)
      context.lineTo(x(activeIndex), height - pad)
      context.stroke()
      context.setLineDash([])
      context.strokeStyle = green
      context.lineWidth = 2
      context.lineJoin = 'round'
      context.beginPath()
      points.forEach((point, index) => {
        if (index === 0) context.moveTo(x(index), y(point.value))
        else context.lineTo(x(index), y(point.value))
      })
      context.stroke()
      context.fillStyle = green
      context.beginPath()
      context.arc(x(activeIndex), y(points[activeIndex].value), 4, 0, Math.PI * 2)
      context.fill()
    }
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(element)
    return () => observer.disconnect()
  }, [points, positions, extent, hasData, activeIndex, theme])

  if (!hasData) return <StatusPanel state="unavailable" title="История недоступна" message="Недостаточно данных для графика." />

  function inspectPoint(clientX: number, element: HTMLCanvasElement) {
    const { left, width } = element.getBoundingClientRect()
    const fraction = Math.max(0, Math.min(1, (clientX - left - 8) / Math.max(1, width - 16)))
    const nearest = positions.reduce((best, position, index) =>
      Math.abs(position - fraction) < Math.abs(positions[best] - fraction) ? index : best, 0)
    setSelection(nearest)
  }

  return <figure className="finance-chart">
    <figcaption><strong>{title}</strong><span>{points[0].label} — {points[points.length - 1].label} · {currency}</span></figcaption>
    <div className="finance-chart__controls">
      <IconButton label="Предыдущая дата" icon={<Icon name="caret-left" />} disabled={activeIndex === 0} onClick={() => setSelection(activeIndex - 1)} />
      <output className="numeric" aria-live="polite">{active.label} · {formatMoney(active.value, currency)}</output>
      <IconButton label="Следующая дата" icon={<Icon name="caret-right" />} disabled={activeIndex === points.length - 1} onClick={() => setSelection(activeIndex + 1)} />
    </div>
    <div className="finance-chart__plot">
      <canvas ref={canvas} aria-hidden="true"
      onPointerDown={event => {
        event.currentTarget.setPointerCapture(event.pointerId)
        inspectPoint(event.clientX, event.currentTarget)
      }}
      onPointerMove={event => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) inspectPoint(event.clientX, event.currentTarget)
      }} />
      <div className="finance-chart__axis numeric" aria-hidden="true">
        <span>{formatMoney(extent.max, currency)}</span>
        {extent.min !== extent.max && <span>{formatMoney(extent.min, currency)}</span>}
      </div>
    </div>
    <Disclosure title="Значения графика">
      <Table caption={title} columns={[{ label: 'Дата' }, { label: 'Значение', numeric: true }]}
        rows={points.map((point, index) => ({ id: `${point.date}-${index}`,
          cells: [<time dateTime={point.date}>{point.label}</time>, formatMoney(point.value, currency)] }))} />
    </Disclosure>
  </figure>
}
