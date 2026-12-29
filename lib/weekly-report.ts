import { addDays, formatDateMedium, formatWeekRange, monthShort, parseISODate, todayISO } from './dates'
import {
  getDayLog,
  logVolume,
  sortWeights,
  summarizeWeek,
  WEEKDAY_LABELS,
  WEEKDAY_SHORT,
} from './fittrack'
import { formatNumber, kgToUnit, roundTo } from './units'
import type { DayStatus, Profile, Unit } from './types'

export const REPORT_STATUS_LABEL: Record<DayStatus, string> = {
  completed: 'Completed',
  'in-progress': 'In progress',
  pending: 'Upcoming',
  missed: 'Missed',
  rest: 'Rest day',
  unplanned: 'No plan',
}

export interface WeeklyReportDay {
  date: string
  dateLabel: string
  weekday: string
  weekdayLong: string
  plan: string
  status: DayStatus
  statusLabel: string
  exercises: number
  setsCompleted: number
  setsTotal: number
  volume: number
  notes: string
}

export interface WeeklyReportWeight {
  startDate: string
  startValue: number
  endDate: string
  endValue: number
  change: number
}

export interface WeeklyReport {
  profileName: string
  weekStart: string
  weekEnd: string
  weekRange: string
  weekLabel: string
  generatedOn: string
  unit: Unit
  percent: number
  scheduled: number
  completed: number
  pending: number
  setsCompleted: number
  setsTotal: number
  workoutCount: number
  volume: number
  days: WeeklyReportDay[]
  weight: WeeklyReportWeight | null
}

export function formatReportNumber(value: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)
}

export function buildWeeklyReport(
  profile: Profile,
  weekStart: string,
  today: string = todayISO(),
): WeeklyReport {
  const weekEnd = addDays(weekStart, 6)
  const week = summarizeWeek(profile, weekStart, today)
  const unit = profile.unit

  const days: WeeklyReportDay[] = week.stats.map((stat) => {
    const log = getDayLog(profile, stat.date)
    const volumeKg = log ? logVolume(log) : 0
    const parsed = parseISODate(stat.date)
    return {
      date: stat.date,
      dateLabel: `${parsed.getDate()} ${monthShort(parsed.getMonth())}`,
      weekday: WEEKDAY_SHORT[stat.weekday],
      weekdayLong: WEEKDAY_LABELS[stat.weekday],
      plan: stat.name,
      status: stat.status,
      statusLabel: REPORT_STATUS_LABEL[stat.status],
      exercises: stat.exerciseCount,
      setsCompleted: stat.setsCompleted,
      setsTotal: stat.setsTotal,
      volume: roundTo(kgToUnit(volumeKg, unit), 1),
      notes: log?.notes?.trim() ?? '',
    }
  })

  const sortedWeights = sortWeights(profile.weights)
  const latestOnOrBefore = (iso: string) => {
    let found: (typeof sortedWeights)[number] | null = null
    for (const entry of sortedWeights) {
      if (entry.date <= iso) found = entry
    }
    return found
  }
  const startEntry = latestOnOrBefore(weekStart)
  const endEntry = latestOnOrBefore(weekEnd)
  const weight: WeeklyReportWeight | null =
    startEntry && endEntry
      ? {
          startDate: startEntry.date,
          startValue: roundTo(kgToUnit(startEntry.weightKg, unit), 1),
          endDate: endEntry.date,
          endValue: roundTo(kgToUnit(endEntry.weightKg, unit), 1),
          change: roundTo(kgToUnit(endEntry.weightKg - startEntry.weightKg, unit), 1),
        }
      : endEntry
        ? {
            startDate: endEntry.date,
            startValue: roundTo(kgToUnit(endEntry.weightKg, unit), 1),
            endDate: endEntry.date,
            endValue: roundTo(kgToUnit(endEntry.weightKg, unit), 1),
            change: 0,
          }
        : null

  return {
    profileName: profile.name,
    weekStart,
    weekEnd,
    weekRange: formatWeekRange(weekStart),
    weekLabel: `${formatDateMedium(weekStart)} – ${formatDateMedium(weekEnd)}`,
    generatedOn: formatDateMedium(today),
    unit,
    percent: week.percent,
    scheduled: week.scheduled,
    completed: week.completed,
    pending: week.pending,
    setsCompleted: week.setsCompleted,
    setsTotal: week.setsTotal,
    workoutCount: week.workoutCount,
    volume: roundTo(kgToUnit(week.volumeKg, unit), 1),
    days,
    weight,
  }
}

/* ---------- CSV ---------- */

function csvCell(value: string | number): string {
  let text = String(value)
  // Guard against spreadsheet formula injection from user-entered content.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  if (/[",\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`
  return text
}

export function buildWeeklyCsv(report: WeeklyReport): string {
  const rows: (string | number)[][] = [
    ['B1 Fitness weekly progress report'],
    ['Athlete', report.profileName],
    ['Week', report.weekLabel],
    ['Week start', report.weekStart],
    ['Week end', report.weekEnd],
    ['Generated', report.generatedOn],
    ['Unit', report.unit],
    [],
    ['Summary'],
    ['Completion', `${report.percent}%`],
    ['Sessions completed', `${report.completed} of ${report.scheduled}`],
    ['Sessions pending', report.pending],
    ['Sets completed', `${report.setsCompleted} of ${report.setsTotal}`],
    ['Workouts logged', report.workoutCount],
    ['Volume lifted', `${formatNumber(report.volume, 1)} ${report.unit}`],
  ]

  if (report.weight) {
    rows.push([
      'Body weight',
      report.weight.change === 0 && report.weight.startDate === report.weight.endDate
        ? `${formatNumber(report.weight.endValue, 1)} ${report.unit} on ${report.weight.endDate}`
        : `${formatNumber(report.weight.startValue, 1)} ${report.unit} on ${report.weight.startDate} → ${formatNumber(
            report.weight.endValue,
            1,
          )} ${report.unit} on ${report.weight.endDate} (${
            report.weight.change > 0 ? '+' : ''
          }${formatNumber(report.weight.change, 1)} ${report.unit})`,
    ])
  }

  rows.push(
    [],
    [
      'Date',
      'Weekday',
      'Plan',
      `Status`,
      'Exercises',
      'Sets completed',
      'Sets total',
      `Volume (${report.unit})`,
      'Notes',
    ],
  )

  for (const day of report.days) {
    rows.push([
      day.date,
      day.weekdayLong,
      day.plan,
      day.statusLabel,
      day.exercises,
      day.setsCompleted,
      day.setsTotal,
      formatNumber(day.volume, 1),
      day.notes,
    ])
  }

  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
}

/* ---------- downloads ---------- */

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function isTouchDevice(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
}

// Phones handle file downloads inconsistently, so hand the file to the system share sheet
// (Save to Files, Downloads, email, etc.) when the browser can share files at all.
async function saveOnDevice(blob: Blob, filename: string, title: string) {
  if (isTouchDevice() && typeof navigator.canShare === 'function') {
    const file = new File([blob], filename, { type: blob.type })
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        // A share target failed or is unavailable — fall back to a direct download below.
      }
    }
  }
  triggerDownload(blob, filename)
}

export function weeklyReportFilename(report: WeeklyReport, extension: 'csv' | 'pdf'): string {
  return `b1-fitness-weekly-${report.weekStart}.${extension}`
}

export async function downloadWeeklyCsv(report: WeeklyReport) {
  const blob = new Blob([`\uFEFF${buildWeeklyCsv(report)}`], { type: 'text/csv;charset=utf-8;' })
  await saveOnDevice(blob, weeklyReportFilename(report, 'csv'), `B1 Fitness weekly progress ${report.weekLabel}`)
}

/* ---------- PDF ---------- */

type Rgb = [number, number, number]
type PdfDoc = import('jspdf').jsPDF

const INK: Rgb = [11, 11, 13]
const YELLOW: Rgb = [255, 214, 10]
const WHITE: Rgb = [255, 255, 255]
const MUTED: Rgb = [113, 113, 122]
const LINE: Rgb = [228, 228, 231]
const SURFACE: Rgb = [244, 244, 245]
const DANGER: Rgb = [185, 28, 28]
const DANGER_SURFACE: Rgb = [254, 226, 226]
const AMBER: Rgb = [146, 64, 14]
const LIGHT_TEXT: Rgb = [212, 212, 216]

function fitText(doc: PdfDoc, text: string, maxWidth: number): string {
  if (doc.getTextWidth(text) <= maxWidth) return text
  let cut = text
  while (cut.length > 1 && doc.getTextWidth(`${cut}...`) > maxWidth) cut = cut.slice(0, -1)
  return `${cut.trimEnd()}...`
}

// The built-in PDF fonts only cover WinAnsi characters, so keep PDF text ASCII where needed.
function signedValue(value: number): string {
  return `${value > 0 ? '+' : value < 0 ? '-' : ''}${formatNumber(Math.abs(value), 1)}`
}

function statusColors(status: DayStatus): { fill: Rgb | null; text: Rgb; bold: boolean } {
  switch (status) {
    case 'completed':
      return { fill: YELLOW, text: INK, bold: true }
    case 'in-progress':
      return { fill: null, text: AMBER, bold: true }
    case 'missed':
      return { fill: DANGER_SURFACE, text: DANGER, bold: true }
    case 'pending':
      return { fill: null, text: [63, 63, 70], bold: false }
    default:
      return { fill: null, text: MUTED, bold: false }
  }
}

function renderWeeklyPdf(doc: PdfDoc, report: WeeklyReport) {
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 14
  const right = pageWidth - margin
  const contentWidth = right - margin

  // Header band
  doc.setFillColor(...INK)
  doc.rect(0, 0, pageWidth, 38, 'F')
  doc.setFillColor(...YELLOW)
  doc.rect(0, 38, pageWidth, 1.6, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.setTextColor(...YELLOW)
  doc.text('B1 FITNESS', margin, 16)
  doc.setFontSize(9.5)
  doc.setTextColor(...WHITE)
  doc.text('WEEKLY PROGRESS REPORT', margin, 24, { charSpace: 0.8 })

  doc.setFontSize(11)
  doc.text(fitText(doc, report.weekLabel, contentWidth * 0.55), right, 14, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(...LIGHT_TEXT)
  doc.text(fitText(doc, report.profileName, contentWidth * 0.55), right, 20.5, { align: 'right' })
  doc.setFontSize(8)
  doc.setTextColor(...MUTED)
  doc.text(`Generated ${report.generatedOn}`, right, 26.5, { align: 'right' })

  // Summary cards
  const cardY = 50
  const cardHeight = 24
  const gap = 4
  const cardWidth = (contentWidth - gap * 3) / 4
  const cards: { label: string; value: string; hint: string; accent?: boolean }[] = [
    {
      label: 'Completion',
      value: `${report.percent}%`,
      hint: `${report.completed} of ${report.scheduled} sessions`,
      accent: true,
    },
    {
      label: 'Sessions',
      value: `${report.completed}/${report.scheduled}`,
      hint: report.pending > 0 ? `${report.pending} still pending` : 'All caught up',
    },
    {
      label: 'Sets',
      value: `${report.setsCompleted}/${report.setsTotal}`,
      hint:
        report.setsTotal > 0
          ? `${Math.round((report.setsCompleted / report.setsTotal) * 100)}% of planned sets`
          : 'No sets logged',
    },
    {
      label: 'Volume lifted',
      value: formatReportNumber(report.volume),
      hint: report.unit,
    },
  ]

  cards.forEach((card, index) => {
    const x = margin + index * (cardWidth + gap)
    if (card.accent) {
      doc.setFillColor(...YELLOW)
      doc.roundedRect(x, cardY, cardWidth, cardHeight, 2.2, 2.2, 'F')
    } else {
      doc.setFillColor(...SURFACE)
      doc.setDrawColor(...LINE)
      doc.roundedRect(x, cardY, cardWidth, cardHeight, 2.2, 2.2, 'FD')
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(6.8)
    doc.setTextColor(...(card.accent ? INK : MUTED))
    doc.text(fitText(doc, card.label.toUpperCase(), cardWidth - 8), x + 4, cardY + 6.5, { charSpace: 0.4 })
    doc.setFontSize(16)
    doc.setTextColor(...INK)
    doc.text(fitText(doc, card.value, cardWidth - 8), x + 4, cardY + 16)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.8)
    doc.setTextColor(...(card.accent ? INK : MUTED))
    doc.text(fitText(doc, card.hint, cardWidth - 8), x + 4, cardY + 20.8)
  })

  // Daily table
  let y = cardY + cardHeight + 12
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(...INK)
  doc.text('Daily breakdown', margin, y)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...MUTED)
  doc.text('Sets and volume come from the sets you ticked off in each workout.', margin, y + 4.5)

  const tableY = y + 9
  const headerHeight = 7.5
  const rowHeight = 11
  const cols = {
    day: { x: margin, width: 24, align: 'left' as const },
    date: { x: 38, width: 28, align: 'left' as const },
    plan: { x: 66, width: 56, align: 'left' as const },
    status: { x: 122, width: 30, align: 'left' as const },
    sets: { x: 152, width: 18, align: 'right' as const },
    volume: { x: right - 26, width: 26, align: 'right' as const },
  }

  doc.setFillColor(...INK)
  doc.rect(margin, tableY, contentWidth, headerHeight, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(6.8)
  doc.setTextColor(...WHITE)
  const headerY = tableY + 5
  const headerSpacing = 0.4
  doc.text('DAY', cols.day.x + 3, headerY, { charSpace: headerSpacing })
  doc.text('DATE', cols.date.x, headerY, { charSpace: headerSpacing })
  doc.text('PLAN', cols.plan.x, headerY, { charSpace: headerSpacing })
  doc.text('STATUS', cols.status.x, headerY, { charSpace: headerSpacing })
  // Keep right-aligned headers untracked: jsPDF's align: 'right' does not account for charSpace.
  doc.text('SETS', cols.sets.x + cols.sets.width, headerY, { align: 'right' })
  doc.text(`VOLUME (${report.unit.toUpperCase()})`, cols.volume.x + cols.volume.width, headerY, {
    align: 'right',
  })

  report.days.forEach((day, index) => {
    const rowY = tableY + headerHeight + index * rowHeight
    if (index % 2 === 1) {
      doc.setFillColor(250, 250, 251)
      doc.rect(margin, rowY, contentWidth, rowHeight, 'F')
    }

    const textY = rowY + rowHeight / 2 + 1.4

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(...INK)
    doc.text(day.weekday, cols.day.x + 3, textY)

    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...MUTED)
    doc.text(day.dateLabel, cols.date.x, textY)

    doc.setTextColor(...INK)
    doc.text(fitText(doc, day.plan, cols.plan.width - 4), cols.plan.x, textY)

    const status = statusColors(day.status)
    doc.setFont('helvetica', status.bold ? 'bold' : 'normal')
    doc.setFontSize(7.2)
    if (status.fill) {
      const pillWidth = Math.min(
        cols.status.width - 2,
        doc.getTextWidth(day.statusLabel) + 5,
      )
      doc.setFillColor(...status.fill)
      doc.roundedRect(cols.status.x - 1.5, rowY + rowHeight / 2 - 3, pillWidth, 5.4, 1.4, 1.4, 'F')
    }
    doc.setTextColor(...status.text)
    doc.text(fitText(doc, day.statusLabel, cols.status.width - 2), cols.status.x + 1, textY)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(...INK)
    doc.text(
      day.setsTotal > 0 ? `${day.setsCompleted}/${day.setsTotal}` : '—',
      cols.sets.x + cols.sets.width,
      textY,
      { align: 'right' },
    )
    doc.text(
      day.volume > 0 ? formatReportNumber(day.volume) : '—',
      cols.volume.x + cols.volume.width,
      textY,
      { align: 'right' },
    )

    doc.setDrawColor(...LINE)
    doc.setLineWidth(0.2)
    doc.line(margin, rowY + rowHeight, right, rowY + rowHeight)
  })

  // Week box
  y = tableY + headerHeight + report.days.length * rowHeight + 11
  const boxHeight = report.weight ? 40 : 30
  doc.setFillColor(...SURFACE)
  doc.setDrawColor(...LINE)
  doc.setLineWidth(0.3)
  doc.roundedRect(margin, y, contentWidth, boxHeight, 2.2, 2.2, 'FD')

  const items: { label: string; value: string }[] = [
    { label: 'Workouts logged', value: `${report.workoutCount}` },
    { label: 'Sets completed', value: `${report.setsCompleted} of ${report.setsTotal}` },
    { label: 'Volume lifted', value: `${formatReportNumber(report.volume)} ${report.unit}` },
    { label: 'Completion rate', value: `${report.percent}%` },
  ]
  if (report.weight) {
    const w = report.weight
    items.push({
      label: `Body weight (${report.unit})`,
      value:
        w.startDate === w.endDate && w.change === 0
          ? `${formatNumber(w.endValue, 1)} · ${w.endDate}`
          : `${formatNumber(w.startValue, 1)} to ${formatNumber(w.endValue, 1)} (${signedValue(w.change)})`,
    })
  }

  const colWidth = contentWidth / 2
  items.forEach((item, index) => {
    const col = index % 2
    const row = Math.floor(index / 2)
    const x = margin + 5 + col * colWidth
    const itemY = y + 8 + row * 9.5
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(6.6)
    doc.setTextColor(...MUTED)
    doc.text(item.label.toUpperCase(), x, itemY, { charSpace: 0.35 })
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.setTextColor(...INK)
    doc.text(fitText(doc, item.value, colWidth - 10), x, itemY + 4.4)
  })

  const legendY = y + boxHeight - 4.5
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.6)
  doc.setTextColor(...MUTED)
  doc.text(
    'Completed = day ticked off  ·  In progress = sets ticked but session still open  ·  Upcoming  ·  Missed  ·  Rest day  ·  No plan',
    margin + 5,
    legendY,
  )

  // Notes
  const noted = report.days.filter((day) => day.notes.length > 0)
  if (noted.length > 0) {
    let notesY = y + boxHeight + 12
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(...INK)
    doc.text('Workout notes', margin, notesY)
    notesY += 6
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    for (const day of noted) {
      if (notesY > 270) break
      doc.setTextColor(...MUTED)
      doc.text(`${day.weekday} ${day.dateLabel}`, margin, notesY)
      doc.setTextColor(...INK)
      const lines = doc.splitTextToSize(day.notes, contentWidth - 34) as string[]
      lines.slice(0, 3).forEach((line, lineIndex) => {
        doc.text(line, margin + 32, notesY + lineIndex * 4.4)
      })
      notesY += Math.min(lines.length, 3) * 4.4 + 3
    }
  }

  // Footer
  const footerY = doc.internal.pageSize.getHeight() - 12
  doc.setDrawColor(...LINE)
  doc.setLineWidth(0.3)
  doc.line(margin, footerY - 5, right, footerY - 5)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor(...MUTED)
  doc.text(`B1 Fitness · Weekly progress · ${report.weekLabel}`, margin, footerY)
  doc.text('Generated from your B1 Fitness data', right, footerY, { align: 'right' })
}

export async function downloadWeeklyPdf(report: WeeklyReport) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
  renderWeeklyPdf(doc, report)
  await saveOnDevice(doc.output('blob'), weeklyReportFilename(report, 'pdf'), `B1 Fitness weekly progress ${report.weekLabel}`)
}
