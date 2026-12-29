'use client'

import { CalendarCheck, Crown, Dumbbell, Flame, Scale, Target, Trophy, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ProgressBar } from '@/components/ui-kit'
import { formatCompactNumber } from '@/lib/units'
import type { Achievement, AchievementIcon } from '@/lib/types'

const ICONS: Record<AchievementIcon, typeof Flame> = {
  flame: Flame,
  dumbbell: Dumbbell,
  trophy: Trophy,
  scale: Scale,
  target: Target,
  calendar: CalendarCheck,
  zap: Zap,
  crown: Crown,
}

function valueLabel(achievement: Achievement): string {
  if (achievement.unit === 'kg') {
    return `${formatCompactNumber(achievement.current)} / ${formatCompactNumber(achievement.target)} kg`
  }
  return `${achievement.current} / ${achievement.target} ${achievement.unit}`
}

export function AchievementGrid({
  achievements,
  className,
  limit,
}: {
  achievements: Achievement[]
  className?: string
  limit?: number
}) {
  const ordered = [...achievements].sort(
    (a, b) => Number(b.unlocked) - Number(a.unlocked) || b.current / b.target - a.current / a.target,
  )
  const list = limit ? ordered.slice(0, limit) : ordered

  return (
    <ul className={cn('grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3', className)}>
      {list.map((achievement) => {
        const Icon = ICONS[achievement.icon] ?? Trophy
        return (
          <li
            key={achievement.id}
            className={cn(
              'rounded-xl border p-3',
              achievement.unlocked ? 'border-primary/45 bg-primary/[0.07]' : 'border-border bg-muted/20',
            )}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  'grid size-8 shrink-0 place-items-center rounded-lg',
                  achievement.unlocked ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold uppercase tracking-wide text-foreground">
                  {achievement.title}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">{achievement.description}</p>
              </div>
            </div>
            <div className="mt-2.5">
              {achievement.unlocked ? (
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">Unlocked</p>
              ) : (
                <>
                  <ProgressBar
                    value={(achievement.current / achievement.target) * 100}
                    tone="yellow"
                    className="h-1.5"
                    label={`${achievement.title} progress`}
                  />
                  <p className="mt-1 text-[10px] tabular-nums text-muted-foreground">{valueLabel(achievement)}</p>
                </>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
