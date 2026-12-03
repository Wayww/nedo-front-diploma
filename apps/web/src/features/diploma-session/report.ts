import { reportSections, type ReportSnapshot } from './session'

const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const MARGIN = 48
const SCALE = 2
const encoder = new TextEncoder()
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'KZT', maximumFractionDigits: 0 })
const percent = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })
const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeStyle: 'short' })

export function reportContent(report: ReportSnapshot) {
  const { request } = report
  const blocks = {
    allocation: report.allocation.length
      ? report.allocation.map(({ asset, weightPercent }) => `${asset} — ${percent.format(weightPercent)}%`)
      : ['Распределение отсутствует.'],
    risk: [
      `Заданный лимит потерь — ${percent.format(request.maxLossPercent)}% (${money.format(request.amountKzt * request.maxLossPercent / 100)}).`,
      'Лимит — входной параметр для анализа. Он не гарантирует ограничение фактических потерь.',
    ],
    comparison: ['В сохранённом снимке отсутствуют сопоставимые данные выбранного ориентира.'],
    scenarios: ['Сохранённый снимок не содержит рассчитанных сценариев.'],
    explanation: report.status === 'READY'
      ? ['Состав сформирован из учебных данных и показывает работу виртуального портфеля.']
      : [report.reason ?? 'При этих условиях расчёт не вернул распределение.'],
    sources: ['Учебный набор Investment DSS. Рыночные данные и серверный прогноз в этот файл не включены.'],
  }
  return {
    title: 'Investment DSS',
    subtitle: 'Отчёт о виртуальном сценарии',
    metadata: [
      `Снимок сохранён ${dateFormat.format(new Date(report.snapshotAt))}`,
      `Сумма сценария — ${money.format(request.amountKzt)}`,
      `Горизонт — ${request.horizonMonths} мес.`,
    ],
    sections: report.sections.map((section) => ({ title: reportSections[section], lines: blocks[section] })),
  }
}

export function reportPages(report: ReportSnapshot) {
  const document = reportContent(report)
  const mainSection = (index: number) => report.sections[index] === 'allocation' || report.sections[index] === 'risk'
  const main = document.sections.filter((_, index) => mainSection(index))
  const additional = document.sections.filter((_, index) => !mainSection(index))
  return [
    { ...document, sections: main },
    { ...document, subtitle: 'Допущения и источники', sections: [
      { title: 'Параметры снимка', lines: [
        `Наблюдение: ${dateFormat.format(new Date(report.snapshotAt))}.`,
        'Учебный режим. Рыночные данные и прогноз действующей модели в этот снимок не входят.',
      ] },
      ...additional,
    ] },
  ]
}

function wrap(context: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word
    if (line && context.measureText(candidate).width > width) {
      lines.push(line)
      line = word
    } else {
      line = candidate
    }
  }
  if (line) lines.push(line)
  return lines
}

function pageArtwork(content: ReturnType<typeof reportPages>[number], pageNumber: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(PAGE_WIDTH * SCALE)
  canvas.height = Math.round(PAGE_HEIGHT * SCALE)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Не удалось подготовить страницу PDF.')
  context.scale(SCALE, SCALE)
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT)
  context.fillStyle = '#101410'
  let y = 73
  function draw(text: string, size: number, weight = 400) {
    context!.font = `${weight} ${size}px Arial, sans-serif`
    for (const line of wrap(context!, text, PAGE_WIDTH - MARGIN * 2)) {
      context!.fillText(line, MARGIN, y)
      y += size * 1.4
    }
  }
  draw(content.title, 30, 700)
  draw(content.subtitle, 19, 600)
  y += 13
  content.metadata.forEach((value) => draw(value, 12))
  for (const section of content.sections) {
    y += 22
    draw(section.title, 16, 700)
    y += 4
    section.lines.forEach((line) => draw(line, 12))
  }
  context.fillStyle = '#505a50'
  y = PAGE_HEIGHT - 42
  draw(`Учебный режим Investment DSS · Страница ${pageNumber} из 2`, 10)
  return canvas
}

export async function createReportPdf(report: ReportSnapshot) {
  const images = await Promise.all(reportPages(report).map(async (content, index) => {
    const canvas = pageArtwork(content, index + 1)
    const raster = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Не удалось сформировать PDF.')), 'image/jpeg', 0.94)
    })
    return { canvas, raster }
  }))
  const chunks: BlobPart[] = []
  const offsets: number[] = [0]
  let length = 0
  function append(text: string) {
    const bytes = encoder.encode(text)
    chunks.push(bytes)
    length += bytes.length
  }
  function object(text: string) {
    offsets.push(length)
    append(`${offsets.length - 1} 0 obj\n${text}\nendobj\n`)
  }

  append('%PDF-1.4\n')
  object('<< /Type /Catalog /Pages 2 0 R >>')
  const pages = images.map((_, index) => 3 + index * 3)
  object(`<< /Type /Pages /Kids [${pages.map(id => id + ' 0 R').join(' ')}] /Count ${pages.length} >>`)
  for (const [index, { canvas, raster }] of images.entries()) {
    const id = pages[index]
    object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /XObject << /PageImage ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R >>`)
    offsets.push(length)
    append(`${id + 1} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${raster.size} >>\nstream\n`)
    chunks.push(raster)
    length += raster.size
    append('\nendstream\nendobj\n')
    const stream = `q\n${PAGE_WIDTH} 0 0 ${PAGE_HEIGHT} 0 0 cm\n/PageImage Do\nQ\n`
    object(`<< /Length ${encoder.encode(stream).length} >>\nstream\n${stream}endstream`)
  }
  const table = length
  append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`)
  offsets.slice(1).forEach((offset) => append(`${String(offset).padStart(10, '0')} 00000 n \n`))
  append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`)
  return new Blob(chunks, { type: 'application/pdf' })
}

export async function downloadReport(report: ReportSnapshot) {
  const file = await createReportPdf(report)
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = `investment-dss-${report.snapshotAt.slice(0, 10)}.pdf`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
