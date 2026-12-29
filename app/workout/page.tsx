'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { CalendarDays, CheckCircle2, Play, RotateCcw, Trash2, Trophy } from 'lucide-react'
import { useApp } from '@/components/app-store'
import { RestTimer } from '@/components/rest-timer'
import {
  Btn,
  btnClass,
  Card,
  Chip,
  CompleteTick,
  EmptyState,
  Field,
  Input,
  PageHeader,
  ProgressBar,
  Select,
  StatusBadge,
} from '@/components/ui-kit'
import { cn } from '@/lib/utils'
import { formatDateLong, formatDateShort, isValidISODate, todayISO, weekdayIndex } from '@/lib/dates'
import { getDayLog, getLogProgress, workoutPRs, WEEKDAY_LABELS, WEEKDAY_SHORT, WEEKDAY_SLUGS } from '@/lib/fittrack'
import { formatNumber, formatWeight, kgToUnit, unitToKg, weightStep } from '@/lib/units'
import type { LoggedSet, PlannedSet, Unit } from '@/lib/types'

function targetSummary(sets: PlannedSet[], unit: Unit): string {
  const first = sets[0]
  if (!first) return 'No sets'
  const count = `${sets.length} ${sets.length === 1 ? 'set' : 'sets'}`
  const weight = first.weight > 0 ? ` @ ${formatWeight(first.weight, unit)}` : ''
  return `${count} × ${first.reps} reps${weight}`
}

function LoggedSetRow({
  set,
  setIndex,
  exerciseName,
  unit,
  isPr,
  onUpdate,
  onSetComplete,
}: {
  set: LoggedSet
  setIndex: number
  exerciseName: string
  unit: Unit
  isPr?: boolean
  onUpdate: (patch: Partial<LoggedSet>) => void
  onSetComplete?: () => void
}) {
  const [reps, setReps] = useState(String(set.reps))
  const [weight, setWeight] = useState(set.weight > 0 ? formatNumber(kgToUnit(set.weight, unit), 1) : '')
  const completed = set.completed

  const update = (patch: Partial<LoggedSet>) => {
    onUpdate(patch)
    if (patch.completed === true) onSetComplete?.()
  }

  const commit = () => {
    const rawReps = reps.trim()
    const rawWeight = weight.trim()
    const parsedReps = rawReps === '' ? 0 : Number(rawReps)
    const parsedWeight = rawWeight === '' ? 0 : Number(rawWeight)
    const safeReps = Number.isFinite(parsedReps) && parsedReps >= 0 ? Math.round(parsedReps) : set.reps
    const safeWeight = Number.isFinite(parsedWeight) && parsedWeight >= 0 ? unitToKg(parsedWeight, unit) : set.weight
    if (safeReps !== set.reps || safeWeight !== set.weight) onUpdate({ reps: safeReps, weight: safeWeight })
    setReps(String(safeReps))
    setWeight(safeWeight > 0 ? formatNumber(kgToUnit(safeWeight, unit), 1) : '')
  }

  const targetLabel = `Target ${set.plannedReps} × ${set.plannedWeight > 0 ? formatWeight(set.plannedWeight, unit) : 'BW'}`

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl border px-3 py-2.5 transition-colors',
        completed ? 'border-primary/30 bg-primary/5' : 'border-border bg-card',
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <CompleteTick
          checked={completed}
          onChange={() => update({ completed: !completed })}
          label={`Mark set ${setIndex + 1} of ${exerciseName} as ${completed ? 'not completed' : 'completed'}`}
        />
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-display text-sm font-bold uppercase leading-none tracking-wider text-foreground">
            Set {setIndex + 1}
            {isPr ? (
              <span className="rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-extrabold leading-none tracking-wider text-primary-foreground">
                PR
              </span>
            ) : null}
          </p>
          <p className="mt-1 text-[11px] leading-none text-muted-foreground">{targetLabel}</p>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <div className="relative">
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur()
            }}
            aria-label={`Set ${setIndex + 1} reps for ${exerciseName}`}
            className="h-9 w-20 px-1 pr-8 text-center font-display text-base font-bold"
          />
          <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            reps
          </span>
        </div>
        <span className="text-sm text-muted-foreground" aria-hidden="true">
          ×
        </span>
        <div className="relative">
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            step={weightStep(unit)}
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur()
            }}
            aria-label={`Set ${setIndex + 1} weight in ${unit} for ${exerciseName}, leave blank for bodyweight`}
            placeholder="BW"
            className="h-9 w-[5.5rem] px-1 pr-7 text-center font-display text-base font-bold placeholder:text-muted-foreground/50"
          />
          <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {unit}
          </span>
        </div>
      </div>
    </div>
  )
}

function WorkoutNotes({ initial, onSave }: { initial: string; onSave: (value: string) => void }) {
  const [value, setValue] = useState(initial)
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold uppercase tracking-[0.12em] text-foreground">
            Session notes
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            How did it feel? Note form cues, aches or what to push next time. Saved automatically when you leave the
            field.
          </p>
        </div>
        <span className="shrink-0 text-[11px] font-semibold tabular-nums text-muted-foreground">
          {value.length}/2000
        </span>
      </div>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value.slice(0, 2000))}
        onBlur={() => onSave(value)}
        rows={3}
        maxLength={2000}
        placeholder="e.g. Bench felt strong — try 42.5 kg next session."
        aria-label="Session notes"
        className="mt-3 w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed text-foreground outline-none transition placeholder:text-muted-foreground/50 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25"
      />
    </Card>
  )
}

function WorkoutView() {
  const searchParams = useSearchParams()
  const queryDate = searchParams.get('date')
  const { profile, startWorkout, setDayCompleted, deleteLog, updateSet, setLogNotes } = useApp()
  const [date, setDate] = useState(() => (queryDate && isValidISODate(queryDate) ? queryDate : todayISO()))
  const [planOverride, setPlanOverride] = useState<number | null>(null)
  const [restSignal, setRestSignal] = useState(0)

  useEffect(() => {
    if (queryDate && isValidISODate(queryDate)) {
      setDate(queryDate)
      setPlanOverride(null)
    }
  }, [queryDate])

  if (!profile) return null

  const unit = profile.unit
  const today = todayISO()
  const dateWeekday = weekdayIndex(date)
  const planWeekday = planOverride ?? dateWeekday
  const plan = profile.days[planWeekday] ?? profile.days[0]
  const log = getDayLog(profile, date)
  const logDay = log ? profile.days[log.planWeekday] : null
  const progress = log ? getLogProgress(log) : null
  const planHasExercises = !plan.isRest && plan.exercises.length > 0
  const planSets = plan.exercises.reduce((total, ex) => total + ex.sets.length, 0)
  const completedTime = log?.completedAt
    ? new Date(log.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null
  const prs = log ? workoutPRs(profile, date) : {}
  const prCount = Object.keys(prs).length

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Start Workout"
        title="Log your session"
        description="Start a workout, tick off each set as you finish it, and record the reps and weight you actually lifted. You can tick off the whole day whenever you're done."
      />

      <Card className="p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] lg:items-end">
          <Field label="Workout date" htmlFor="workout-date">
            <Input
              id="workout-date"
              type="date"
              value={date}
              onChange={(e) => {
                if (isValidISODate(e.target.value)) {
                  setDate(e.target.value)
                  setPlanOverride(null)
                }
              }}
            />
          </Field>

          <Field
            label="Plan for this date"
            htmlFor="workout-plan"
            hint={
              log
                ? 'This workout has already started, so its exercises stay locked to the plan it began with.'
                : 'Defaults to the weekday of the date. Pick another day to train a different plan.'
            }
          >
            <Select
              id="workout-plan"
              value={log ? log.planWeekday : planWeekday}
              disabled={!!log}
              onChange={(e) => setPlanOverride(Number(e.target.value))}
            >
              {profile.days.map((day) => (
                <option key={day.weekday} value={day.weekday}>
                  {WEEKDAY_SHORT[day.weekday]} — {day.name || WEEKDAY_LABELS[day.weekday]}
                  {day.isRest ? ' (rest)' : day.exercises.length === 0 ? ' (no exercises)' : ''}
                </option>
              ))}
            </Select>
          </Field>

          <Btn
            variant="outline"
            onClick={() => {
              setDate(today)
              setPlanOverride(null)
            }}
            disabled={date === today && planOverride === null}
          >
            Today
          </Btn>
        </div>
      </Card>

      {log ? (
        <>
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">
                  {formatDateLong(date)}
                </p>
                <h2 className="mt-1 text-balance font-display text-3xl font-extrabold uppercase leading-none tracking-tight text-foreground sm:text-4xl">
                  {logDay?.name || WEEKDAY_LABELS[log.planWeekday] || 'Workout'}
                </h2>
              </div>
              <StatusBadge status={log.completed ? 'completed' : 'in-progress'} />
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium text-foreground">
                  {progress?.completedSets ?? 0} of {progress?.totalSets ?? 0} sets completed
                </span>
                <span className="font-display font-bold tabular-nums text-foreground">{progress?.percent ?? 0}%</span>
              </div>
              <ProgressBar
                value={progress?.percent ?? 0}
                tone={log.completed ? 'primary' : 'yellow'}
                label="Sets completed"
                className="mt-2"
              />
            </div>

            {log.completed ? (
              <div className="mt-4 flex flex-col gap-3 rounded-xl bg-primary/10 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">Day marked complete</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      Ticked off{completedTime ? ` at ${completedTime}` : ''}. Reopen the day any time if you need to
                      change something.
                    </p>
                  </div>
                </div>
                <Btn variant="outline" size="sm" onClick={() => setDayCompleted(date, false)}>
                  <RotateCcw className="size-3.5" aria-hidden="true" /> Reopen day
                </Btn>
              </div>
            ) : null}
          </Card>

          {log.exercises.length > 0 ? <RestTimer startSignal={restSignal} /> : null}

          {log.exercises.length === 0 ? (
            <Card className="p-5 sm:p-6">
              <p className="text-sm leading-relaxed text-muted-foreground">
                This day was ticked off without exercises in the log. You can reopen it above or just edit the tick
                from the weekly progress page.
              </p>
            </Card>
          ) : (
            <div className="space-y-4">
              {log.exercises.map((exercise, exerciseIndex) => {
                const groupName = profile.muscleGroups.find((g) => g.id === exercise.muscleGroupId)?.name
                const doneSets = exercise.sets.filter((s) => s.completed).length
                return (
                  <Card key={`${exercise.exerciseId}-${exerciseIndex}`} className="p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-xl font-bold uppercase tracking-wide text-foreground">
                          {exercise.name}
                        </h3>
                        {groupName ? <Chip>{groupName}</Chip> : null}
                      </div>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {doneSets}/{exercise.sets.length} sets
                      </span>
                    </div>

                    <div className="mt-3 space-y-2">
                      {exercise.sets.map((set, setIndex) => (
                        <LoggedSetRow
                          key={`${date}-${log.startedAt}-${exerciseIndex}-${setIndex}`}
                          set={set}
                          setIndex={setIndex}
                          exerciseName={exercise.name}
                          unit={unit}
                          isPr={Boolean(prs[`${exerciseIndex}-${setIndex}`])}
                          onUpdate={(patch) => updateSet(date, exerciseIndex, setIndex, patch)}
                          onSetComplete={() => setRestSignal((value) => value + 1)}
                        />
                      ))}
                    </div>
                  </Card>
                )
              })}
            </div>
          )}

          <WorkoutNotes
            key={`${date}-${log.startedAt}`}
            initial={log.notes ?? ''}
            onSave={(value) => setLogNotes(date, value)}
          />

          {prCount > 0 ? (
            <div className="flex items-start gap-3 rounded-2xl border border-primary/40 bg-primary/[0.07] p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
                <Trophy className="size-4" aria-hidden="true" />
              </span>
              <p className="text-sm leading-relaxed text-foreground">
                <span className="font-semibold">New personal record{prCount > 1 ? 's' : ''} today.</span> You beat a
                previous best on {prCount} {prCount === 1 ? 'set' : 'sets'} — look for the yellow PR badge. See all of
                them on the records page.
              </p>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            {!log.completed ? (
              <Btn size="lg" onClick={() => setDayCompleted(date, true)}>
                <CheckCircle2 className="size-4" aria-hidden="true" /> Mark day complete
              </Btn>
            ) : null}
            <Link href="/weekly" className={btnClass('outline', 'lg')}>
              Weekly progress
            </Link>
            <span className="flex-1" />
            <Btn
              variant="danger"
              size="lg"
              onClick={() => {
                if (window.confirm('Discard this workout? The logged sets and completion for this day will be removed.')) {
                  deleteLog(date)
                }
              }}
            >
              <Trash2 className="size-4" aria-hidden="true" /> Discard workout
            </Btn>
          </div>
        </>
      ) : planHasExercises ? (
        <Card className="p-5 sm:p-6">
          <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">
            {formatDateShort(date)} · {plan.name || WEEKDAY_LABELS[plan.weekday]}
          </p>
          <h2 className="mt-1 text-balance font-display text-3xl font-extrabold uppercase leading-none tracking-tight text-foreground sm:text-4xl">
            Ready to train?
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {plan.exercises.length} {plan.exercises.length === 1 ? 'exercise' : 'exercises'} · {planSets}{' '}
            {planSets === 1 ? 'set' : 'sets'} planned
          </p>

          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {plan.exercises.map((exercise) => (
              <li
                key={exercise.id}
                className="flex items-baseline justify-between gap-3 rounded-xl border border-border bg-muted/30 px-3 py-2.5 text-sm"
              >
                <span className="min-w-0 truncate font-medium text-foreground">{exercise.name}</span>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {targetSummary(exercise.sets, unit)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-5">
            <Btn size="lg" onClick={() => startWorkout(date, planWeekday)}>
              <Play className="size-4" aria-hidden="true" /> Start workout
            </Btn>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            Starting copies this plan into a workout log for {formatDateShort(date)}. Ticking a set or entering reps
            and weights saves automatically in this browser.
          </p>
        </Card>
      ) : (
        <Card className="p-5 sm:p-6">
          <EmptyState
            icon={<CalendarDays aria-hidden="true" />}
            title={plan.isRest ? 'Rest day' : 'No exercises planned'}
            description={
              plan.isRest
                ? `${plan.name || WEEKDAY_LABELS[plan.weekday]} is set as a rest day. Pick another plan above to train on this date, or edit your planner to change it.`
                : `${plan.name || WEEKDAY_LABELS[plan.weekday]} doesn't have any exercises yet. Add some in the planner, or choose a different plan above.`
            }
          >
            <Link href={`/planner/${WEEKDAY_SLUGS[plan.weekday]}`} className={btnClass('primary', 'md')}>
              Open planner
            </Link>
            <Link href="/planner" className={btnClass('ghost', 'md')}>
              Weekly planner
            </Link>
          </EmptyState>
        </Card>
      )}
    </div>
  )
}

export default function WorkoutPage() {
  return (
    <Suspense fallback={<p className="py-10 text-center text-sm text-muted-foreground">Loading workout…</p>}>
      <WorkoutView />
    </Suspense>
  )
}
