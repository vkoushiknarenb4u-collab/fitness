'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { GOAL_LABELS, GOAL_OPTIONS } from '@/lib/fittrack'
import { convertWeightString, formatNumber, kgToUnit, unitToKg, weightStep } from '@/lib/units'
import type { Goal, ProfileInput, Unit } from '@/lib/types'
import { Btn, Field, Input, Select } from '@/components/ui-kit'

export interface ProfileFormValues {
  name: string
  age: string
  heightCm: string
  weight: string
  targetWeight: string
  goal: Goal
  unit: Unit
}

export function emptyProfileForm(): ProfileFormValues {
  return { name: '', age: '', heightCm: '', weight: '', targetWeight: '', goal: 'build-muscle', unit: 'kg' }
}

export function profileToFormValues(profile: {
  name: string
  age: number | null
  heightCm: number | null
  weightKg: number | null
  targetWeightKg: number | null
  goal: Goal
  unit: Unit
}): ProfileFormValues {
  return {
    name: profile.name ?? '',
    age: profile.age !== null && profile.age !== undefined ? String(profile.age) : '',
    heightCm: profile.heightCm !== null && profile.heightCm !== undefined ? String(profile.heightCm) : '',
    weight: profile.weightKg !== null ? formatNumber(kgToUnit(profile.weightKg, profile.unit), 1) : '',
    targetWeight:
      profile.targetWeightKg !== null ? formatNumber(kgToUnit(profile.targetWeightKg, profile.unit), 1) : '',
    goal: profile.goal,
    unit: profile.unit,
  }
}

export function parseProfileForm(values: ProfileFormValues): { input: ProfileInput } | { error: string } {
  const name = values.name.trim()
  if (!name) return { error: 'Enter your name to continue.' }

  const parse = (raw: string) => (raw.trim() === '' ? null : Number(raw.trim()))

  const age = parse(values.age)
  if (age !== null && (!Number.isFinite(age) || age < 5 || age > 120)) {
    return { error: 'Age should be between 5 and 120.' }
  }

  const heightCm = parse(values.heightCm)
  if (heightCm !== null && (!Number.isFinite(heightCm) || heightCm < 50 || heightCm > 260)) {
    return { error: 'Height should be between 50 and 260 cm.' }
  }

  const weight = parse(values.weight)
  if (weight !== null && (!Number.isFinite(weight) || weight <= 0 || weight > 1200)) {
    return { error: `Weight should be a positive number in ${values.unit}.` }
  }

  const target = parse(values.targetWeight)
  if (target !== null && (!Number.isFinite(target) || target <= 0 || target > 1200)) {
    return { error: `Target weight should be a positive number in ${values.unit}.` }
  }

  return {
    input: {
      name,
      age: age !== null ? Math.round(age) : null,
      heightCm: heightCm !== null ? Math.round(heightCm) : null,
      weightKg: weight !== null ? unitToKg(weight, values.unit) : null,
      targetWeightKg: target !== null ? unitToKg(target, values.unit) : null,
      goal: values.goal,
      unit: values.unit,
    },
  }
}

export function ProfileForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
  submitClassName,
}: {
  initial: ProfileFormValues
  submitLabel: string
  onSubmit: (input: ProfileInput) => void
  onCancel?: () => void
  submitClassName?: string
}) {
  const [values, setValues] = React.useState<ProfileFormValues>(initial)
  const [error, setError] = React.useState('')
  const idPrefix = React.useId()
  const fieldId = (name: string) => `${idPrefix}-${name}`

  const update = (patch: Partial<ProfileFormValues>) => setValues((prev) => ({ ...prev, ...patch }))

  const changeUnit = (next: Unit) => {
    setValues((prev) => {
      if (prev.unit === next) return prev
      return {
        ...prev,
        unit: next,
        weight: convertWeightString(prev.weight, prev.unit, next),
        targetWeight: convertWeightString(prev.targetWeight, prev.unit, next),
      }
    })
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsed = parseProfileForm(values)
    if ('error' in parsed) {
      setError(parsed.error)
      return
    }
    setError('')
    onSubmit(parsed.input)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor={fieldId('name')}>
          <Input
            id={fieldId('name')}
            value={values.name}
            onChange={(e) => update({ name: e.target.value })}
            placeholder="e.g. Alex"
            autoComplete="name"
            maxLength={40}
          />
        </Field>

        <Field label="Fitness goal" htmlFor={fieldId('goal')}>
          <Select id={fieldId('goal')} value={values.goal} onChange={(e) => update({ goal: e.target.value as Goal })}>
            {GOAL_OPTIONS.map((goal) => (
              <option key={goal} value={goal}>
                {GOAL_LABELS[goal]}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Age" htmlFor={fieldId('age')}>
          <Input
            id={fieldId('age')}
            type="number"
            inputMode="numeric"
            min={5}
            max={120}
            step={1}
            value={values.age}
            onChange={(e) => update({ age: e.target.value })}
            placeholder="Years"
          />
        </Field>

        <Field label="Height (cm)" htmlFor={fieldId('height')}>
          <Input
            id={fieldId('height')}
            type="number"
            inputMode="decimal"
            min={50}
            max={260}
            step={1}
            value={values.heightCm}
            onChange={(e) => update({ heightCm: e.target.value })}
            placeholder="Centimetres"
          />
        </Field>

        <Field label={`Weight (${values.unit})`} htmlFor={fieldId('weight')}>
          <Input
            id={fieldId('weight')}
            type="number"
            inputMode="decimal"
            min={0}
            step={weightStep(values.unit)}
            value={values.weight}
            onChange={(e) => update({ weight: e.target.value })}
            placeholder={`Current weight in ${values.unit}`}
          />
        </Field>

        <Field label={`Target weight (${values.unit})`} htmlFor={fieldId('target')}>
          <Input
            id={fieldId('target')}
            type="number"
            inputMode="decimal"
            min={0}
            step={weightStep(values.unit)}
            value={values.targetWeight}
            onChange={(e) => update({ targetWeight: e.target.value })}
            placeholder={`Goal weight in ${values.unit}`}
          />
        </Field>
      </div>

      <div>
        <span id={fieldId('units-label')} className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Units
        </span>
        <div
          role="group"
          aria-labelledby={fieldId('units-label')}
          className="mt-1.5 inline-flex rounded-xl border border-input bg-background p-1"
        >
          {(['kg', 'lb'] as Unit[]).map((unit) => (
            <button
              key={unit}
              type="button"
              aria-pressed={values.unit === unit}
              onClick={() => changeUnit(unit)}
              className={cn(
                'h-8 rounded-lg px-4 font-display text-xs font-bold uppercase tracking-wider transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
                values.unit === unit
                  ? 'bg-foreground text-background'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {unit === 'kg' ? 'Kilograms' : 'Pounds'}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">Used for every weight you plan and log.</p>
      </div>

      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Btn type="submit" size="lg" className={submitClassName}>
          {submitLabel}
        </Btn>
        {onCancel ? (
          <Btn variant="ghost" size="lg" onClick={onCancel}>
            Cancel
          </Btn>
        ) : null}
      </div>
    </form>
  )
}
