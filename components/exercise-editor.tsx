'use client'

import { useState } from 'react'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { formatNumber, formatWeight, kgToUnit, unitToKg, weightStep } from '@/lib/units'
import { uid } from '@/lib/fittrack'
import type { Exercise, MuscleGroup, Unit } from '@/lib/types'
import { Btn, Card, Chip, Field, Input, Select } from '@/components/ui-kit'

interface SetDraft {
  reps: string
  weight: string
}

function blankSets(count = 3): SetDraft[] {
  return Array.from({ length: count }, () => ({ reps: '8', weight: '' }))
}

export function ExerciseForm({
  initial,
  unit,
  muscleGroups,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Exercise
  unit: Unit
  muscleGroups: MuscleGroup[]
  submitLabel: string
  onSubmit: (exercise: Exercise) => void
  onCancel?: () => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [groupId, setGroupId] = useState(initial?.muscleGroupId ?? '')
  const [sets, setSets] = useState<SetDraft[]>(() =>
    initial
      ? initial.sets.map((s) => ({
          reps: String(s.reps),
          weight: s.weight > 0 ? formatNumber(kgToUnit(s.weight, unit), 1) : '',
        }))
      : blankSets(),
  )
  const [error, setError] = useState('')

  const updateSet = (index: number, patch: Partial<SetDraft>) =>
    setSets((prev) => prev.map((set, i) => (i === index ? { ...set, ...patch } : set)))

  const addSet = () =>
    setSets((prev) => [...prev, prev.length ? { ...prev[prev.length - 1] } : { reps: '8', weight: '' }])

  const removeSet = (index: number) =>
    setSets((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)))

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Give the exercise a name.')
      return
    }
    if (sets.length === 0) {
      setError('Add at least one set.')
      return
    }

    const parsed: { reps: number; weight: number }[] = []
    for (let i = 0; i < sets.length; i += 1) {
      const rawReps = sets[i].reps.trim()
      const rawWeight = sets[i].weight.trim()
      const reps = rawReps === '' ? 0 : Number(rawReps)
      const weightDisplay = rawWeight === '' ? 0 : Number(rawWeight)
      if (!Number.isFinite(reps) || reps < 0 || !Number.isInteger(reps)) {
        setError(`Set ${i + 1}: reps must be a whole number.`)
        return
      }
      if (!Number.isFinite(weightDisplay) || weightDisplay < 0) {
        setError(`Set ${i + 1}: weight cannot be negative.`)
        return
      }
      parsed.push({ reps, weight: unitToKg(weightDisplay, unit) })
    }

    setError('')
    onSubmit({
      id: initial?.id ?? uid('ex'),
      name: trimmed,
      muscleGroupId: groupId || null,
      sets: parsed,
    })

    if (!initial) {
      setName('')
      setSets(blankSets())
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Exercise name">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Barbell bench press"
            maxLength={60}
            aria-label="Exercise name"
          />
        </Field>
        <Field label="Muscle group">
          <Select value={groupId} onChange={(e) => setGroupId(e.target.value)} aria-label="Muscle group">
            <option value="">No muscle group</option>
            {muscleGroups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div>
        <div className="grid grid-cols-[3.5rem_minmax(0,1fr)_minmax(0,1fr)_2rem] items-center gap-2 pb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Set</span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Reps</span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Weight ({unit})
          </span>
          <span className="sr-only">Remove</span>
        </div>
        <div className="space-y-2">
          {sets.map((set, index) => (
            <div
              key={index}
              className="grid grid-cols-[3.5rem_minmax(0,1fr)_minmax(0,1fr)_2rem] items-center gap-2"
            >
              <span className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Set {index + 1}
              </span>
              <div className="relative">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  value={set.reps}
                  onChange={(e) => updateSet(index, { reps: e.target.value })}
                  aria-label={`Set ${index + 1} reps`}
                  className="h-9 pr-11 text-center font-display text-base font-bold"
                  placeholder="Reps"
                />
                <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  reps
                </span>
              </div>
              <div className="relative">
                <Input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={weightStep(unit)}
                  value={set.weight}
                  onChange={(e) => updateSet(index, { weight: e.target.value })}
                  aria-label={`Set ${index + 1} weight in ${unit}, leave blank for bodyweight`}
                  className="h-9 pr-8 text-center font-display text-base font-bold"
                  placeholder="BW"
                />
                <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {unit}
                </span>
              </div>
              <Btn
                variant="ghost"
                size="iconSm"
                aria-label={`Remove set ${index + 1}`}
                onClick={() => removeSet(index)}
                disabled={sets.length <= 1}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="size-4" aria-hidden="true" />
              </Btn>
            </div>
          ))}
        </div>
        <Btn variant="outline" size="sm" onClick={addSet} className="mt-3">
          <Plus className="size-3.5" aria-hidden="true" />
          Add set
        </Btn>
        <p className="mt-2 text-xs text-muted-foreground">Leave weight blank for bodyweight exercises.</p>
      </div>

      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Btn type="submit">{submitLabel}</Btn>
        {onCancel ? (
          <Btn variant="ghost" onClick={onCancel}>
            Cancel
          </Btn>
        ) : null}
      </div>
    </form>
  )
}

export function ExerciseCard({
  exercise,
  unit,
  muscleGroups,
  onSave,
  onDelete,
  order,
}: {
  exercise: Exercise
  unit: Unit
  muscleGroups: MuscleGroup[]
  onSave: (exercise: Exercise) => void
  onDelete: () => void
  order?: number
}) {
  const [editing, setEditing] = useState(false)
  const group = muscleGroups.find((g) => g.id === exercise.muscleGroupId)

  if (editing) {
    return (
      <Card className="p-4 sm:p-5">
        <ExerciseForm
          initial={exercise}
          unit={unit}
          muscleGroups={muscleGroups}
          submitLabel="Save changes"
          onSubmit={(updated) => {
            onSave(updated)
            setEditing(false)
          }}
          onCancel={() => setEditing(false)}
        />
      </Card>
    )
  }

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {order !== undefined ? (
            <span className="mt-1 font-display text-sm font-bold tabular-nums text-muted-foreground">
              {String(order).padStart(2, '0')}
            </span>
          ) : null}
          <div className="min-w-0">
            <h3 className="text-balance font-display text-xl font-bold uppercase leading-tight tracking-wide text-foreground">
              {exercise.name}
            </h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Chip>{group ? group.name : 'No muscle group'}</Chip>
              <span className="text-xs text-muted-foreground">
                {exercise.sets.length} {exercise.sets.length === 1 ? 'set' : 'sets'}
              </span>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Btn
            variant="ghost"
            size="iconSm"
            aria-label={`Edit ${exercise.name}`}
            onClick={() => setEditing(true)}
            className="text-muted-foreground hover:text-foreground"
          >
            <Pencil className="size-3.5" aria-hidden="true" />
          </Btn>
          <Btn
            variant="ghost"
            size="iconSm"
            aria-label={`Delete ${exercise.name}`}
            onClick={() => {
              if (window.confirm(`Delete "${exercise.name}"?`)) onDelete()
            }}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
          </Btn>
        </div>
      </div>

      <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-muted/30">
        {exercise.sets.map((set, index) => (
          <li key={index} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Set {index + 1}
            </span>
            <span className="tabular-nums text-foreground">
              <span className="font-semibold">{set.reps}</span> reps
              <span className="mx-1.5 text-muted-foreground">×</span>
              {set.weight > 0 ? <span className="font-semibold">{formatWeight(set.weight, unit)}</span> : <span className="font-semibold">Bodyweight</span>}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
