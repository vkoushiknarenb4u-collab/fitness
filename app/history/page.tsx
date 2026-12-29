'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { CalendarCheck, CalendarClock, Dumbbell, History, Search, Weight } from 'lucide-react'
import { useApp } from '@/components/app-store'
import {
  btnClass,
  Card,
  Chip,
  EmptyState,
  Input,
  PageHeader,
  Segmented,
  Stat,
  StatusBadge,
} from '@/components/ui-kit'
import { monthShort, parseISODate, weekdayIndex, weekdayShort } from '@/lib/dates'
import {
  getLogProgress,
  lifetimeStats,
  logVolume,
  WEEKDAY_LABELS,
} from '@/lib/fittrack'
import { formatVolume } from '@/lib/units'
import type { DayLog } from '@/lib/types'

type StatusFilter = 'all' | 'completed' | 'active'

export default function HistoryPage() {
  const { profile } = useApp()
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [query, setQuery] = useState('')

  const logs = useMemo(() => {
    if (!profile) return []
    return [...profile.logs].sort((a, b) => b.date.localeCompare(a.date))
  }, [profile])

  const filtered = useMemo(() => {
    if (!profile) return []
    const q = query.trim().toLowerCase()
    return logs.filter((log) => {
      if (filter === 'completed' && !log.completed) return false
      if (filter === 'active' && log.completed) return false
      if (!q) return true
      const dayName = (profile.days[log.planWeekday]?.name ?? WEEKDAY_LABELS[log.planWeekday] ?? '').toLowerCase()
      if (dayName.includes(q)) return true
      if ((log.notes ?? '').toLowerCase().includes(q)) return true
      return log.exercises.some((ex) => ex.name.toLowerCase().includes(q))
    })
  }, [profile, logs, filter, query])

  if (!profile) return null

  const unit = profile.unit
  const stats = lifetimeStats(profile)
  const dayNameFor = (log: DayLog) => profile.days[log.planWeekday]?.name || WEEKDAY_LABELS[log.planWeekday] || 'Workout'
  const hasAny = logs.length > 0

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Training log"
        title="Workout history"
        description="Every session you've started, newest first. Search by exercise or note, filter by status and jump back into any workout."
      >
        <Link href="/workout" className={btnClass('primary', 'md')}>
          <Dumbbell className="size-4" aria-hidden="true" /> Log a workout
        </Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat
          label="Sessions logged"
          value={stats.sessions}
          icon={<History aria-hidden="true" />}
          accent
          hint={`${stats.completed} marked complete`}
        />
        <Stat
          label="Completed sets"
          value={stats.sets}
          icon={<CalendarCheck aria-hidden="true" />}
          hint="Sets ticked off during workouts."
        />
        <Stat
          label="Total volume"
          value={formatVolume(stats.volumeKg, unit)}
          icon={<Weight aria-hidden="true" />}
          hint="Reps × weight across completed sets."
        />
        <Stat
          label="Exercises logged"
          value={stats.exercises}
          icon={<CalendarClock aria-hidden="true" />}
          hint="Distinct movements in your history."
        />
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Segmented<StatusFilter>
            value={filter}
            onChange={setFilter}
            ariaLabel="Filter workouts by status"
            options={[
              { value: 'all', label: 'All' },
              { value: 'completed', label: 'Completed' },
              { value: 'active', label: 'In progress' },
            ]}
          />
          <div className="relative sm:w-72">
            <label htmlFor="history-search" className="sr-only">
              Search workouts
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="history-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search exercise, notes or day…"
              className="pl-9"
            />
          </div>
        </div>
      </Card>

      {!hasAny ? (
        <Card className="p-5 sm:p-6">
          <EmptyState
            icon={<History aria-hidden="true" />}
            title="No workouts logged yet"
            description="Start a workout from your plan and every session will be saved here automatically."
          >
            <Link href="/workout" className={btnClass('primary', 'md')}>
              Start a workout
            </Link>
            <Link href="/planner" className={btnClass('ghost', 'md')}>
              Open planner
            </Link>
          </EmptyState>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="p-5 sm:p-6">
          <EmptyState
            icon={<Search aria-hidden="true" />}
            title="No matching workouts"
            description="Try a different search term or switch the status filter back to All."
          >
            <button
              type="button"
              className={btnClass('outline', 'md')}
              onClick={() => {
                setFilter('all')
                setQuery('')
              }}
            >
              Clear filters
            </button>
          </EmptyState>
        </Card>
      ) : (
        <ul className="space-y-3">
          {filtered.map((log) => {
            const progress = getLogProgress(log)
            const volume = logVolume(log)
            const date = parseISODate(log.date)
            const weekday = weekdayIndex(log.date)
            return (
              <li key={log.date}>
                <Card className="p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <div className="flex w-16 shrink-0 flex-col items-center rounded-xl border border-border bg-muted/30 py-2">
                      <span className="font-display text-[10px] font-bold uppercase tracking-widest text-primary">
                        {weekdayShort(weekday)}
                      </span>
                      <span className="font-display text-3xl font-extrabold leading-none tabular-nums text-foreground">
                        {date.getDate()}
                      </span>
                      <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {monthShort(date.getMonth())} {String(date.getFullYear()).slice(2)}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-2xl font-extrabold uppercase leading-none tracking-tight text-foreground">
                          {dayNameFor(log)}
                        </h2>
                        <StatusBadge status={log.completed ? 'completed' : 'in-progress'} />
                      </div>
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        {progress.completedSets}/{progress.totalSets} sets · {log.exercises.length}{' '}
                        {log.exercises.length === 1 ? 'exercise' : 'exercises'}
                        {volume > 0 ? ` · ${formatVolume(volume, unit)} volume` : ''}
                      </p>

                      {log.exercises.length > 0 ? (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {log.exercises.slice(0, 4).map((exercise, index) => (
                            <Chip key={`${exercise.exerciseId}-${index}`}>{exercise.name}</Chip>
                          ))}
                          {log.exercises.length > 4 ? <Chip>+{log.exercises.length - 4} more</Chip> : null}
                        </div>
                      ) : null}

                      {log.notes?.trim() ? (
                        <p className="mt-3 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                          <span className="font-semibold text-foreground">Note:</span> {log.notes}
                        </p>
                      ) : null}
                    </div>

                    <Link
                      href={`/workout?date=${log.date}`}
                      className={btnClass('outline', 'sm', 'self-start')}
                      aria-label={`Open workout from ${log.date}`}
                    >
                      Open
                    </Link>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
