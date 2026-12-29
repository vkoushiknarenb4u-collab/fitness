'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, Dumbbell } from 'lucide-react'
import { useApp } from '@/components/app-store'
import { Card, EmptyState, btnClass, SectionTitle, Switch } from '@/components/ui-kit'
import { ExerciseCard, ExerciseForm } from '@/components/exercise-editor'
import { WEEKDAY_LABELS, WEEKDAY_SLUGS, isScheduledDay } from '@/lib/fittrack'

export default function PlannerDayPage() {
  const params = useParams<{ weekday: string }>()
  const { profile, updateDay, saveExercise, deleteExercise } = useApp()

  if (!profile) return null

  const weekday = WEEKDAY_SLUGS.indexOf(String(params.weekday ?? '').toLowerCase())

  if (weekday < 0) {
    return (
      <div className="space-y-6">
        <EmptyState
          icon={<Dumbbell aria-hidden="true" />}
          title="Day not found"
          description="That day doesn't exist in your weekly planner."
        >
          <Link href="/planner" className={btnClass('primary', 'md')}>
            Back to planner
          </Link>
        </EmptyState>
      </div>
    )
  }

  const day = profile.days[weekday]
  const scheduled = isScheduledDay(day)
  const totalSets = day.exercises.reduce((total, ex) => total + ex.sets.length, 0)

  return (
    <div className="space-y-6">
      <header>
        <Link
          href="/planner"
          className="inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Weekly planner
        </Link>
        <p className="mt-5 font-display text-xs font-bold uppercase tracking-[0.24em] text-primary">
          {WEEKDAY_LABELS[weekday]}
        </p>
        <label htmlFor="day-name" className="sr-only">
          Day name
        </label>
        <input
          id="day-name"
          value={day.name}
          onChange={(e) => updateDay(weekday, { name: e.target.value })}
          onBlur={() => {
            if (!day.name.trim()) updateDay(weekday, { name: WEEKDAY_LABELS[weekday] })
          }}
          maxLength={40}
          placeholder="Name this day"
          className="mt-1 w-full rounded-lg bg-transparent font-display text-4xl font-extrabold uppercase leading-[0.95] tracking-tight text-foreground outline-none placeholder:text-muted-foreground/40 focus-visible:underline focus-visible:decoration-primary focus-visible:decoration-4 focus-visible:underline-offset-8 sm:text-5xl"
        />
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Rename this day, mark it as a rest day, and add exercises with the sets, reps and weights you&apos;re
          aiming for.
        </p>
      </header>

      <Card className={day.isRest ? 'border-border bg-muted/40 p-5' : 'p-5'}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Switch
            checked={day.isRest}
            onChange={(next) => updateDay(weekday, { isRest: next })}
            label="Rest day"
            hint={
              day.isRest
                ? 'Paused — this day is not counted as a scheduled session.'
                : 'Off — this day follows its exercises below.'
            }
          />
          <p className="text-xs font-medium text-muted-foreground sm:text-right">
            {day.isRest
              ? 'Turn off to put exercises back on the schedule.'
              : scheduled
                ? `${day.exercises.length} ${day.exercises.length === 1 ? 'exercise' : 'exercises'} · ${totalSets} ${totalSets === 1 ? 'set' : 'sets'} scheduled`
                : 'Add at least one exercise to schedule this day.'}
          </p>
        </div>
      </Card>

      <section aria-labelledby="day-exercises-heading" className="space-y-3">
        <SectionTitle
          hint={
            day.isRest
              ? 'Exercises on a rest day are kept but paused until you turn rest off.'
              : 'Edit a card to change sets, reps or weights. Changes apply to future workouts.'
          }
        >
          <span id="day-exercises-heading">
            Exercises{day.exercises.length > 0 ? ` · ${day.exercises.length}` : ''}
          </span>
        </SectionTitle>

        {day.exercises.length === 0 ? (
          <EmptyState
            icon={<Dumbbell aria-hidden="true" />}
            title="No exercises yet"
            description={
              day.isRest
                ? 'This day is set as rest. Turn off “Rest day” above to start adding exercises.'
                : 'Add your first movement below — name it, pick a muscle group and set the target reps and weight.'
            }
          />
        ) : (
          day.exercises.map((exercise, index) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              order={index + 1}
              unit={profile.unit}
              muscleGroups={profile.muscleGroups}
              onSave={(updated) => saveExercise(weekday, updated)}
              onDelete={() => deleteExercise(weekday, exercise.id)}
            />
          ))
        )}
      </section>

      {!day.isRest ? (
        <Card className="p-5 sm:p-6">
          <SectionTitle hint="Sets, reps and weights are targets. You'll log what you actually lift when you start the workout.">
            Add exercise
          </SectionTitle>
          <div className="mt-4">
            <ExerciseForm
              unit={profile.unit}
              muscleGroups={profile.muscleGroups}
              submitLabel="Add exercise"
              onSubmit={(exercise) => saveExercise(weekday, exercise)}
            />
          </div>
        </Card>
      ) : null}
    </div>
  )
}
