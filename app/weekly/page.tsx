'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ChevronLeft, ChevronRight, Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react'
import { useApp } from '@/components/app-store'
import {
  BarChart,
  ProgressRing,
  type BarDatum,
  type BarTone,
} from '@/components/charts'
import {
  Btn,
  btnClass,
  Card,
  CompleteTick,
  PageHeader,
  SectionTitle,
  Stat,
  STATUS_LABEL,
  StatusBadge,
} from '@/components/ui-kit'
import {
  addDays,
  formatDateMedium,
  formatDateShort,
  formatWeekRange,
  isValidISODate,
  parseISODate,
  startOfWeek,
  todayISO,
} from '@/lib/dates'
import { summarizeWeek, WEEKDAY_SHORT } from '@/lib/fittrack'
import { kgToUnit } from '@/lib/units'
import { buildWeeklyReport, downloadWeeklyCsv, downloadWeeklyPdf } from '@/lib/weekly-report'
import type { DayStat } from '@/lib/types'

function dayBar(stat: DayStat): { value: number; tone: BarTone } {
  if (stat.status === 'completed') return { value: 100, tone: 'primary' }
  if (stat.status === 'in-progress') return { value: stat.setsPercent, tone: 'yellow' }
  return { value: 0, tone: 'muted' }
}

function WeeklyView() {
  const searchParams = useSearchParams()
  const queryWeek = searchParams.get('week')
  const today = todayISO()
  const thisWeek = startOfWeek(today)
  const { profile, setDayCompleted } = useApp()
  const [weekStart, setWeekStart] = useState(() =>
    queryWeek && isValidISODate(queryWeek) ? startOfWeek(queryWeek) : thisWeek,
  )
  const [exporting, setExporting] = useState<'csv' | 'pdf' | null>(null)
  const [exportError, setExportError] = useState('')

  useEffect(() => {
    if (queryWeek && isValidISODate(queryWeek)) setWeekStart(startOfWeek(queryWeek))
  }, [queryWeek])

  if (!profile) return null

  const week = summarizeWeek(profile, weekStart, today)
  const report = buildWeeklyReport(profile, weekStart, today)
  const unit = profile.unit
  const weekYear = parseISODate(weekStart).getFullYear()
  const isCurrentWeek = weekStart === thisWeek

  const handleCsv = async () => {
    setExporting('csv')
    try {
      await downloadWeeklyCsv(report)
      setExportError('')
    } catch (error) {
      console.log('[v0] Weekly CSV download failed:', error)
      setExportError('Could not create the CSV file on this device.')
    } finally {
      setExporting(null)
    }
  }

  const handlePdf = async () => {
    setExporting('pdf')
    try {
      await downloadWeeklyPdf(report)
      setExportError('')
    } catch (error) {
      console.log('[v0] Weekly PDF download failed:', error)
      setExportError('Could not create the PDF file on this device.')
    } finally {
      setExporting(null)
    }
  }

  const bars: BarDatum[] = week.stats.map((stat) => {
    const bar = dayBar(stat)
    return {
      label: WEEKDAY_SHORT[stat.weekday],
      value: bar.value,
      tone: bar.tone,
      srLabel: `${WEEKDAY_SHORT[stat.weekday]} ${formatDateShort(stat.date)} — ${STATUS_LABEL[stat.status]}${
        stat.setsTotal > 0 ? `, ${stat.setsCompleted} of ${stat.setsTotal} sets` : ''
      }`,
    }
  })

  const volumeLabel =
    week.volumeKg > 0
      ? `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(kgToUnit(week.volumeKg, unit))} ${unit}`
      : '—'

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Progress"
        title="Weekly progress"
        description="See all seven days at a glance, tick off completed sessions and watch your weekly completion rate build."
      >
        <div className="flex min-w-0 flex-1 items-center gap-1 rounded-xl border border-border bg-card p-1 sm:flex-none">
          <Btn variant="ghost" size="icon" aria-label="Previous week" onClick={() => setWeekStart(addDays(weekStart, -7))}>
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Btn>
          <span className="min-w-0 flex-1 px-1 text-center leading-tight sm:min-w-[9.5rem] sm:flex-none">
            <span className="block truncate font-display text-sm font-bold uppercase tracking-wider text-foreground">
              {formatWeekRange(weekStart)}
            </span>
            <span className="block text-[10px] font-semibold text-muted-foreground">{weekYear}</span>
          </span>
          <Btn
            variant="ghost"
            size="icon"
            aria-label="Next week"
            disabled={weekStart >= thisWeek}
            onClick={() => setWeekStart(addDays(weekStart, 7))}
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Btn>
        </div>
        {!isCurrentWeek ? (
          <Btn variant="outline" className="w-full sm:w-auto" onClick={() => setWeekStart(thisWeek)}>
            This week
          </Btn>
        ) : null}
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <Card className="flex flex-col items-center justify-center gap-4 p-4 sm:p-6">
          <ProgressRing value={week.percent} size={156} stroke={13} label={`Weekly completion ${week.percent}%`}>
            <div className="text-center">
              <span className="block font-display text-4xl font-extrabold leading-none tabular-nums text-foreground">
                {week.percent}%
              </span>
              <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                complete
              </span>
            </div>
          </ProgressRing>
          <div className="text-center">
            {week.scheduled > 0 ? (
              <>
                <p className="text-sm font-semibold text-foreground">
                  {week.completed} of {week.scheduled} sessions completed
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {week.pending > 0
                    ? `${week.pending} ${week.pending === 1 ? 'session' : 'sessions'} still pending`
                    : 'Every session ticked off — strong week.'}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-foreground">Nothing scheduled this week</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Add exercises to your split to start tracking completion.
                </p>
              </>
            )}
          </div>
        </Card>

        <Card className="p-4 sm:p-6">
          <SectionTitle hint="Each bar is that day's progress: a ticked-off day fills to 100%, a workout in progress shows the sets you've finished.">
            Daily completion
          </SectionTitle>
          <div className="mt-5">
            <BarChart data={bars} max={100} title="Daily completion for this week" />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat
          label="Sessions completed"
          value={`${week.completed}/${week.scheduled}`}
          hint={week.scheduled > 0 ? `${week.percent}% of scheduled sessions` : 'No sessions scheduled this week'}
        />
        <Stat
          label="Still pending"
          value={week.pending}
          hint={week.pending > 0 ? 'Tick a day once you have finished it.' : 'Nothing left on the schedule.'}
        />
        <Stat
          label="Sets completed"
          value={`${week.setsCompleted}/${week.setsTotal}`}
          hint={
            week.setsTotal > 0
              ? `${Math.round((week.setsCompleted / week.setsTotal) * 100)}% of all planned sets`
              : 'Start a workout to track individual sets.'
          }
        />
        <Stat label="Volume lifted" value={volumeLabel} hint="Reps × weight across completed sets." />
      </div>

      <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="min-w-0">
          <SectionTitle hint="Open the week in a spreadsheet (CSV) or share a print-ready summary (PDF) — includes completion, sets, volume, weight change and workout notes.">
            Download this week
          </SectionTitle>
          {exportError ? (
            <p role="alert" className="mt-2 text-xs font-semibold text-destructive">
              {exportError}
            </p>
          ) : null}
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex sm:items-center">
          <Btn variant="outline" className="h-11 w-full sm:h-10 sm:w-auto" onClick={handleCsv} disabled={exporting !== null}>
            {exporting === 'csv' ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <FileSpreadsheet className="size-4" aria-hidden="true" />
            )}
            {exporting === 'csv' ? 'Preparing…' : 'Download CSV'}
          </Btn>
          <Btn variant="primary" className="h-11 w-full sm:h-10 sm:w-auto" onClick={handlePdf} disabled={exporting !== null}>
            {exporting === 'pdf' ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <FileText className="size-4" aria-hidden="true" />
            )}
            {exporting === 'pdf' ? 'Preparing…' : 'Download PDF'}
          </Btn>
        </div>
      </Card>

      <Card className="p-4 sm:p-6">
        <SectionTitle hint="Use the tick to mark a day complete or reopen it. Days without a plan or rest days can't be ticked.">
          Days this week
        </SectionTitle>
        <ul className="mt-4 space-y-2">
          {week.stats.map((stat) => {
            const canTick = stat.scheduled || stat.hasLog
            const tickLabel = stat.completed
              ? `Mark ${formatDateShort(stat.date)} as not completed`
              : `Mark ${formatDateShort(stat.date)} as completed`
            return (
              <li
                key={stat.date}
                className="flex items-start gap-3 rounded-xl border border-border p-3"
              >
                <CompleteTick
                  checked={stat.completed}
                  disabled={!canTick}
                  onChange={() => setDayCompleted(stat.date, !stat.completed, stat.weekday)}
                  label={tickLabel}
                  className="mt-0.5 size-10 sm:size-8"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="font-display text-base font-bold uppercase leading-none tracking-wide text-foreground">
                      {WEEKDAY_SHORT[stat.weekday]}{' '}
                      <span className="font-sans text-xs font-medium normal-case tracking-normal text-muted-foreground">
                        {formatDateMedium(stat.date)}
                      </span>
                    </p>
                    <StatusBadge status={stat.status} className="sm:ml-auto" />
                  </div>
                  <p className="mt-1.5 truncate text-sm text-muted-foreground">
                    {stat.name}
                    {stat.setsTotal > 0 ? ` · ${stat.setsCompleted}/${stat.setsTotal} sets` : ''}
                    {!stat.scheduled && !stat.hasLog ? (stat.isRest ? ' · Rest day' : ' · No exercises planned') : ''}
                  </p>
                </div>
                <Link
                  href={`/workout?date=${stat.date}`}
                  aria-label={`Open workout for ${formatDateMedium(stat.date)}`}
                  className={btnClass('outline', 'sm', 'h-10 shrink-0 px-3.5 sm:h-8 sm:px-3')}
                >
                  Open
                </Link>
              </li>
            )
          })}
        </ul>
        {week.workoutCount > 0 ? (
          <p className="mt-4 text-xs text-muted-foreground">
            {week.workoutCount} {week.workoutCount === 1 ? 'workout' : 'workouts'} logged this week
            {week.volumeKg > 0 ? ` · ${volumeLabel} total volume` : ''}.
          </p>
        ) : null}
      </Card>
    </div>
  )
}

export default function WeeklyPage() {
  return (
    <Suspense fallback={<p className="py-10 text-center text-sm text-muted-foreground">Loading weekly progress…</p>}>
      <WeeklyView />
    </Suspense>
  )
}
