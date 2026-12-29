'use client'

import * as React from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { DayStatus } from '@/lib/types'

/* ---------- surfaces ---------- */

export function Card({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn('rounded-2xl border border-border bg-card text-card-foreground shadow-sm shadow-black/40', className)}
      {...props}
    />
  )
}

export function PageHeader({
  kicker,
  title,
  description,
  children,
}: {
  kicker: string
  title: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.24em] text-primary">
          <span aria-hidden="true" className="inline-block h-1 w-5 rounded-full bg-primary" />
          {kicker}
        </p>
        <h1 className="mt-2 text-balance font-display text-3xl font-extrabold uppercase leading-[0.92] tracking-tight text-foreground sm:text-5xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-2.5 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground sm:mt-3">
            {description}
          </p>
        ) : null}
      </div>
      {children ? <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">{children}</div> : null}
    </header>
  )
}

export function SectionTitle({
  children,
  hint,
  action,
  className,
}: {
  children: React.ReactNode
  hint?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex items-start justify-between gap-3', className)}>
      <div>
        <h2 className="font-display text-base font-bold uppercase tracking-[0.12em] text-foreground">{children}</h2>
        {hint ? <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}

/* ---------- form controls ---------- */

export const inputClass =
  'h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-none outline-none transition placeholder:text-muted-foreground/50 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25 disabled:cursor-not-allowed disabled:opacity-60'

export function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return <input className={cn(inputClass, className)} {...props} />
}

export function Select({ className, children, ...props }: React.ComponentProps<'select'>) {
  return (
    <select className={cn(inputClass, 'cursor-pointer pr-8', className)} {...props}>
      {children}
    </select>
  )
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: React.ReactNode
  htmlFor?: string
  hint?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label
        htmlFor={htmlFor}
        className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
      >
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

/* ---------- buttons ---------- */

type BtnVariant = 'primary' | 'dark' | 'outline' | 'ghost' | 'yellow' | 'danger'
type BtnSize = 'sm' | 'md' | 'lg' | 'icon' | 'iconSm'

const btnBase =
  'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl font-display font-bold uppercase tracking-wider transition-all outline-none focus-visible:ring-2 focus-visible:ring-primary/50 active:translate-y-px disabled:pointer-events-none disabled:opacity-50'

const btnVariants: Record<BtnVariant, string> = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/90',
  dark: 'bg-foreground text-background hover:bg-foreground/90',
  outline: 'border border-border bg-card text-foreground hover:border-primary/60 hover:bg-muted',
  ghost: 'text-foreground hover:bg-muted',
  yellow: 'bg-primary text-primary-foreground hover:bg-primary/90',
  danger: 'bg-destructive/10 text-destructive hover:bg-destructive/20',
}

const btnSizes: Record<BtnSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
  icon: 'size-10',
  iconSm: 'size-8',
}

export function btnClass(variant: BtnVariant = 'primary', size: BtnSize = 'md', className?: string) {
  return cn(btnBase, btnVariants[variant], btnSizes[size], className)
}

export function Btn({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: React.ComponentProps<'button'> & { variant?: BtnVariant; size?: BtnSize }) {
  return <button type={type} className={btnClass(variant, size, className)} {...props} />
}

/* ---------- toggles & checkboxes ---------- */

export function CompleteTick({
  checked,
  onChange,
  label,
  disabled,
  className,
}: {
  checked: boolean
  onChange: () => void
  label: string
  disabled?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-lg border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-40',
        checked
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-input bg-background text-transparent hover:border-primary/60 hover:text-primary/40',
        className,
      )}
    >
      <Check className="size-4" strokeWidth={3} aria-hidden="true" />
    </button>
  )
}

export function Switch({
  checked,
  onChange,
  label,
  hint,
  id,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  hint?: string
  id?: string
}) {
  return (
    <div className="flex items-start gap-3">
      <button
        type="button"
        role="switch"
        id={id}
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
          checked ? 'bg-primary' : 'bg-input',
        )}
      >
        <span
          className={cn(
            'pointer-events-none block size-5 rounded-full shadow-sm transition-transform',
            checked ? 'translate-x-5 bg-primary-foreground' : 'translate-x-0 border border-border bg-background',
          )}
        />
      </button>
      <div className="min-w-0">
        <span className="block text-sm font-semibold leading-6 text-foreground">{label}</span>
        {hint ? <span className="block text-xs leading-relaxed text-muted-foreground">{hint}</span> : null}
      </div>
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  className,
}: {
  value: T
  onChange: (next: T) => void
  options: { value: T; label: React.ReactNode }[]
  ariaLabel: string
  className?: string
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn('inline-flex flex-wrap rounded-xl border border-border bg-card p-1', className)}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            'h-8 rounded-lg px-3 font-display text-xs font-bold uppercase tracking-wider transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
            value === option.value
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

/* ---------- progress & stats ---------- */

export function ProgressBar({
  value,
  tone = 'primary',
  label,
  className,
}: {
  value: number
  tone?: 'primary' | 'yellow' | 'ink'
  label?: string
  className?: string
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)))
  const toneClass = tone === 'yellow' ? 'bg-accent' : tone === 'ink' ? 'bg-foreground' : 'bg-primary'
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      aria-label={label}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-muted', className)}
    >
      <div className={cn('h-full rounded-full transition-[width] duration-500', toneClass)} style={{ width: `${clamped}%` }} />
    </div>
  )
}

export function Stat({
  label,
  value,
  hint,
  icon,
  accent,
  className,
}: {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon?: React.ReactNode
  accent?: boolean
  className?: string
}) {
  return (
    <Card className={cn('p-4 sm:p-5', accent && 'border-primary/40 bg-primary/[0.06]', className)}>
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground sm:text-[11px] sm:tracking-[0.18em]">
          {label}
        </p>
        {icon ? (
          <span
            className={cn(
              'grid size-7 shrink-0 place-items-center rounded-lg sm:size-8 [&_svg]:size-4',
              accent ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
            )}
          >
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mt-2 font-display text-3xl font-extrabold leading-none tracking-tight text-foreground tabular-nums sm:text-4xl">
        {value}
      </p>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </Card>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  children,
  className,
}: {
  icon?: React.ReactNode
  title: string
  description?: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 px-6 py-10 text-center',
        className,
      )}
    >
      {icon ? (
        <div className="mb-3 grid size-11 place-items-center rounded-xl bg-background text-primary [&_svg]:size-5">
          {icon}
        </div>
      ) : null}
      <p className="font-display text-lg font-bold uppercase tracking-wide text-foreground">{title}</p>
      {description ? (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
      {children ? <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{children}</div> : null}
    </div>
  )
}

/* ---------- status ---------- */

export const STATUS_LABEL: Record<DayStatus, string> = {
  completed: 'Completed',
  'in-progress': 'In progress',
  pending: 'Upcoming',
  missed: 'Missed',
  rest: 'Rest day',
  unplanned: 'No plan',
}

export function statusPillClass(status: DayStatus): string {
  switch (status) {
    case 'completed':
      return 'bg-primary text-primary-foreground'
    case 'in-progress':
      return 'bg-accent text-accent-foreground'
    case 'missed':
      return 'bg-destructive/15 text-destructive'
    case 'pending':
      return 'bg-secondary text-foreground'
    default:
      return 'bg-muted text-muted-foreground'
  }
}

export function StatusBadge({ status, className }: { status: DayStatus; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider',
        statusPillClass(status),
        className,
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  )
}

export function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground',
        className,
      )}
    >
      {children}
    </span>
  )
}
