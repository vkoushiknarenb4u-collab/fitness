'use client'

import { useState } from 'react'
import { CheckCircle2, LayoutTemplate } from 'lucide-react'
import { useApp } from '@/components/app-store'
import { Btn, Card, SectionTitle } from '@/components/ui-kit'
import { ROUTINE_TEMPLATES, templateExerciseCount, type RoutineTemplate } from '@/lib/templates'

export function RoutineTemplates() {
  const { applyTemplate } = useApp()
  const [applied, setApplied] = useState('')

  const handleApply = (template: RoutineTemplate) => {
    const confirmed = window.confirm(
      `Apply "${template.name}"? It replaces your current weekly plan (day names and exercises). Workout history, weight logs and your muscle groups are kept.\n\nStarter weights are included in kg — adjust each exercise after applying.`,
    )
    if (!confirmed) return
    applyTemplate(template)
    setApplied(template.name)
  }

  return (
    <section aria-labelledby="templates-heading" className="space-y-4">
      <SectionTitle
        hint="Not sure where to start? Apply a proven split, then fine-tune exercises, sets and weights. Applying replaces your weekly plan only."
      >
        <span id="templates-heading">Routine templates</span>
      </SectionTitle>

      {applied ? (
        <p
          role="status"
          className="flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/[0.07] px-3.5 py-2.5 text-sm text-foreground"
        >
          <CheckCircle2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            <span className="font-semibold">{applied}</span> applied — your week is ready below. Adjust any exercise
            to match your weights.
          </span>
        </p>
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {ROUTINE_TEMPLATES.map((template) => (
          <li key={template.id}>
            <Card className="flex h-full flex-col p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                  <LayoutTemplate className="size-3.5" aria-hidden="true" />
                  {template.accent}
                </span>
                <span className="rounded-full bg-secondary px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {template.level}
                </span>
              </div>
              <h3 className="mt-2 font-display text-xl font-extrabold uppercase leading-none tracking-tight text-foreground">
                {template.name}
              </h3>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-muted-foreground">{template.tagline}</p>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                <span className="text-[11px] leading-tight text-muted-foreground">
                  {template.daysPerWeek} days
                  <br />
                  {templateExerciseCount(template)} exercises
                </span>
                <Btn size="sm" variant="outline" onClick={() => handleApply(template)}>
                  Apply template
                </Btn>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}
