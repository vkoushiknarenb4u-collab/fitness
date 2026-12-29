'use client'

import Link from 'next/link'
import { Award, Dumbbell, Repeat, TrendingUp, Trophy } from 'lucide-react'
import { useApp } from '@/components/app-store'
import { btnClass, Card, Chip, EmptyState, PageHeader, Stat } from '@/components/ui-kit'
import { formatDateShort } from '@/lib/dates'
import { lifetimeStats, personalRecords } from '@/lib/fittrack'
import { formatVolume, formatWeight } from '@/lib/units'
import type { PersonalRecord } from '@/lib/types'

function RecordCard({ record, unit }: { record: PersonalRecord; unit: 'kg' | 'lb' }) {
  const hasWeight = record.bestWeightKg > 0
  return (
    <Card className="flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-balance font-display text-xl font-bold uppercase leading-tight tracking-wide text-foreground">
            {record.name}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {record.groupName ?? 'Unassigned'} · {record.sessions} {record.sessions === 1 ? 'session' : 'sessions'}
          </p>
        </div>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
          <Trophy className="size-4" aria-hidden="true" />
        </span>
      </div>

      <dl className="mt-4 grid flex-1 grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-muted/30 p-3">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Best set</dt>
          <dd className="mt-1 font-display text-2xl font-extrabold leading-none tabular-nums text-foreground">
            {hasWeight ? formatWeight(record.bestWeightKg, unit) : 'Bodyweight'}
          </dd>
          <dd className="mt-1 text-[11px] text-muted-foreground">
            {hasWeight ? `${record.bestWeightReps} reps` : `${record.bestReps} reps`}
          </dd>
        </div>
        <div className="rounded-xl border border-primary/35 bg-primary/[0.07] p-3">
          <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">Est. 1RM</dt>
          <dd className="mt-1 font-display text-2xl font-extrabold leading-none tabular-nums text-foreground">
            {record.bestOneRm > 0 ? formatWeight(record.bestOneRm, unit) : '—'}
          </dd>
          <dd className="mt-1 text-[11px] text-muted-foreground">
            {record.bestOneRm > 0 ? `from ${record.bestOneRmReps} reps` : 'needs weighted sets'}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3 text-[11px] text-muted-foreground">
        <span>Volume {formatVolume(record.totalVolumeKg, unit)}</span>
        <span>Last {formatDateShort(record.lastDate)}</span>
      </div>
    </Card>
  )
}

export default function RecordsPage() {
  const { profile } = useApp()
  if (!profile) return null

  const unit = profile.unit
  const records = personalRecords(profile)
  const stats = lifetimeStats(profile)

  const heaviest = records.reduce<PersonalRecord | null>(
    (best, record) => (record.bestWeightKg > (best?.bestWeightKg ?? 0) ? record : best),
    null,
  )
  const strongest = records[0] && records[0].bestOneRm > 0 ? records[0] : null
  const mostReps = records.reduce<PersonalRecord | null>(
    (best, record) => (record.bestReps > (best?.bestReps ?? 0) ? record : best),
    null,
  )

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Performance"
        title="Personal records"
        description="Every completed set is checked against your history. Here are your best lifts per exercise, ranked by estimated one-rep max."
      >
        <Link href="/workout" className={btnClass('primary', 'md')}>
          <Dumbbell className="size-4" aria-hidden="true" /> Log a workout
        </Link>
      </PageHeader>

      {records.length === 0 ? (
        <Card className="p-5 sm:p-6">
          <EmptyState
            icon={<Trophy aria-hidden="true" />}
            title="No records yet"
            description="Start a workout, tick off a few sets with reps and weight, and your first personal records will appear here."
          >
            <Link href="/workout" className={btnClass('primary', 'md')}>
              Start a workout
            </Link>
            <Link href="/planner" className={btnClass('ghost', 'md')}>
              Open planner
            </Link>
          </EmptyState>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Stat
              label="Heaviest lift"
              value={heaviest && heaviest.bestWeightKg > 0 ? formatWeight(heaviest.bestWeightKg, unit) : '—'}
              icon={<Award aria-hidden="true" />}
              accent
              hint={heaviest && heaviest.bestWeightKg > 0 ? heaviest.name : 'Log a weighted set to set a record.'}
            />
            <Stat
              label="Best est. 1RM"
              value={strongest ? formatWeight(strongest.bestOneRm, unit) : '—'}
              icon={<TrendingUp aria-hidden="true" />}
              hint={strongest ? strongest.name : 'Estimated from your top set.'}
            />
            <Stat
              label="Most reps"
              value={mostReps ? mostReps.bestReps : '—'}
              icon={<Repeat aria-hidden="true" />}
              hint={mostReps ? `On ${mostReps.name}` : 'Reps in a single completed set.'}
            />
            <Stat
              label="Lifetime volume"
              value={formatVolume(stats.volumeKg, unit)}
              icon={<Dumbbell aria-hidden="true" />}
              hint={`${stats.sets} completed sets across ${stats.completed} ${stats.completed === 1 ? 'workout' : 'workouts'}`}
            />
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-bold uppercase tracking-[0.12em] text-foreground">
                Record board
              </h2>
              <span className="text-xs text-muted-foreground">
                {records.length} {records.length === 1 ? 'exercise' : 'exercises'} tracked
              </span>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {records.map((record) => (
                <li key={record.key}>
                  <RecordCard record={record} unit={unit} />
                </li>
              ))}
            </ul>
          </div>

          <Card className="p-5 sm:p-6">
            <h2 className="font-display text-base font-bold uppercase tracking-[0.12em] text-foreground">
              How est. 1RM works
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              Estimated one-rep max uses the Epley formula: weight × (1 + reps ÷ 30). It is a consistent way to compare
              sets across rep ranges — a 60 kg set of 10 and a 70 kg set of 5 can be ranked side by side. Only completed
              sets count, and it is an estimate rather than a tested maximum.
            </p>
          </Card>
        </>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Chip>PR badges appear on sets that beat your history</Chip>
        <Link href="/history" className="text-xs font-semibold text-primary hover:underline">
          View workout history
        </Link>
      </div>
    </div>
  )
}
