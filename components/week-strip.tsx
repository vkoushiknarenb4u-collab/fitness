'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils'
import { formatDateMedium, parseISODate, todayISO } from '@/lib/dates'
import { summarizeWeek } from '@/lib/fittrack'
import { STATUS_LABEL } from '@/components/ui-kit'
import type { DayStat, Profile } from '@/lib/types'

function cellClass(stat: DayStat, isToday: boolean): string {
  const base =
    'flex flex-col items-center rounded-xl border px-1 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40'
  let tone = 'border-border bg-card text-foreground hover:border-foreground/40'
  switch (stat.status) {
    case 'completed':
      tone = 'border-primary bg-primary text-primary-foreground hover:bg-primary/90'
      break
    case 'in-progress':
      tone = 'border-accent bg-accent text-accent-foreground hover:bg-accent/85'
      break
    case 'missed':
      tone = 'border-dashed border-foreground/25 bg-card text-muted-foreground hover:border-foreground/50'
      break
    case 'rest':
    case 'unplanned':
      tone = 'border-transparent bg-muted text-muted-foreground hover:bg-secondary'
      break
    default:
      break
  }
  return cn(base, tone, isToday && 'ring-2 ring-foreground ring-offset-2 ring-offset-background')
}

const SHORT_STATUS: Record<DayStat['status'], string> = {
  completed: 'Done',
  'in-progress': 'Started',
  pending: 'Plan',
  missed: 'Missed',
  rest: 'Rest',
  unplanned: 'Free',
}

export function WeekStrip({ profile, weekStart, today = todayISO() }: { profile: Profile; weekStart: string; today?: string }) {
  const summary = summarizeWeek(profile, weekStart, today)
  return (
    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
      {summary.stats.map((stat) => (
        <Link
          key={stat.date}
          href={`/workout?date=${stat.date}`}
          aria-label={`${formatDateMedium(stat.date)} — ${STATUS_LABEL[stat.status]}`}
          className={cellClass(stat, stat.date === today)}
        >
          <span className="font-display text-[10px] font-bold uppercase leading-none tracking-widest opacity-70">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][stat.weekday]}
          </span>
          <span className="mt-1.5 font-display text-2xl font-extrabold leading-none tabular-nums">
            {parseISODate(stat.date).getDate()}
          </span>
          <span className="mt-1.5 text-[10px] font-medium leading-none opacity-80">{SHORT_STATUS[stat.status]}</span>
        </Link>
      ))}
    </div>
  )
}
