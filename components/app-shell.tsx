'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  ChevronRight,
  Dumbbell,
  History,
  LayoutDashboard,
  LayoutGrid,
  Play,
  Scale,
  Settings,
  Trophy,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { GOAL_LABELS } from '@/lib/fittrack'
import { useApp } from '@/components/app-store'
import { Onboarding } from '@/components/onboarding'

const NAV_GROUPS = [
  {
    label: 'Train',
    items: [
      { href: '/', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/workout', label: 'Start Workout', icon: Play },
      { href: '/planner', label: 'Planner', icon: CalendarDays },
      { href: '/exercises', label: 'Exercises', icon: Dumbbell },
    ],
  },
  {
    label: 'Progress',
    items: [
      { href: '/records', label: 'Records', icon: Trophy },
      { href: '/history', label: 'History', icon: History },
      { href: '/weekly', label: 'Weekly', icon: CalendarCheck },
      { href: '/monthly', label: 'Monthly', icon: CalendarRange },
      { href: '/weight', label: 'Weight', icon: Scale },
    ],
  },
  {
    label: 'System',
    items: [{ href: '/settings', label: 'Settings', icon: Settings }],
  },
]

const MOBILE_LEFT_TABS = [
  { href: '/', label: 'Home', icon: LayoutDashboard },
  { href: '/planner', label: 'Planner', icon: CalendarDays },
]
const MOBILE_RIGHT_TABS = [{ href: '/weekly', label: 'Weekly', icon: CalendarCheck }]
const MOBILE_PRIMARY_HREFS = ['/', '/planner', '/workout', '/weekly']

function isActivePath(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

function MobileTabLink({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string
  label: string
  icon: typeof LayoutDashboard
  active: boolean
}) {
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex h-12 flex-col items-center justify-end gap-1 rounded-xl px-1 pb-1.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring',
        active ? 'text-primary' : 'text-sidebar-foreground/55 hover:text-sidebar-foreground',
      )}
    >
      <Icon className="size-5" strokeWidth={active ? 2.6 : 2} aria-hidden="true" />
      <span className="font-display text-[10px] font-bold uppercase leading-none tracking-wider">{label}</span>
    </Link>
  )
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'B1'
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring rounded-xl">
      <Image
        src="/b1-fitness-logo-512.png"
        alt=""
        width={compact ? 36 : 44}
        height={compact ? 36 : 44}
        priority
        className="shrink-0 rounded-full"
      />
      <span
        className={cn(
          'font-display font-extrabold uppercase leading-none tracking-tight text-sidebar-foreground',
          compact ? 'text-xl' : 'text-2xl',
        )}
      >
        B1 <span className="text-primary">Fitness</span>
      </span>
    </Link>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { hydrated, profile } = useApp()
  const pathname = usePathname()
  const [moreOpen, setMoreOpen] = useState(false)
  const closeMoreRef = useRef<HTMLButtonElement>(null)
  const moreButtonRef = useRef<HTMLButtonElement>(null)
  const moreDialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMoreOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!moreOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreOpen(false)
        return
      }
      if (event.key !== 'Tab') return
      const container = moreDialogRef.current
      if (!container) return
      const focusable = container.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    closeMoreRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
      moreButtonRef.current?.focus()
    }
  }, [moreOpen])

  if (!hydrated) {
    return (
      <div className="grid min-h-dvh place-items-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Image
            src="/b1-fitness-logo-512.png"
            alt="B1 Fitness"
            width={56}
            height={56}
            priority
            className="size-14 animate-pulse rounded-full"
          />
          <p className="font-display text-sm font-bold uppercase tracking-[0.3em] text-muted-foreground">Loading…</p>
          <span aria-hidden="true" className="hazard-stripes h-1.5 w-28 rounded-full opacity-80" />
        </div>
      </div>
    )
  }

  if (!profile) return <Onboarding />

  const initials = initialsFor(profile.name)
  const moreActive = !MOBILE_PRIMARY_HREFS.some((href) => isActivePath(pathname, href))

  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex">
        <div aria-hidden="true" className="hazard-stripes h-1.5 w-full shrink-0" />
        <div className="shrink-0 px-5 pb-5 pt-6">
          <Brand />
          <p className="mt-2.5 pl-0.5 font-display text-[10px] font-semibold uppercase tracking-[0.26em] text-sidebar-foreground/45">
            Plan. Lift. Repeat.
          </p>
        </div>

        <nav aria-label="Primary" className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 pb-1.5 font-display text-[10px] font-bold uppercase tracking-[0.24em] text-sidebar-foreground/35">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isActivePath(pathname, item.href)
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 font-display text-[15px] font-bold uppercase tracking-wider transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
                        active
                          ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-[0_12px_30px_-14px_var(--primary)]'
                          : 'text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                      )}
                    >
                      <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-sidebar-border p-4">
          <Link
            href="/settings"
            className="group flex items-center gap-3 rounded-xl border border-sidebar-border bg-sidebar-accent p-3 transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary font-display text-sm font-extrabold text-primary-foreground">
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-sidebar-foreground/45">
                Profile
              </span>
              <span className="block truncate font-display text-base font-bold uppercase leading-tight tracking-wide text-sidebar-foreground">
                {profile.name}
              </span>
              <span className="block truncate text-xs text-sidebar-foreground/55">{GOAL_LABELS[profile.goal]}</span>
            </span>
            <ChevronRight
              className="size-4 shrink-0 text-sidebar-foreground/40 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur-md lg:hidden">
          <div aria-hidden="true" className="hazard-stripes h-1 w-full" />
          <div className="flex items-center justify-between gap-3 px-4 py-2.5">
            <Brand compact />
            <Link
              href="/settings"
              aria-label={`Open settings for ${profile.name}`}
              className="flex max-w-[52%] items-center gap-2 rounded-full border border-sidebar-border bg-sidebar-accent py-1 pl-1 pr-3 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring"
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary font-display text-[10px] font-extrabold text-primary-foreground">
                {initials}
              </span>
              <span className="truncate text-xs font-semibold text-sidebar-foreground">{profile.name}</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-6 sm:px-6 lg:px-10 lg:pb-9 lg:pt-9">
          {children}
        </main>

        <nav
          aria-label="Primary"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-sidebar-border bg-sidebar/95 text-sidebar-foreground backdrop-blur-md lg:hidden"
        >
          <div aria-hidden="true" className="hazard-stripes h-1 w-full" />
          <div className="grid grid-cols-5 items-end gap-1 px-2 pb-[calc(env(safe-area-inset-bottom)+0.4rem)] pt-1.5">
            {MOBILE_LEFT_TABS.map((tab) => (
              <MobileTabLink key={tab.href} {...tab} active={isActivePath(pathname, tab.href)} />
            ))}

            <Link
              href="/workout"
              aria-current={isActivePath(pathname, '/workout') ? 'page' : undefined}
              aria-label="Start workout"
              className="group relative flex h-12 flex-col items-center justify-end gap-1 rounded-2xl pb-1.5 outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            >
              <span
                className={cn(
                  'absolute bottom-5 grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-[0_16px_30px_-10px_var(--primary)] transition-transform group-active:translate-y-0.5',
                  isActivePath(pathname, '/workout') && 'ring-2 ring-primary ring-offset-2 ring-offset-sidebar',
                )}
              >
                <Play className="size-5" fill="currentColor" strokeWidth={0} aria-hidden="true" />
              </span>
              <span className="font-display text-[10px] font-bold uppercase leading-none tracking-wider text-primary">
                Start
              </span>
            </Link>

            {MOBILE_RIGHT_TABS.map((tab) => (
              <MobileTabLink key={tab.href} {...tab} active={isActivePath(pathname, tab.href)} />
            ))}

            <button
              ref={moreButtonRef}
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              className={cn(
                'flex h-12 flex-col items-center justify-end gap-1 rounded-xl px-1 pb-1.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring',
                moreActive ? 'text-primary' : 'text-sidebar-foreground/55 hover:text-sidebar-foreground',
              )}
            >
              <LayoutGrid className="size-5" strokeWidth={moreActive ? 2.6 : 2} aria-hidden="true" />
              <span className="font-display text-[10px] font-bold uppercase leading-none tracking-wider">More</span>
            </button>
          </div>
        </nav>

        {moreOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMoreOpen(false)}
              className="absolute inset-0 size-full cursor-default bg-background/80 backdrop-blur-sm"
            />
            <div
              ref={moreDialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="All sections"
              className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl border-t border-sidebar-border bg-sidebar pb-[calc(env(safe-area-inset-bottom)+1.25rem)] text-sidebar-foreground shadow-[0_-24px_60px_-20px_rgba(0,0,0,0.9)]"
            >
              <div aria-hidden="true" className="hazard-stripes h-1 w-full" />
              <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-4">
                <div>
                  <p className="font-display text-xs font-bold uppercase tracking-[0.24em] text-primary">Menu</p>
                  <p className="mt-1 font-display text-2xl font-extrabold uppercase leading-none tracking-tight">
                    All sections
                  </p>
                </div>
                <button
                  ref={closeMoreRef}
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  aria-label="Close menu"
                  className="grid size-10 shrink-0 place-items-center rounded-full border border-sidebar-border bg-sidebar-accent text-sidebar-foreground outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-sidebar-ring"
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              </div>

              <nav aria-label="All sections" className="space-y-5 px-5 pb-2 pt-3">
                {NAV_GROUPS.map((group) => (
                  <div key={group.label}>
                    <p className="pb-2 font-display text-[10px] font-bold uppercase tracking-[0.24em] text-sidebar-foreground/35">
                      {group.label}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {group.items.map((item) => {
                        const active = isActivePath(pathname, item.href)
                        const Icon = item.icon
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMoreOpen(false)}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                              'flex items-center gap-2.5 rounded-xl border px-3 py-3 font-display text-sm font-bold uppercase tracking-wider outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring',
                              active
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-sidebar-border bg-sidebar-accent text-sidebar-foreground/75 hover:text-sidebar-foreground',
                            )}
                          >
                            <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                            <span className="truncate">{item.label}</span>
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </nav>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
