'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Dumbbell } from 'lucide-react'
import { useApp } from '@/components/app-store'
import { btnClass, Card, EmptyState, Field, PageHeader, SectionTitle, Select } from '@/components/ui-kit'
import { ExerciseCard, ExerciseForm } from '@/components/exercise-editor'
import { WEEKDAY_LABELS, WEEKDAY_SHORT, WEEKDAY_SLUGS } from '@/lib/fittrack'
import { todayISO, weekdayIndex } from '@/lib/dates'

export default function ExercisesPage() {
  const { profile, saveExercise, deleteExercise } = useApp()
  const [selectedDay, setSelectedDay] = useState(() => weekdayIndex(todayISO()))

  if (!profile) return null

  const targetDay = profile.days[selectedDay] ?? profile.days[0]
  const daysWithExercises = profile.days.filter((day) => day.exercises.length > 0)
  const totalExercises = daysWithExercises.reduce((total, day) => total + day.exercises.length, 0)

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Exercise Management"
        title="Your movements"
        description="Every exercise in your weekly plan, grouped by day. Add a movement to any day, or edit and delete existing ones in place."
      >
        <Link href="/planner" className={btnClass('outline', 'md')}>
          Open planner
        </Link>
      </PageHeader>

      <Card className="p-5 sm:p-6">
        <SectionTitle hint="Pick which day the new exercise belongs to, then set its starting sets, reps and weights.">
          Add an exercise
        </SectionTitle>
        <div className="mt-4 space-y-4">
          <Field
            label="Add to day"
            htmlFor="exercise-day"
            hint={
              targetDay.isRest
                ? 'This day is marked as a rest day. The exercise is saved, but it stays paused in workouts until you turn off rest in the planner.'
                : `${WEEKDAY_LABELS[targetDay.weekday]} currently has ${targetDay.exercises.length} ${targetDay.exercises.length === 1 ? 'exercise' : 'exercises'}.`
            }
            className="max-w-sm"
          >
            <Select id="exercise-day" value={selectedDay} onChange={(e) => setSelectedDay(Number(e.target.value))}>
              {profile.days.map((day) => (
                <option key={day.weekday} value={day.weekday}>
                  {WEEKDAY_SHORT[day.weekday]} — {day.name || WEEKDAY_LABELS[day.weekday]}
                  {day.isRest ? ' (rest)' : ''}
                </option>
              ))}
            </Select>
          </Field>

          <ExerciseForm
            key={selectedDay}
            unit={profile.unit}
            muscleGroups={profile.muscleGroups}
            submitLabel={`Add to ${WEEKDAY_SHORT[selectedDay]}`}
            onSubmit={(exercise) => saveExercise(selectedDay, exercise)}
          />
        </div>
      </Card>

      {daysWithExercises.length === 0 ? (
        <EmptyState
          icon={<Dumbbell aria-hidden="true" />}
          title="No exercises yet"
          description="Use the form above to add your first exercise, or build each day from the workout planner."
        >
          <Link href="/planner" className={btnClass('primary', 'md')}>
            Open planner
          </Link>
        </EmptyState>
      ) : (
        <div className="space-y-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {totalExercises} {totalExercises === 1 ? 'exercise' : 'exercises'} across {daysWithExercises.length}{' '}
            {daysWithExercises.length === 1 ? 'day' : 'days'}
          </p>
          {daysWithExercises.map((day) => (
            <section key={day.weekday} aria-labelledby={`day-${day.weekday}-heading`}>
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
                    {WEEKDAY_SHORT[day.weekday]}
                    {day.isRest ? ' · REST DAY' : ''}
                  </p>
                  <h2
                    id={`day-${day.weekday}-heading`}
                    className="font-display text-2xl font-extrabold uppercase leading-tight tracking-tight text-foreground"
                  >
                    {day.name || WEEKDAY_LABELS[day.weekday]}
                  </h2>
                </div>
                <Link href={`/planner/${WEEKDAY_SLUGS[day.weekday]}`} className={btnClass('ghost', 'sm')}>
                  Open day <ChevronRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                {day.exercises.map((exercise, index) => (
                  <ExerciseCard
                    key={exercise.id}
                    exercise={exercise}
                    order={index + 1}
                    unit={profile.unit}
                    muscleGroups={profile.muscleGroups}
                    onSave={(updated) => saveExercise(day.weekday, updated)}
                    onDelete={() => deleteExercise(day.weekday, exercise.id)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
