'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Plus, X } from 'lucide-react'
import { useApp } from '@/components/app-store'
import { Btn, btnClass, Card, Chip, Input, PageHeader, SectionTitle, Switch } from '@/components/ui-kit'
import { RoutineTemplates } from '@/components/routine-templates'
import { WEEKDAY_LABELS, WEEKDAY_SHORT, WEEKDAY_SLUGS } from '@/lib/fittrack'
import type { Profile, WorkoutDay } from '@/lib/types'

function DayCard({
  day,
  profile,
  onToggleRest,
}: {
  day: WorkoutDay
  profile: Profile
  onToggleRest: (next: boolean) => void
}) {
  const slug = WEEKDAY_SLUGS[day.weekday]
  const groupNames = Array.from(
    new Set(
      day.exercises
        .map((ex) => profile.muscleGroups.find((g) => g.id === ex.muscleGroupId)?.name)
        .filter((name): name is string => Boolean(name)),
    ),
  )

  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
          {WEEKDAY_SHORT[day.weekday]}
        </span>
        {day.isRest ? (
          <span className="rounded-full bg-muted px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Rest day
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">
            {day.exercises.length} {day.exercises.length === 1 ? 'exercise' : 'exercises'}
          </span>
        )}
      </div>

      <Link
        href={`/planner/${slug}`}
        className="group mt-2 flex items-start justify-between gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <h3 className="text-balance font-display text-2xl font-extrabold uppercase leading-none tracking-tight text-foreground transition-colors group-hover:text-primary">
          {day.name || WEEKDAY_LABELS[day.weekday]}
        </h3>
        <ChevronRight
          className="mt-0.5 size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </Link>

      <div className="mt-4 flex-1">
        {day.isRest ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            Recovery day — no exercises are scheduled.
          </p>
        ) : day.exercises.length === 0 ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            No exercises yet. Open the day to add your first one.
          </p>
        ) : (
          <>
            <ul className="space-y-1.5">
              {day.exercises.slice(0, 3).map((ex) => (
                <li key={ex.id} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate font-medium text-foreground">{ex.name}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {ex.sets.length} × {ex.sets[0]?.reps ?? 0}
                  </span>
                </li>
              ))}
            </ul>
            {day.exercises.length > 3 ? (
              <p className="mt-1.5 text-xs font-medium text-muted-foreground">
                +{day.exercises.length - 3} more
              </p>
            ) : null}
            {groupNames.length ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {groupNames.map((name) => (
                  <Chip key={name}>{name}</Chip>
                ))}
              </div>
            ) : null}
          </>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
        <Switch checked={day.isRest} onChange={onToggleRest} label="Rest day" />
        <Link href={`/planner/${slug}`} className={btnClass('outline', 'sm')}>
          Open
        </Link>
      </div>
    </Card>
  )
}

export default function PlannerPage() {
  const { profile, updateDay, addMuscleGroup, removeMuscleGroup } = useApp()
  const [newGroup, setNewGroup] = useState('')
  const [groupError, setGroupError] = useState('')

  if (!profile) return null

  const handleAddGroup = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = newGroup.trim()
    if (!name) {
      setGroupError('Type a name for the muscle group first.')
      return
    }
    if (profile.muscleGroups.some((g) => g.name.toLowerCase() === name.toLowerCase())) {
      setGroupError(`"${name}" is already in your muscle groups.`)
      return
    }
    addMuscleGroup(name)
    setNewGroup('')
    setGroupError('')
  }

  const handleRemoveGroup = (id: string, name: string, usage: number) => {
    const message =
      usage > 0
        ? `Remove "${name}"? It is used by ${usage} ${usage === 1 ? 'exercise' : 'exercises'}, which will become unassigned.`
        : `Remove muscle group "${name}"?`
    if (!window.confirm(message)) return
    removeMuscleGroup(id)
  }

  const trainingDays = profile.days.filter((d) => !d.isRest && d.exercises.length > 0).length
  const restDays = profile.days.filter((d) => d.isRest).length

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Workout Planner"
        title="Your weekly split"
        description="Shape the week around your life: rename each day, flag rest days, tag muscle groups and build the sessions you'll actually do."
      >
        <Link href="/exercises" className={btnClass('outline', 'md')}>
          Exercise management
        </Link>
      </PageHeader>

      <RoutineTemplates />

      <Card className="p-5 sm:p-6">
        <SectionTitle
          hint="Tag exercises with muscle groups to see what each day targets. Removing a group unassigns its exercises."
          action={
            <span className="hidden text-xs text-muted-foreground sm:block">
              {trainingDays} training {trainingDays === 1 ? 'day' : 'days'} · {restDays} rest
            </span>
          }
        >
          Muscle groups
        </SectionTitle>

        <div className="mt-4 flex flex-wrap gap-2">
          {profile.muscleGroups.map((group) => {
            const usage = profile.days.reduce(
              (count, day) => count + day.exercises.filter((ex) => ex.muscleGroupId === group.id).length,
              0,
            )
            return (
              <span
                key={group.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary py-1 pl-3 pr-1 text-sm font-medium text-secondary-foreground"
              >
                {group.name}
                {usage > 0 ? <span className="text-xs tabular-nums text-muted-foreground">{usage}</span> : null}
                <button
                  type="button"
                  aria-label={`Remove muscle group ${group.name}`}
                  onClick={() => handleRemoveGroup(group.id, group.name, usage)}
                  className="grid size-6 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-background hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </span>
            )
          })}
          {profile.muscleGroups.length === 0 ? (
            <p className="text-sm text-muted-foreground">No muscle groups yet — add your first below.</p>
          ) : null}
        </div>

        <form onSubmit={handleAddGroup} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <div className="flex-1">
            <label htmlFor="new-muscle-group" className="sr-only">
              New muscle group
            </label>
            <Input
              id="new-muscle-group"
              value={newGroup}
              onChange={(e) => {
                setNewGroup(e.target.value)
                if (groupError) setGroupError('')
              }}
              placeholder="Add a muscle group (e.g. Glutes)"
              maxLength={24}
            />
          </div>
          <Btn type="submit">
            <Plus className="size-4" aria-hidden="true" />
            Add group
          </Btn>
        </form>
        {groupError ? (
          <p role="alert" className="mt-2 text-sm font-medium text-destructive">
            {groupError}
          </p>
        ) : null}
      </Card>

      <div>
        <SectionTitle hint="Each day repeats every week. Open a day to rename it and manage its exercises.">
          Monday to Sunday
        </SectionTitle>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {profile.days.map((day) => (
            <DayCard
              key={day.weekday}
              day={day}
              profile={profile}
              onToggleRest={(next) => updateDay(day.weekday, { isRest: next })}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
