'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { formatDateMedium, monthShort, parseISODate } from '@/lib/dates'
import { formatNumber, formatWeight, kgToUnit } from '@/lib/units'
import type { Unit, WeightEntry } from '@/lib/types'

/* ---------- vertical bar chart (HTML/CSS for crisp labels) ---------- */

export type BarTone = 'primary' | 'yellow' | 'ink' | 'muted'

export interface BarDatum {
  label: string
  value: number
  tone?: BarTone
  srLabel?: string
}

const BAR_TONES: Record<BarTone, string> = {
  primary: 'bg-primary',
  yellow: 'bg-accent',
  ink: 'bg-foreground',
  muted: 'bg-border',
}

export function BarChart({
  data,
  max = 100,
  valueSuffix = '%',
  title,
  height = 176,
  className,
  formatValue,
}: {
  data: BarDatum[]
  max?: number
  valueSuffix?: string
  title: string
  height?: number
  className?: string
  formatValue?: (value: number) => string
}) {
  return (
    <div className={className}>
      <div className="relative" style={{ height }} role="group" aria-label={title}>
        <div className="absolute inset-x-0 bottom-0 top-6">
          {[0, 50, 100].map((tick) => (
            <div
              key={tick}
              aria-hidden="true"
              className="absolute inset-x-0 border-t border-dashed border-border"
              style={{ bottom: `${tick}%` }}
            />
          ))}
          <div className="absolute inset-0 flex items-end gap-1.5 sm:gap-2">
            {data.map((bar, index) => {
              const pct = Math.max(0, Math.min(100, (bar.value / max) * 100))
              const rounded = Math.round(bar.value)
              const displayValue = formatValue ? formatValue(bar.value) : `${rounded}${valueSuffix}`
              return (
                <div
                  key={`${bar.label}-${index}`}
                  className="relative flex h-full flex-1 items-end justify-center"
                  role="img"
                  aria-label={bar.srLabel ?? `${bar.label}: ${displayValue}`}
                >
                  {bar.value > 0 ? (
                    <span
                      aria-hidden="true"
                      className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-display text-xs font-bold tabular-nums text-foreground/70"
                      style={{ bottom: `calc(${pct}% + 4px)` }}
                    >
                      {displayValue}
                    </span>
                  ) : null}
                  <div
                    aria-hidden="true"
                    className={cn(
                      'w-full max-w-12 rounded-t-md transition-[height] duration-500',
                      bar.value > 0 ? BAR_TONES[bar.tone ?? 'primary'] : 'bg-border',
                    )}
                    style={{ height: bar.value > 0 ? `${pct}%` : '2px' }}
                  />
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <div className="mt-2 flex gap-1.5 sm:gap-2" aria-hidden="true">
        {data.map((bar, index) => (
          <div
            key={`${bar.label}-label-${index}`}
            className="flex-1 truncate text-center text-[11px] font-medium leading-tight text-muted-foreground"
          >
            {bar.label}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- radial progress ---------- */

export function ProgressRing({
  value,
  size = 148,
  stroke = 12,
  label,
  children,
}: {
  value: number
  size?: number
  stroke?: number
  label?: string
  children?: React.ReactNode
}) {
  const clamped = Math.max(0, Math.min(100, value))
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - clamped / 100)
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={label ?? `${clamped}% complete`}
        className="-rotate-90"
      >
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="stroke-primary transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

/* ---------- body weight line chart ---------- */

export function WeightChart({
  entries,
  targetKg,
  unit,
  className,
}: {
  entries: WeightEntry[]
  targetKg: number | null
  unit: Unit
  className?: string
}) {
  const sorted = React.useMemo(
    () => [...entries].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)),
    [entries],
  )

  if (sorted.length === 0) return null

  const values = sorted.map((e) => e.weightKg)
  const domainSource = targetKg !== null ? [...values, targetKg] : values
  let min = Math.min(...domainSource)
  let max = Math.max(...domainSource)
  if (min === max) {
    min -= 1
    max += 1
  }
  const padding = (max - min) * 0.14
  min -= padding
  max += padding

  const n = sorted.length
  const topPct = (kg: number) => ((max - kg) / (max - min)) * 100
  const leftPct = (index: number) => (n === 1 ? 50 : 2 + (index / (n - 1)) * 96)

  const points = sorted.map((entry, index) => ({
    entry,
    x: leftPct(index),
    y: topPct(entry.weightKg),
  }))

  const ticks = [max, (max + min) / 2, min]
  const polyline = points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')
  const area = `${points[0].x.toFixed(2)},100 ${polyline} ${points[n - 1].x.toFixed(2)},100`
  const first = sorted[0]
  const last = sorted[n - 1]
  const ariaLabel = `Body weight chart from ${formatDateMedium(first.date)} at ${formatWeight(first.weightKg, unit)} to ${formatDateMedium(last.date)} at ${formatWeight(last.weightKg, unit)}${
    targetKg !== null ? `, target ${formatWeight(targetKg, unit)}` : ''
  }`

  const xLabel = (iso: string) => {
    const d = parseISODate(iso)
    return `${monthShort(d.getMonth())} ${d.getDate()}${n > 1 && parseISODate(first.date).getFullYear() !== parseISODate(last.date).getFullYear() ? `, ${String(d.getFullYear()).slice(2)}` : ''}`
  }

  return (
    <div className={className}>
      <div className="flex gap-2" role="img" aria-label={ariaLabel}>
        <div className="relative h-56 w-12 shrink-0 sm:w-14" aria-hidden="true">
          {ticks.map((tick, index) => (
            <span
              key={index}
              className="absolute right-0 -translate-y-1/2 text-[10px] font-medium tabular-nums text-muted-foreground"
              style={{ top: `${(index / (ticks.length - 1)) * 100}%` }}
            >
              {formatNumber(kgToUnit(tick, unit), 1)}
            </span>
          ))}
        </div>
        <div className="relative h-56 flex-1">
          <div className="absolute inset-0" aria-hidden="true">
            {[0, 50, 100].map((tick) => (
              <div key={tick} className="absolute inset-x-0 border-t border-dashed border-border" style={{ top: `${tick}%` }} />
            ))}
            {n > 1 ? (
              <svg
                className="absolute inset-0 h-full w-full overflow-visible"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <polygon points={area} className="fill-primary" fillOpacity={0.08} />
                <polyline
                  points={polyline}
                  fill="none"
                  className="stroke-primary"
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            ) : null}
            {targetKg !== null ? (
              <>
                <div
                  className="absolute inset-x-0 border-t-2 border-dashed border-foreground/35"
                  style={{ top: `${topPct(targetKg)}%` }}
                />
                <span
                  className="absolute right-0 -translate-y-full whitespace-nowrap pb-0.5 text-[10px] font-semibold uppercase tracking-wide text-foreground/60"
                  style={{ top: `${topPct(targetKg)}%` }}
                >
                  Target {formatWeight(targetKg, unit)}
                </span>
              </>
            ) : null}
            {points.map((point) => (
              <span
                key={point.entry.id}
                title={`${formatDateMedium(point.entry.date)} · ${formatWeight(point.entry.weightKg, unit)}`}
                className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-background"
                style={{ left: `${point.x}%`, top: `${point.y}%` }}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="relative ml-14 mt-1.5 h-4 text-[10px] font-medium text-muted-foreground sm:ml-16" aria-hidden="true">
        <span className="absolute left-0">{xLabel(first.date)}</span>
        {n > 1 ? (
          <>
            {n > 2 ? (
              <span className="absolute left-1/2 -translate-x-1/2">{xLabel(sorted[Math.floor((n - 1) / 2)].date)}</span>
            ) : null}
            <span className="absolute right-0">{xLabel(last.date)}</span>
          </>
        ) : null}
      </div>
    </div>
  )
}
