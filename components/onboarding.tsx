'use client'

import { Check, Timer, Trophy, TrendingUp } from 'lucide-react'
import { useApp } from '@/components/app-store'
import { ProfileForm, emptyProfileForm } from '@/components/profile-form'

const FEATURES = [
  {
    icon: Timer,
    title: 'Rest timer built in',
    text: 'Ticking off a set starts the countdown automatically, with a chime when it is time for the next one.',
  },
  {
    icon: Trophy,
    title: 'Personal records',
    text: 'Every set is checked against your history — new bests are flagged instantly and tracked with estimated 1RM.',
  },
  {
    icon: TrendingUp,
    title: 'Deep progress tracking',
    text: 'Weekly and monthly completion, volume trends, muscle-group balance and your body weight in one place.',
  },
]

export function Onboarding() {
  const { createProfile } = useApp()

  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[minmax(0,540px)_minmax(0,1fr)]">
      <section className="relative flex flex-col justify-between gap-10 overflow-hidden bg-black px-6 py-10 sm:px-10 lg:min-h-dvh lg:px-12 lg:py-12">
        <img
          src="/images/hero-gym.png"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 size-full object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-black via-black/85 to-black/30" aria-hidden="true" />
        <div className="absolute inset-x-0 top-0 h-1.5 hazard-stripes" aria-hidden="true" />

        <div className="relative">
          <div className="flex items-center gap-3">
            <img
              src="/b1-fitness-logo-512.png"
              alt=""
              width={44}
              height={44}
              className="size-11 shrink-0 rounded-full"
            />
            <span className="font-display text-2xl font-extrabold uppercase leading-none tracking-tight text-white">
              B1 <span className="text-primary">Fitness</span>
            </span>
          </div>

          <p className="mt-10 font-display text-xs font-bold uppercase tracking-[0.28em] text-primary">
            Train with intent
          </p>
          <h1 className="mt-2 text-balance font-display text-5xl font-extrabold uppercase leading-[0.88] tracking-tight text-white sm:text-6xl">
            Train with a plan.
            <br />
            <span className="text-primary">Track every set.</span>
          </h1>
          <p className="mt-5 max-w-md text-pretty text-sm leading-relaxed text-white/70">
            A strength-training planner and progress tracker built for consistency — your split, your exercises, your
            numbers, all in one private place.
          </p>
        </div>

        <ul className="relative space-y-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon
            return (
              <li key={feature.title} className="flex items-start gap-3">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-primary/40 bg-primary/10 text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block font-display text-sm font-bold uppercase tracking-wider text-white">
                    {feature.title}
                  </span>
                  <span className="mt-0.5 block max-w-sm text-xs leading-relaxed text-white/60">{feature.text}</span>
                </span>
              </li>
            )
          })}
        </ul>

        <p className="relative flex items-center gap-2 text-xs leading-relaxed text-white/45">
          <Check className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          Private by default — stored in this browser, works offline, exportable as a backup any time.
        </p>
      </section>

      <section className="flex items-center px-4 py-10 sm:px-8 lg:px-14">
        <div className="w-full max-w-xl">
          <p className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.24em] text-primary">
            <span aria-hidden="true" className="inline-block h-1 w-5 rounded-full bg-primary" />
            Get started
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold uppercase tracking-tight text-foreground sm:text-4xl">
            Create your profile
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Add your stats and goal to personalise your plan. You can fine-tune everything later in Settings.
          </p>
          <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm shadow-black/40 sm:p-6">
            <ProfileForm
              initial={emptyProfileForm()}
              submitLabel="Start training"
              submitClassName="w-full sm:w-auto"
              onSubmit={(input) => {
                createProfile(input)
              }}
            />
          </div>
        </div>
      </section>
    </div>
  )
}
