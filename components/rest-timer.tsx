'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Minus, Pause, Play, Plus, RotateCcw, Timer } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Btn, ProgressBar } from '@/components/ui-kit'

const PRESETS = [60, 90, 120, 180]

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds))
  const minutes = Math.floor(safe / 60)
  const secs = safe % 60
  return `${minutes}:${String(secs).padStart(2, '0')}`
}

export function RestTimer({
  startSignal = 0,
  defaultDuration = 90,
}: {
  startSignal?: number
  defaultDuration?: number
}) {
  const [duration, setDuration] = useState(defaultDuration)
  const [remaining, setRemaining] = useState(defaultDuration)
  const [running, setRunning] = useState(false)
  const [finished, setFinished] = useState(false)
  const endAtRef = useRef(0)
  const runningRef = useRef(false)
  const signalRef = useRef(startSignal)
  const audioRef = useRef<AudioContext | null>(null)

  const ensureAudio = useCallback(() => {
    if (typeof window === 'undefined') return null
    if (!audioRef.current) {
      try {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (Ctor) audioRef.current = new Ctor()
      } catch (error) {
        console.log('[v0] Rest timer audio unavailable:', error)
      }
    }
    return audioRef.current
  }, [])

  const chime = useCallback(() => {
    const ctx = ensureAudio()
    if (!ctx) return
    try {
      if (ctx.state === 'suspended') void ctx.resume()
      const now = ctx.currentTime
      ;[0, 0.22, 0.44].forEach((offset) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(880, now + offset)
        gain.gain.setValueAtTime(0.0001, now + offset)
        gain.gain.exponentialRampToValueAtTime(0.14, now + offset + 0.02)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.18)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now + offset)
        osc.stop(now + offset + 0.2)
      })
    } catch (error) {
      console.log('[v0] Rest timer chime failed:', error)
    }
  }, [ensureAudio])

  const start = useCallback(
    (seconds: number) => {
      ensureAudio()
      const safe = Math.max(5, Math.round(seconds))
      endAtRef.current = Date.now() + safe * 1000
      runningRef.current = true
      setRemaining(safe)
      setFinished(false)
      setRunning(true)
    },
    [ensureAudio],
  )

  const pause = useCallback(() => {
    const left = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000))
    runningRef.current = false
    setRunning(false)
    setRemaining(left)
  }, [])

  const reset = useCallback(() => {
    runningRef.current = false
    setRunning(false)
    setFinished(false)
    setRemaining(duration)
  }, [duration])

  const adjust = useCallback((delta: number) => {
    setRemaining((prev) => {
      const next = Math.max(5, Math.min(3600, prev + delta))
      if (runningRef.current) endAtRef.current = Date.now() + next * 1000
      if (next > 0) setFinished(false)
      return next
    })
  }, [])

  useEffect(() => {
    if (!running) return
    const tick = () => {
      const left = Math.ceil((endAtRef.current - Date.now()) / 1000)
      if (left <= 0) {
        runningRef.current = false
        setRemaining(0)
        setRunning(false)
        setFinished(true)
        chime()
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(200)
      } else {
        setRemaining(left)
      }
    }
    tick()
    const id = window.setInterval(tick, 200)
    return () => window.clearInterval(id)
  }, [running, chime])

  useEffect(() => {
    if (startSignal === signalRef.current) return
    signalRef.current = startSignal
    if (startSignal > 0) start(duration)
  }, [startSignal, duration, start])

  const chooseDuration = (seconds: number) => {
    setDuration(seconds)
    if (!runningRef.current) {
      setRemaining(seconds)
      setFinished(false)
    }
  }

  const toggle = () => {
    if (running) {
      pause()
      return
    }
    const nextSeconds = finished ? duration : remaining > 0 ? remaining : duration
    start(nextSeconds)
  }

  const progress = duration > 0 ? ((duration - remaining) / duration) * 100 : 0
  const buttonLabel = running ? 'Pause' : finished ? 'Restart' : remaining < duration ? 'Resume' : 'Start'

  return (
    <div
      className={cn(
        'rounded-2xl border p-4 transition-colors sm:p-5',
        finished ? 'border-primary/60 bg-primary/[0.07]' : 'border-border bg-card',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              'grid size-11 shrink-0 place-items-center rounded-xl',
              running || finished ? 'bg-primary text-primary-foreground' : 'bg-primary/15 text-primary',
            )}
          >
            <Timer className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
              {finished ? 'Rest complete' : running ? 'Resting' : 'Rest timer'}
            </p>
            <p
              role="timer"
              className={cn(
                'font-display text-4xl font-extrabold leading-none tabular-nums',
                finished ? 'text-primary' : 'text-foreground',
              )}
            >
              {formatClock(remaining)}
            </p>
          </div>
        </div>

        <div role="group" aria-label="Rest timer presets" className="flex items-center gap-1.5">
          {PRESETS.map((seconds) => (
            <button
              key={seconds}
              type="button"
              aria-pressed={duration === seconds}
              onClick={() => chooseDuration(seconds)}
              className={cn(
                'h-8 rounded-lg border px-2.5 font-display text-xs font-bold uppercase tracking-wider tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                duration === seconds
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-background text-muted-foreground hover:border-primary/50 hover:text-foreground',
              )}
            >
              {formatClock(seconds)}
            </button>
          ))}
        </div>
      </div>

      <ProgressBar value={progress} tone="primary" label="Rest timer progress" className="mt-4" />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Btn size="md" onClick={toggle}>
          {running ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
          {buttonLabel}
        </Btn>
        <Btn variant="outline" size="md" onClick={() => adjust(-15)} aria-label="Subtract 15 seconds">
          <Minus className="size-4" aria-hidden="true" /> 15s
        </Btn>
        <Btn variant="outline" size="md" onClick={() => adjust(15)} aria-label="Add 15 seconds">
          <Plus className="size-4" aria-hidden="true" /> 15s
        </Btn>
        <Btn variant="ghost" size="icon" onClick={reset} aria-label="Reset rest timer">
          <RotateCcw className="size-4" aria-hidden="true" />
        </Btn>
        <p className="ml-auto hidden text-xs text-muted-foreground sm:block">
          Starts automatically when you tick off a set.
        </p>
      </div>
      <p role="status" className="sr-only">
        {finished ? 'Rest timer complete.' : ''}
      </p>
    </div>
  )
}
