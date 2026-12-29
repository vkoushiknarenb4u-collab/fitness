'use client'

import { useState } from 'react'
import { Pencil, Scale, Trash2 } from 'lucide-react'
import { useApp } from '@/components/app-store'
import { WeightChart } from '@/components/charts'
import { Btn, Card, EmptyState, Field, Input, PageHeader, SectionTitle, Stat } from '@/components/ui-kit'
import { formatDateMedium, formatDateShort, isValidISODate, todayISO, weekdayShort, weekdayIndex } from '@/lib/dates'
import { GOAL_LABELS, currentWeightKg, sortWeights, weightSummary } from '@/lib/fittrack'
import { formatNumber, formatSignedWeight, formatWeight, kgToUnit, unitToKg, weightStep } from '@/lib/units'
import type { Unit, WeightEntry } from '@/lib/types'

function WeightRow({
  entry,
  older,
  unit,
  onSave,
  onDelete,
}: {
  entry: WeightEntry
  older: WeightEntry | undefined
  unit: Unit
  onSave: (id: string, date: string, weightKg: number) => void
  onDelete: (id: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [editDate, setEditDate] = useState(entry.date)
  const [editWeight, setEditWeight] = useState(formatNumber(kgToUnit(entry.weightKg, unit), 1))
  const [error, setError] = useState('')
  const delta = older ? entry.weightKg - older.weightKg : null

  const resetEdit = () => {
    setEditDate(entry.date)
    setEditWeight(formatNumber(kgToUnit(entry.weightKg, unit), 1))
    setError('')
  }

  if (editing) {
    return (
      <li className="py-3">
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (!isValidISODate(editDate)) {
              setError('Pick a valid date.')
              return
            }
            const value = Number(editWeight)
            if (editWeight.trim() === '' || !Number.isFinite(value) || value <= 0 || value > 1200) {
              setError(`Enter a valid weight in ${unit}.`)
              return
            }
            onSave(entry.id, editDate, unitToKg(value, unit))
            setEditing(false)
            setError('')
          }}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <Field label="Date" htmlFor={`edit-date-${entry.id}`} className="sm:w-44">
            <Input
              id={`edit-date-${entry.id}`}
              type="date"
              value={editDate}
              onChange={(e) => setEditDate(e.target.value)}
            />
          </Field>
          <Field label={`Weight (${unit})`} htmlFor={`edit-weight-${entry.id}`} className="sm:w-40">
            <Input
              id={`edit-weight-${entry.id}`}
              type="number"
              inputMode="decimal"
              min={0}
              step={weightStep(unit)}
              value={editWeight}
              onChange={(e) => setEditWeight(e.target.value)}
            />
          </Field>
          <div className="flex gap-2 pb-0.5">
            <Btn type="submit">Save</Btn>
            <Btn
              variant="ghost"
              onClick={() => {
                setEditing(false)
                resetEdit()
              }}
            >
              Cancel
            </Btn>
          </div>
          {error ? (
            <p role="alert" className="w-full text-sm font-medium text-destructive">
              {error}
            </p>
          ) : null}
        </form>
      </li>
    )
  }

  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">
          {weekdayShort(weekdayIndex(entry.date))}, {formatDateMedium(entry.date)}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {delta === null ? 'First weigh-in' : `${formatSignedWeight(delta, unit)} vs previous entry`}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <span className="font-display text-lg font-bold tabular-nums text-foreground">
          {formatWeight(entry.weightKg, unit)}
        </span>
        <Btn
          variant="ghost"
          size="iconSm"
          aria-label={`Edit weigh-in from ${formatDateMedium(entry.date)}`}
          onClick={() => {
            resetEdit()
            setEditing(true)
          }}
          className="text-muted-foreground hover:text-foreground"
        >
          <Pencil className="size-3.5" aria-hidden="true" />
        </Btn>
        <Btn
          variant="ghost"
          size="iconSm"
          aria-label={`Delete weigh-in from ${formatDateMedium(entry.date)}`}
          onClick={() => {
            if (window.confirm(`Delete the weigh-in from ${formatDateMedium(entry.date)}?`)) onDelete(entry.id)
          }}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </Btn>
      </div>
    </li>
  )
}

export default function WeightPage() {
  const { profile, addWeight, updateWeight, deleteWeight, updateProfile } = useApp()
  const today = todayISO()
  const [date, setDate] = useState(today)
  const [weightInput, setWeightInput] = useState('')
  const [formError, setFormError] = useState('')
  const [targetInput, setTargetInput] = useState(() =>
    profile && profile.targetWeightKg !== null
      ? formatNumber(kgToUnit(profile.targetWeightKg, profile.unit), 1)
      : '',
  )
  const [targetError, setTargetError] = useState('')
  const [targetMessage, setTargetMessage] = useState('')

  if (!profile) return null

  const unit = profile.unit
  const sorted = sortWeights(profile.weights)
  const newestFirst = [...sorted].reverse()
  const current = currentWeightKg(profile)
  const target = profile.targetWeightKg
  const summary = weightSummary(profile.weights)
  const existingForDate = profile.weights.find((w) => w.date === date)

  let toTargetValue = '—'
  let toTargetHint = 'Add a target weight to see how far you have to go.'
  if (current !== null && target !== null) {
    const diff = current - target
    toTargetValue = `${formatNumber(kgToUnit(Math.abs(diff), unit), 1)} ${unit}`
    if (Math.abs(diff) < 0.05) toTargetHint = 'You are right on your target weight.'
    else toTargetHint = diff > 0 ? 'To lose to reach your target weight.' : 'To gain to reach your target weight.'
  }

  const handleAdd = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!isValidISODate(date)) {
      setFormError('Pick a valid date.')
      return
    }
    const raw = weightInput.trim()
    const value = raw === '' ? NaN : Number(raw)
    if (!Number.isFinite(value) || value <= 0 || value > 1200) {
      setFormError(`Enter a valid weight in ${unit}.`)
      return
    }
    addWeight(date, unitToKg(value, unit))
    setWeightInput('')
    setFormError('')
  }

  const handleTargetSave = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const raw = targetInput.trim()
    if (raw === '') {
      updateProfile({ targetWeightKg: null })
      setTargetError('')
      setTargetMessage('Target cleared.')
      return
    }
    const value = Number(raw)
    if (!Number.isFinite(value) || value <= 0 || value > 1200) {
      setTargetError(`Enter a valid target weight in ${unit}.`)
      setTargetMessage('')
      return
    }
    updateProfile({ targetWeightKg: unitToKg(value, unit) })
    setTargetError('')
    setTargetMessage('Target updated.')
  }

  const handleRowSave = (id: string, nextDate: string, weightKg: number) => {
    const clash = profile.weights.find((w) => w.date === nextDate && w.id !== id)
    if (
      clash &&
      !window.confirm(
        `There is already a weigh-in on ${formatDateMedium(nextDate)} (${formatWeight(clash.weightKg, unit)}). Replace it with this one?`,
      )
    ) {
      return
    }
    updateWeight(id, nextDate, weightKg)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Weight Tracker"
        title="Body weight"
        description="Record a weigh-in whenever you step on the scale, set a target weight and watch the trend against your goal."
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat
          label="Current weight"
          value={current !== null ? formatWeight(current, unit) : '—'}
          hint={
            sorted.length > 0
              ? `Latest weigh-in ${formatDateShort(sorted[sorted.length - 1].date)}`
              : 'Log your first weigh-in below.'
          }
        />
        <Stat
          label="Target weight"
          value={target !== null ? formatWeight(target, unit) : '—'}
          hint={target !== null ? `Goal: ${GOAL_LABELS[profile.goal]}` : 'Set one in the target card below.'}
        />
        <Stat label="To target" value={toTargetValue} hint={toTargetHint} />
        <Stat
          label="Total change"
          value={summary ? formatSignedWeight(summary.changeKg, unit) : '—'}
          hint={
            summary
              ? `${summary.count} ${summary.count === 1 ? 'weigh-in' : 'weigh-ins'} since ${formatDateShort(summary.first.date)}`
              : 'Track a few weigh-ins to see the trend.'
          }
        />
      </div>

      <Card className="p-5 sm:p-6">
        <SectionTitle
          hint="Every logged weigh-in is plotted in order. Your target weight appears as a dashed line when set."
          action={
            target !== null ? (
              <span className="hidden text-xs font-medium text-muted-foreground sm:block">
                Target {formatWeight(target, unit)}
              </span>
            ) : null
          }
        >
          Weight history
        </SectionTitle>
        {sorted.length > 0 ? (
          <WeightChart entries={sorted} targetKg={target} unit={unit} className="mt-5" />
        ) : (
          <EmptyState
            className="mt-4"
            icon={<Scale aria-hidden="true" />}
            title="No weigh-ins yet"
            description="Log your first weight with the form below — the chart and trends build automatically."
          />
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <SectionTitle hint="One entry per day — saving on a date that already has a weigh-in updates that entry.">
            Log a weigh-in
          </SectionTitle>
          <form onSubmit={handleAdd} noValidate className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date" htmlFor="weighin-date">
                <Input id="weighin-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </Field>
              <Field label={`Weight (${unit})`} htmlFor="weighin-weight">
                <Input
                  id="weighin-weight"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step={weightStep(unit)}
                  value={weightInput}
                  onChange={(e) => {
                    setWeightInput(e.target.value)
                    if (formError) setFormError('')
                  }}
                  placeholder={`e.g. ${unit === 'kg' ? '72.5' : '160'}`}
                />
              </Field>
            </div>
            {existingForDate ? (
              <p className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs leading-relaxed text-foreground">
                {formatDateMedium(date)} already has a weigh-in of {formatWeight(existingForDate.weightKg, unit)} —
                saving will replace it.
              </p>
            ) : null}
            {formError ? (
              <p role="alert" className="text-sm font-medium text-destructive">
                {formError}
              </p>
            ) : null}
            <Btn type="submit" size="lg">
              {existingForDate ? 'Update weigh-in' : 'Save weigh-in'}
            </Btn>
          </form>
        </Card>

        <Card className="p-5 sm:p-6">
          <SectionTitle hint="The target shows on your chart and dashboard. Leave it blank to clear it.">
            Target weight
          </SectionTitle>
          <form onSubmit={handleTargetSave} noValidate className="mt-4 space-y-4">
            <Field label={`Target weight (${unit})`} htmlFor="target-weight">
              <Input
                id="target-weight"
                type="number"
                inputMode="decimal"
                min={0}
                step={weightStep(unit)}
                value={targetInput}
                onChange={(e) => {
                  setTargetInput(e.target.value)
                  setTargetMessage('')
                  if (targetError) setTargetError('')
                }}
                placeholder={`Goal weight in ${unit}`}
              />
            </Field>
            {targetError ? (
              <p role="alert" className="text-sm font-medium text-destructive">
                {targetError}
              </p>
            ) : null}
            {targetMessage ? (
              <p role="status" className="text-sm font-medium text-primary">
                {targetMessage}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <Btn type="submit" size="lg">
                Save target
              </Btn>
              <span className="text-xs text-muted-foreground">Fitness goal: {GOAL_LABELS[profile.goal]}</span>
            </div>
          </form>
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <SectionTitle hint="Newest first. Edit a date or weight, or delete entries you no longer need.">
          History
        </SectionTitle>
        {newestFirst.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">Nothing logged yet — your entries will appear here.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {newestFirst.map((entry) => {
              const chronologicalIndex = sorted.findIndex((w) => w.id === entry.id)
              const older = chronologicalIndex > 0 ? sorted[chronologicalIndex - 1] : undefined
              return (
                <WeightRow
                  key={entry.id}
                  entry={entry}
                  older={older}
                  unit={unit}
                  onSave={handleRowSave}
                  onDelete={deleteWeight}
                />
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}
