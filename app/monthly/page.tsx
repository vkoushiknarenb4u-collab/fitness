'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Dumbbell, Scale, TrendingUp } from 'lucide-react'
import { useApp } from '@/components/app-store'
import { BarChart, WeightChart, type BarDatum, type BarTone } from '@/components/charts'
import { Btn, btnClass, Card, EmptyState, PageHeader, SectionTitle, Stat } from '@/components/ui-kit'
import { formatDateShort, formatMonthLabel, monthShort, parseISODate, todayISO } from '@/lib/dates'
import { muscleGroupLoad, summarizeMonth, weightSummary } from '@/lib/fittrack'
import { formatNumber, formatSignedWeight, formatVolume, formatWeight, kgToUnit, roundTo } from '@/lib/units'
import type { StrengthChange, Unit } from '@/lib/types'

function StrengthRow({ change, unit }: { change: StrengthChange; unit: Unit }) {
  const hasWeight = change.firstWeight > 0 || change.lastWeight > 0
  const weightChanged = hasWeight && change.weightDelta !== 0
  const compareWeight = weightChanged
  const deltaValue = compareWeight ? change.weightDelta : change.repsDelta
  const deltaText = compareWeight
    ? formatSignedWeight(change.weightDelta, unit)
    : deltaValue === 0
      ? 'No change'
      : `${deltaValue > 0 ? '+' : '−'}${Math.abs(deltaValue)} reps`
  const deltaTone =
    deltaValue > 0
      ? 'bg-primary/10 text-primary'
      : deltaValue < 0
        ? 'bg-destructive/10 text-destructive'
        : 'bg-muted text-muted-foreground'

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="min-w-0">
          <p className="truncate font-semibold text-foreground">{change.name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {change.groupName ? `${change.groupName} · ` : ''}
            {change.sessions} sessions · {formatDateShort(change.firstDate)} → {formatDateShort(change.lastDate)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <p className="font-display text-base font-bold tabular-nums text-foreground">
            {compareWeight ? (
              <>
                {formatNumber(kgToUnit(change.firstWeight, unit), 1)} → {formatWeight(change.lastWeight, unit)}
              </>
            ) : (
              <>
                {change.firstReps} → {change.lastReps} reps
              </>
            )}
          </p>
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 font-display text-xs font-bold tracking-wide tabular-nums ${deltaTone}`}
          >
            {deltaText}
          </span>
        </div>
      </div>
      {change.firstOneRm > 0 || change.lastOneRm > 0 ? (
        <p className="mt-1 text-[11px] text-muted-foreground">
          Est. 1RM: {change.firstOneRm > 0 ? formatWeight(change.firstOneRm, unit) : '—'} →{' '}
          {change.lastOneRm > 0 ? formatWeight(change.lastOneRm, unit) : '—'}
          {compareWeight && change.repsDelta !== 0
            ? ` · top-set reps ${change.firstReps} → ${change.lastReps}`
            : ''}
        </p>
      ) : null}
    </li>
  )
}

export default function MonthlyPage() {
  const { profile } = useApp()
  const now = new Date()
  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() })

  if (!profile) return null

  const unit = profile.unit
  const month = summarizeMonth(profile, cursor.year, cursor.month, todayISO())
  const label = formatMonthLabel(cursor.year, cursor.month)
  const atCurrentMonth = cursor.year === now.getFullYear() && cursor.month === now.getMonth()
  const wSummary = weightSummary(month.weights)

  const goPrev = () =>
    setCursor((c) => (c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 }))
  const goNext = () =>
    setCursor((c) => (c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 }))

  const bars: BarDatum[] = month.weeks.map((w, index) => {
    const fromDate = parseISODate(w.from).getDate()
    const toDate = parseISODate(w.to).getDate()
    const tone: BarTone = w.summary.scheduled > 0 ? 'primary' : 'muted'
    return {
      label: `${fromDate}–${toDate}`,
      value: w.summary.percent,
      tone,
      srLabel: `Week ${index + 1}, ${formatDateShort(w.from)} to ${formatDateShort(w.to)}: ${w.summary.percent}% complete, ${w.summary.completed} of ${w.summary.scheduled} sessions`,
    }
  })

  const volumeLabel =
    month.totals.volumeKg > 0
      ? `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(kgToUnit(month.totals.volumeKg, unit))} ${unit}`
      : '—'

  const hasMonthActivity = month.totals.scheduled > 0 || month.totals.workoutCount > 0
  const load = muscleGroupLoad(profile, month.from, month.to)
  const maxGroupSets = Math.max(1, ...load.map((row) => row.sets))
  const totalLoadedSets = load.reduce((acc, row) => acc + row.sets, 0)

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Progress"
        title="Monthly progress"
        description="Compare week by week, check your consistency, see which lifts are getting stronger and follow your weight across the month."
      >
        <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1">
          <Btn variant="ghost" size="iconSm" aria-label="Previous month" onClick={goPrev}>
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Btn>
          <span className="min-w-[9rem] px-1 text-center font-display text-sm font-bold uppercase tracking-wider text-foreground">
            {label}
          </span>
          <Btn variant="ghost" size="iconSm" aria-label="Next month" disabled={atCurrentMonth} onClick={goNext}>
            <ChevronRight className="size-4" aria-hidden="true" />
          </Btn>
        </div>
        {!atCurrentMonth ? (
          <Btn variant="outline" onClick={() => setCursor({ year: now.getFullYear(), month: now.getMonth() })}>
            This month
          </Btn>
        ) : null}
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat
          label="Monthly completion"
          value={`${month.totals.percent}%`}
          hint={
            month.totals.scheduled > 0
              ? `${month.totals.completed} of ${month.totals.scheduled} sessions completed`
              : 'No sessions scheduled this month'
          }
        />
        <Stat
          label="Consistency"
          value={`${month.consistency}%`}
          hint="Average completion across the weeks in this month."
        />
        <Stat
          label="Workouts logged"
          value={month.totals.workoutCount}
          hint={
            month.totals.workoutCount > 0
              ? `${month.totals.setsCompleted} of ${month.totals.setsTotal} sets ticked off`
              : 'Start a workout to log your first session.'
          }
        />
        <Stat label="Volume lifted" value={volumeLabel} hint="Reps × weight across completed sets." />
      </div>

      <Card className="p-5 sm:p-6">
        <SectionTitle hint={`Weekly completion percentages inside ${label}. Each bar is one Monday-to-Sunday week, clipped to the month.`}>
          Week by week
        </SectionTitle>
        {hasMonthActivity ? (
          <div className="mt-5">
            <BarChart data={bars} max={100} title={`Weekly completion for ${label}`} />
          </div>
        ) : (
          <EmptyState
            className="mt-5"
            icon={<TrendingUp aria-hidden="true" />}
            title="Nothing logged this month"
            description="Once you plan sessions and tick off workouts, your weekly comparison appears here automatically."
          >
            <Link href="/planner" className={btnClass('primary', 'md')}>
              Open planner
            </Link>
          </EmptyState>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <SectionTitle hint="Top-set change between your first and latest session of each exercise this month.">
            Strength improvements
          </SectionTitle>
          {month.strength.length > 0 ? (
            <ul className="mt-3 divide-y divide-border">
              {month.strength.map((change) => (
                <StrengthRow key={change.name} change={change} unit={unit} />
              ))}
            </ul>
          ) : (
            <EmptyState
              className="mt-4"
              icon={<TrendingUp aria-hidden="true" />}
              title="No comparisons yet"
              description="Log the same exercise at least twice in a month and the strength trend will show up here."
            >
              <Link href="/workout" className={btnClass('outline', 'md')}>
                Start a workout
              </Link>
            </EmptyState>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle
            hint="Weigh-ins recorded during this month, plotted against your target."
            action={
              <Link href="/weight" className="text-xs font-semibold text-primary hover:underline">
                Log weight
              </Link>
            }
          >
            Weight progression
          </SectionTitle>
          {wSummary ? (
            <>
              <WeightChart entries={month.weights} targetKg={profile.targetWeightKg} unit={unit} className="mt-5" />
              <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-muted/50 p-3">
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">First</dt>
                  <dd className="mt-1 font-display text-lg font-bold tabular-nums text-foreground">
                    {formatWeight(wSummary.first.weightKg, unit)}
                  </dd>
                  <dd className="text-[11px] text-muted-foreground">{formatDateShort(wSummary.first.date)}</dd>
                </div>
                <div className="rounded-xl bg-muted/50 p-3">
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Latest</dt>
                  <dd className="mt-1 font-display text-lg font-bold tabular-nums text-foreground">
                    {formatWeight(wSummary.last.weightKg, unit)}
                  </dd>
                  <dd className="text-[11px] text-muted-foreground">{formatDateShort(wSummary.last.date)}</dd>
                </div>
                <div className="rounded-xl bg-muted/50 p-3">
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Change</dt>
                  <dd className="mt-1 font-display text-lg font-bold tabular-nums text-foreground">
                    {formatSignedWeight(wSummary.changeKg, unit)}
                  </dd>
                  <dd className="text-[11px] text-muted-foreground">first to latest</dd>
                </div>
                <div className="rounded-xl bg-muted/50 p-3">
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Average</dt>
                  <dd className="mt-1 font-display text-lg font-bold tabular-nums text-foreground">
                    {formatWeight(roundTo(wSummary.averageKg, 1), unit)}
                  </dd>
                  <dd className="text-[11px] text-muted-foreground">
                    {wSummary.count} {wSummary.count === 1 ? 'weigh-in' : 'weigh-ins'}
                  </dd>
                </div>
              </dl>
            </>
          ) : (
            <EmptyState
              className="mt-4"
              icon={<Scale aria-hidden="true" />}
              title="No weigh-ins this month"
              description="Record your body weight in the tracker and the trend will appear here."
            >
              <Link href="/weight" className={btnClass('primary', 'md')}>
                Open weight tracker
              </Link>
            </EmptyState>
          )}
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <SectionTitle
          hint={`Completed sets per muscle group during ${label}. Use it to spot gaps in your training week.`}
          action={
            load.length > 0 ? (
              <span className="hidden text-xs text-muted-foreground sm:block">{totalLoadedSets} sets logged</span>
            ) : null
          }
        >
          Muscle focus
        </SectionTitle>
        {load.length > 0 ? (
          <ul className="mt-5 grid gap-x-8 gap-y-4 lg:grid-cols-2">
            {load.map((row) => (
              <li key={row.name}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-display font-bold uppercase tracking-wide text-foreground">{row.name}</span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {row.sets} {row.sets === 1 ? 'set' : 'sets'} · {row.percent}%
                  </span>
                </div>
                <div aria-hidden="true" className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.max(4, Math.round((row.sets / maxGroupSets) * 100))}%` }}
                  />
                </div>
                {row.volumeKg > 0 ? (
                  <p className="mt-1 text-[11px] text-muted-foreground">{formatVolume(row.volumeKg, unit)} volume</p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            className="mt-4"
            icon={<Dumbbell aria-hidden="true" />}
            title="No completed sets this month"
            description="Log workouts with completed sets to see how your training is split across muscle groups."
          >
            <Link href="/workout" className={btnClass('primary', 'md')}>
              Start a workout
            </Link>
          </EmptyState>
        )}
      </Card>

      <Card className="p-5 sm:p-6">
        <SectionTitle
          hint="Jump straight to a week to see its days in detail."
          action={
            <Link href="/weekly" className="text-xs font-semibold text-primary hover:underline">
              Weekly progress
            </Link>
          }
        >
          Weeks in {label}
        </SectionTitle>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {month.weeks.map((w, index) => (
            <li key={w.weekStart}>
              <Link
                href={`/weekly?week=${w.weekStart}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 transition-colors hover:border-foreground/30 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <div>
                  <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
                    Week {index + 1}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {monthShort(parseISODate(w.from).getMonth())} {parseISODate(w.from).getDate()} –{' '}
                    {parseISODate(w.to).getDate()}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {w.summary.scheduled > 0
                      ? `${w.summary.completed} of ${w.summary.scheduled} sessions`
                      : 'No sessions scheduled'}
                  </p>
                </div>
                <span className="font-display text-2xl font-extrabold tabular-nums text-foreground">
                  {w.summary.percent}%
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
