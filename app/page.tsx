'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Download,
  Flame,
  Loader2,
  Moon,
  Play,
  Scale,
  Trophy,
} from 'lucide-react'
import { useApp } from '@/components/app-store'
import { BarChart, ProgressRing, type BarDatum } from '@/components/charts'
import { AchievementGrid } from '@/components/achievements'
import {
  Btn,
  btnClass,
  Card,
  EmptyState,
  PageHeader,
  ProgressBar,
  SectionTitle,
  Stat,
  StatusBadge,
} from '@/components/ui-kit'
import { WeekStrip } from '@/components/week-strip'
import {
  formatDateLong,
  formatDateShort,
  formatMonthLabel,
  formatWeekRange,
  startOfWeek,
  todayISO,
  weekdayIndex,
} from '@/lib/dates'
import {
  computeAchievements,
  computeStreak,
  currentWeightKg,
  getDayLog,
  getLogProgress,
  personalRecords,
  sortWeights,
  summarizeMonth,
  summarizeWeek,
  weeklyVolumeSeries,
  WEEKDAY_LABELS,
  WEEKDAY_SLUGS,
} from '@/lib/fittrack'
import { formatCompactNumber, formatNumber, formatWeight, formatVolume, kgToUnit } from '@/lib/units'
import { buildWeeklyReport, downloadWeeklyPdf } from '@/lib/weekly-report'
import type { DayStatus, Exercise, Unit } from '@/lib/types'

function planSummary(exercise: Exercise, unit: Unit): string {
  const first = exercise.sets[0]
  const setsLabel = `${exercise.sets.length} ${exercise.sets.length === 1 ? 'set' : 'sets'}`
  if (!first) return setsLabel
  const weightLabel = first.weight > 0 ? formatWeight(first.weight, unit) : 'BW'
  return `${setsLabel} · ${first.reps} reps · ${weightLabel}`
}

export default function DashboardPage() {
  const { profile } = useApp()
  const [exportingWeek, setExportingWeek] = useState(false)
  const [weekExportError, setWeekExportError] = useState('')
  if (!profile) return null

  const today = todayISO()
  const now = new Date()
  const weekStart = startOfWeek(today)
  const week = summarizeWeek(profile, weekStart, today)

  const handleWeekPdf = async () => {
    setExportingWeek(true)
    try {
      await downloadWeeklyPdf(buildWeeklyReport(profile, weekStart, today))
      setWeekExportError('')
    } catch (error) {
      console.log('[v0] Weekly PDF download failed:', error)
      setWeekExportError('Could not create the PDF file in this browser.')
    } finally {
      setExportingWeek(false)
    }
  }
  const month = summarizeMonth(profile, now.getFullYear(), now.getMonth(), today)

  const todayWeekday = weekdayIndex(today)
  const todayDay = profile.days[todayWeekday]
  const todayLog = getDayLog(profile, today)
  const todayProgress = todayLog ? getLogProgress(todayLog) : null

  let todayStatus: DayStatus = 'unplanned'
  if (todayLog?.completed) todayStatus = 'completed'
  else if (todayLog) todayStatus = 'in-progress'
  else if (todayDay.isRest) todayStatus = 'rest'
  else if (todayDay.exercises.length > 0) todayStatus = 'pending'

  const plannedSets = todayDay.exercises.reduce((total, ex) => total + ex.sets.length, 0)
  const streak = computeStreak(profile, today)
  const unit = profile.unit
  const weights = sortWeights(profile.weights)
  const latestWeight = weights[weights.length - 1]
  const currentWeight = currentWeightKg(profile)
  const target = profile.targetWeightKg
  const firstName = profile.name.trim().split(/\s+/)[0] || profile.name
  const profileIncomplete = profile.age === null || profile.heightCm === null || profile.targetWeightKg === null

  let weightHint = 'Set a target weight in Settings.'
  if (currentWeight !== null && target !== null) {
    const delta = currentWeight - target
    if (Math.abs(delta) < 0.05) weightHint = 'Target reached — well done.'
    else
      weightHint = `${formatNumber(kgToUnit(Math.abs(delta), unit), 1)} ${unit} to ${delta > 0 ? 'lose' : 'gain'} to reach ${formatWeight(target, unit)}`
  }

  const volumeWeeks = weeklyVolumeSeries(profile, 6)
  const maxVolume = Math.max(1, ...volumeWeeks.map((week) => kgToUnit(week.volumeKg, unit)))
  const volumeBars: BarDatum[] = volumeWeeks.map((item) => ({
    label: item.label,
    value: kgToUnit(item.volumeKg, unit),
    tone: item.volumeKg > 0 ? 'primary' : 'muted',
    srLabel: `Week of ${formatDateShort(item.weekStart)}: ${formatVolume(item.volumeKg, unit)} across ${item.sessions} ${item.sessions === 1 ? 'session' : 'sessions'}`,
  }))
  const hasVolume = volumeWeeks.some((item) => item.volumeKg > 0)
  const records = personalRecords(profile)
  const topRecords = records.slice(0, 4)
  const achievements = computeAchievements(profile, today)
  const unlockedCount = achievements.filter((a) => a.unlocked).length

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Dashboard"
        title={`Welcome back, ${firstName}`}
        description="Your next session, this week's progress and your latest weigh-in — all in one place."
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold text-muted-foreground">
          <CalendarDays className="size-3.5 text-primary" aria-hidden="true" />
          {formatDateLong(today)}
        </span>
      </PageHeader>

      {profileIncomplete ? (
        <Card className="flex flex-col gap-3 border-primary/50 bg-primary/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-relaxed text-foreground">
            <span className="font-semibold">Finish your profile.</span> Add your age, height and a target weight so
            your progress has context.
          </p>
          <Link href="/settings" className={btnClass('primary', 'sm')}>
            Complete profile
          </Link>
        </Card>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Card className="relative flex flex-col overflow-hidden p-0">
          <img
            src="/images/hero-gym.png"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 size-full object-cover object-center opacity-25 sm:opacity-40"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-card via-card/90 to-card/25"
          />
          <div className="relative flex flex-1 flex-col p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
                <span aria-hidden="true" className="inline-block h-1 w-5 rounded-full bg-primary" />
                Today · {formatDateShort(today)}
              </p>
              <StatusBadge status={todayStatus} />
            </div>
            <h2 className="mt-3 max-w-[18ch] text-balance font-display text-5xl font-extrabold uppercase leading-[0.88] tracking-tight text-foreground sm:text-6xl">
              {todayDay.name || WEEKDAY_LABELS[todayWeekday]}
            </h2>

            {todayLog ? (
              <div className="mt-5 flex-1">
                {todayLog.completed ? (
                  <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/10 p-3.5">
                    <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-foreground">Session complete — nice work.</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        You ticked off {todayProgress?.completedSets ?? 0} of {todayProgress?.totalSets ?? 0} sets. You
                        can adjust anything from the workout page.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-border bg-card/70 p-3.5">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-semibold text-foreground">Workout in progress</span>
                      <span className="font-display font-bold tabular-nums text-foreground">
                        {todayProgress?.completedSets ?? 0}/{todayProgress?.totalSets ?? 0} sets
                      </span>
                    </div>
                    <ProgressBar
                      value={todayProgress?.percent ?? 0}
                      tone="yellow"
                      label="Sets completed today"
                      className="mt-2.5 bg-background/70"
                    />
                  </div>
                )}
                <ul className="mt-4 space-y-2">
                  {todayLog.exercises.slice(0, 4).map((ex, index) => (
                    <li
                      key={`${ex.exerciseId}-${index}`}
                      className="flex items-baseline justify-between gap-3 text-sm"
                    >
                      <span className="truncate font-medium text-foreground">{ex.name}</span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {ex.sets.filter((s) => s.completed).length}/{ex.sets.length} sets
                      </span>
                    </li>
                  ))}
                </ul>
                {todayLog.exercises.length > 4 ? (
                  <p className="mt-2 text-xs font-medium text-muted-foreground">
                    +{todayLog.exercises.length - 4} more
                  </p>
                ) : null}
              </div>
            ) : todayStatus === 'rest' ? (
              <div className="mt-5 flex flex-1 items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-primary">
                  <Moon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">Rest day</p>
                  <p className="mt-0.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                    Recover, stretch and refuel. Feeling good? You can still pick any plan on the workout page.
                  </p>
                </div>
              </div>
            ) : todayDay.exercises.length === 0 ? (
              <div className="mt-5 flex-1">
                <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                  Nothing planned for today yet. Add a few exercises to this day in your planner, or start from a
                  ready-made routine template.
                </p>
              </div>
            ) : (
              <div className="mt-5 flex-1">
                <p className="text-sm text-muted-foreground">
                  {todayDay.exercises.length} {todayDay.exercises.length === 1 ? 'exercise' : 'exercises'} ·{' '}
                  {plannedSets} {plannedSets === 1 ? 'set' : 'sets'} planned
                </p>
                <ul className="mt-3 space-y-2">
                  {todayDay.exercises.slice(0, 4).map((ex) => (
                    <li key={ex.id} className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate font-medium text-foreground">{ex.name}</span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {planSummary(ex, unit)}
                      </span>
                    </li>
                  ))}
                </ul>
                {todayDay.exercises.length > 4 ? (
                  <p className="mt-2 text-xs font-medium text-muted-foreground">
                    +{todayDay.exercises.length - 4} more
                  </p>
                ) : null}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-2">
              {todayLog?.completed ? (
                <Link href="/workout" className={btnClass('outline', 'lg')}>
                  Review workout <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              ) : todayLog ? (
                <Link href="/workout" className={btnClass('primary', 'lg')}>
                  <Play className="size-4" aria-hidden="true" /> Continue workout
                </Link>
              ) : todayStatus === 'rest' || todayDay.exercises.length === 0 ? (
                <>
                  <Link href={`/planner/${WEEKDAY_SLUGS[todayWeekday]}`} className={btnClass('primary', 'lg')}>
                    Plan this day
                  </Link>
                  <Link href="/planner" className={btnClass('ghost', 'lg')}>
                    Browse templates
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/workout" className={btnClass('primary', 'lg')}>
                    <Play className="size-4" aria-hidden="true" /> Start workout
                  </Link>
                  <Link href={`/planner/${WEEKDAY_SLUGS[todayWeekday]}`} className={btnClass('ghost', 'lg')}>
                    Edit plan
                  </Link>
                </>
              )}
            </div>
          </div>
        </Card>

        <Card className="flex flex-col p-5 sm:p-6">
          <SectionTitle
            hint={formatWeekRange(weekStart)}
            action={
              <Link href="/planner" className="text-xs font-semibold text-primary hover:underline">
                Edit plan
              </Link>
            }
          >
            Weekly progress
          </SectionTitle>

          <div className="flex flex-1 flex-col items-center justify-center gap-4 py-5">
            <ProgressRing value={week.percent} size={168} stroke={14} label={`Weekly completion ${week.percent}%`}>
              <div className="text-center">
                <span className="block font-display text-5xl font-extrabold leading-none tabular-nums text-foreground">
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
                    {week.completed} of {week.scheduled} sessions done
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {week.pending > 0
                      ? `${week.pending} ${week.pending === 1 ? 'session' : 'sessions'} still pending`
                      : 'Week complete — every session ticked off.'}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-foreground">No sessions planned this week</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Add exercises to your days to start tracking completion.
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/weekly" className={btnClass('outline', 'md', 'grow')}>
              View weekly progress <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Btn
              variant="primary"
              onClick={handleWeekPdf}
              disabled={exportingWeek}
              aria-label="Download weekly progress as a PDF"
              title="Download weekly progress (PDF)"
            >
              {exportingWeek ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="size-4" aria-hidden="true" />
              )}
              PDF
            </Btn>
          </div>
          {weekExportError ? (
            <p role="alert" className="mt-2 text-xs font-semibold text-destructive">
              {weekExportError}
            </p>
          ) : null}
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat
          label="This week"
          value={`${week.percent}%`}
          icon={<CalendarCheck aria-hidden="true" />}
          accent
          hint={
            week.scheduled > 0
              ? `${week.completed} of ${week.scheduled} sessions completed`
              : 'No sessions planned yet'
          }
        />
        <Stat
          label="This month"
          value={`${month.totals.percent}%`}
          icon={<CalendarRange aria-hidden="true" />}
          hint={
            month.totals.scheduled > 0
              ? `${month.totals.completed} of ${month.totals.scheduled} sessions in ${formatMonthLabel(now.getFullYear(), now.getMonth())}`
              : 'No sessions planned this month'
          }
        />
        <Stat
          label="Current streak"
          value={
            <span>
              {streak}
              <span className="ml-1.5 font-display text-base font-bold uppercase tracking-wider text-muted-foreground">
                {streak === 1 ? 'day' : 'days'}
              </span>
            </span>
          }
          icon={<Flame aria-hidden="true" />}
          hint={
            streak === 0
              ? 'Tick off a workout to start a streak.'
              : streak >= 7
                ? 'A full week or more — keep the chain going.'
                : 'Consecutive completed sessions.'
          }
        />
        <Stat
          label="Current weight"
          value={currentWeight !== null ? formatWeight(currentWeight, unit) : '—'}
          icon={<Scale aria-hidden="true" />}
          hint={
            currentWeight !== null
              ? `${weightHint}${latestWeight ? ` · last weigh-in ${formatDateShort(latestWeight.date)}` : ''}`
              : weightHint
          }
        />
      </div>

      <Card className="p-5 sm:p-6">
        <SectionTitle
          hint="Tap any day to open its workout."
          action={
            <Link href="/weekly" className="text-xs font-semibold text-primary hover:underline">
              Details
            </Link>
          }
        >
          This week
        </SectionTitle>
        <div className="mt-4">
          <WeekStrip profile={profile} weekStart={weekStart} today={today} />
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <SectionTitle hint={`Total weight lifted per week over the last 6 weeks, shown in ${unit}.`}>
            Volume trend
          </SectionTitle>
          {hasVolume ? (
            <div className="mt-5">
              <BarChart
                data={volumeBars}
                max={maxVolume}
                valueSuffix=""
                formatValue={(value) => formatCompactNumber(value)}
                title="Weekly training volume for the last 6 weeks"
                height={168}
              />
            </div>
          ) : (
            <EmptyState
              className="mt-4"
              icon={<CalendarRange aria-hidden="true" />}
              title="No volume logged yet"
              description="Complete sets with reps and weight in a workout and your weekly volume builds here."
            >
              <Link href="/workout" className={btnClass('outline', 'sm')}>
                Start a workout
              </Link>
            </EmptyState>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle
            hint="Your strongest lifts, ranked by estimated one-rep max."
            action={
              <Link href="/records" className="text-xs font-semibold text-primary hover:underline">
                All records
              </Link>
            }
          >
            Personal bests
          </SectionTitle>
          {topRecords.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {topRecords.map((record) => (
                <li
                  key={record.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary">
                      <Trophy className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-base font-bold uppercase leading-tight tracking-wide text-foreground">
                        {record.name}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {record.groupName ? `${record.groupName} · ` : ''}
                        {record.sessions} {record.sessions === 1 ? 'session' : 'sessions'}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-display text-lg font-extrabold leading-none tabular-nums text-primary">
                      {record.bestWeightKg > 0 ? formatWeight(record.bestWeightKg, unit) : `${record.bestReps} reps`}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {record.bestWeightKg > 0
                        ? `${record.bestWeightReps} reps · 1RM ${formatWeight(record.bestOneRm, unit)}`
                        : 'Bodyweight'}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              className="mt-4"
              icon={<Trophy aria-hidden="true" />}
              title="No personal records yet"
              description="Finish a workout with weight and reps logged — your best lifts will be tracked here automatically."
            >
              <Link href="/workout" className={btnClass('outline', 'sm')}>
                Start a workout
              </Link>
            </EmptyState>
          )}
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <SectionTitle
          hint="Milestones unlock as you train, log and track."
          action={
            <span className="text-xs font-semibold text-muted-foreground">
              <span className="font-display text-base font-extrabold text-primary">{unlockedCount}</span> of{' '}
              {achievements.length} unlocked
            </span>
          }
        >
          Achievements
        </SectionTitle>
        <AchievementGrid achievements={achievements} limit={6} className="mt-4" />
      </Card>
    </div>
  )
}
