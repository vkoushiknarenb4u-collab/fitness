'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { todayISO, weekdayIndex } from '@/lib/dates'
import {
  buildProfile,
  createLogFromPlan,
  currentWeightKg,
  emptyState,
  parseBackup,
  uid,
  upsertWeight,
  WEEKDAY_LABELS,
} from '@/lib/fittrack'
import type { RoutineTemplate } from '@/lib/templates'
import type {
  AppState,
  Exercise,
  LoggedSet,
  MuscleGroup,
  Profile,
  ProfileInput,
  WorkoutDay,
} from '@/lib/types'

// Keep the original key so data saved before the B1 Fitness rename still loads.
const STORAGE_KEY = 'fittrack:v1'

type ProfilePatch = Partial<ProfileInput>

interface AppContextValue {
  hydrated: boolean
  state: AppState
  profile: Profile | null
  profiles: Profile[]
  createProfile: (input: ProfileInput) => string
  updateProfile: (patch: ProfilePatch) => void
  switchProfile: (id: string) => void
  deleteProfile: (id: string) => void
  updateDay: (weekday: number, patch: Partial<Pick<WorkoutDay, 'name' | 'isRest'>>) => void
  addMuscleGroup: (name: string) => void
  removeMuscleGroup: (id: string) => void
  saveExercise: (weekday: number, exercise: Exercise) => void
  deleteExercise: (weekday: number, exerciseId: string) => void
  startWorkout: (date: string, planWeekday: number) => void
  updateSet: (date: string, exerciseIndex: number, setIndex: number, patch: Partial<LoggedSet>) => void
  setLogNotes: (date: string, notes: string) => void
  deleteLog: (date: string) => void
  applyTemplate: (template: RoutineTemplate) => void
  setDayCompleted: (date: string, completed: boolean, planWeekday?: number) => void
  addWeight: (date: string, weightKg: number) => void
  updateWeight: (id: string, date: string, weightKg: number) => void
  deleteWeight: (id: string) => void
  importState: (next: AppState) => void
  resetAll: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

function mapActive(state: AppState, fn: (profile: Profile) => Profile): AppState {
  if (!state.activeProfileId) return state
  return {
    ...state,
    profiles: state.profiles.map((p) => (p.id === state.activeProfileId ? fn(p) : p)),
  }
}

function mapDay(profile: Profile, weekday: number, fn: (day: WorkoutDay) => WorkoutDay): Profile {
  return {
    ...profile,
    days: profile.days.map((d) => (d.weekday === weekday ? fn(d) : d)),
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => emptyState())
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = parseBackup(JSON.parse(raw))
        setState(parsed)
      }
    } catch (error) {
      console.log('[v0] Could not restore saved B1 Fitness data:', error)
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (error) {
      console.log('[v0] Could not save B1 Fitness data:', error)
    }
  }, [state, hydrated])

  const createProfile = useCallback((input: ProfileInput) => {
    const id = uid('p')
    const profile = buildProfile(id, input)
    setState((prev) => ({
      version: 1,
      profiles: [...prev.profiles, profile],
      activeProfileId: id,
    }))
    return id
  }, [])

  const updateProfile = useCallback((patch: ProfilePatch) => {
    setState((prev) =>
      mapActive(prev, (profile) => {
        const next: Profile = {
          ...profile,
          ...patch,
          name: (patch.name ?? profile.name).trim() || profile.name,
        }
        if (patch.weightKg !== undefined && patch.weightKg !== null && patch.weightKg !== currentWeightKg(profile)) {
          next.weights = upsertWeight(profile.weights, todayISO(), patch.weightKg)
        }
        return next
      }),
    )
  }, [])

  const switchProfile = useCallback((id: string) => {
    setState((prev) => (prev.profiles.some((p) => p.id === id) ? { ...prev, activeProfileId: id } : prev))
  }, [])

  const deleteProfile = useCallback((id: string) => {
    setState((prev) => {
      const profiles = prev.profiles.filter((p) => p.id !== id)
      const activeProfileId = prev.activeProfileId === id ? (profiles[0]?.id ?? null) : prev.activeProfileId
      return { ...prev, profiles, activeProfileId }
    })
  }, [])

  const updateDay = useCallback((weekday: number, patch: Partial<Pick<WorkoutDay, 'name' | 'isRest'>>) => {
    setState((prev) =>
      mapActive(prev, (profile) =>
        mapDay(profile, weekday, (day) => ({ ...day, ...patch, name: patch.name !== undefined ? patch.name : day.name })),
      ),
    )
  }, [])

  const addMuscleGroup = useCallback((name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    setState((prev) =>
      mapActive(prev, (profile) => {
        if (profile.muscleGroups.some((g) => g.name.toLowerCase() === trimmed.toLowerCase())) return profile
        const group: MuscleGroup = { id: uid('mg'), name: trimmed }
        return { ...profile, muscleGroups: [...profile.muscleGroups, group] }
      }),
    )
  }, [])

  const removeMuscleGroup = useCallback((id: string) => {
    setState((prev) =>
      mapActive(prev, (profile) => ({
        ...profile,
        muscleGroups: profile.muscleGroups.filter((g) => g.id !== id),
        days: profile.days.map((day) => ({
          ...day,
          exercises: day.exercises.map((ex) => (ex.muscleGroupId === id ? { ...ex, muscleGroupId: null } : ex)),
        })),
      })),
    )
  }, [])

  const saveExercise = useCallback((weekday: number, exercise: Exercise) => {
    setState((prev) =>
      mapActive(prev, (profile) =>
        mapDay(profile, weekday, (day) => {
          const exists = day.exercises.some((ex) => ex.id === exercise.id)
          return {
            ...day,
            exercises: exists
              ? day.exercises.map((ex) => (ex.id === exercise.id ? exercise : ex))
              : [...day.exercises, exercise],
          }
        }),
      ),
    )
  }, [])

  const deleteExercise = useCallback((weekday: number, exerciseId: string) => {
    setState((prev) =>
      mapActive(prev, (profile) =>
        mapDay(profile, weekday, (day) => ({
          ...day,
          exercises: day.exercises.filter((ex) => ex.id !== exerciseId),
        })),
      ),
    )
  }, [])

  const startWorkout = useCallback((date: string, planWeekday: number) => {
    setState((prev) =>
      mapActive(prev, (profile) => {
        if (profile.logs.some((log) => log.date === date)) return profile
        return { ...profile, logs: [...profile.logs, createLogFromPlan(profile, date, planWeekday)] }
      }),
    )
  }, [])

  const updateSet = useCallback(
    (date: string, exerciseIndex: number, setIndex: number, patch: Partial<LoggedSet>) => {
      setState((prev) =>
        mapActive(prev, (profile) => ({
          ...profile,
          logs: profile.logs.map((log) => {
            if (log.date !== date) return log
            return {
              ...log,
              exercises: log.exercises.map((ex, ei) =>
                ei !== exerciseIndex
                  ? ex
                  : {
                      ...ex,
                      sets: ex.sets.map((set, si) => (si === setIndex ? { ...set, ...patch } : set)),
                    },
              ),
            }
          }),
        })),
      )
    },
    [],
  )

  const setLogNotes = useCallback((date: string, notes: string) => {
    setState((prev) =>
      mapActive(prev, (profile) => ({
        ...profile,
        logs: profile.logs.map((log) => (log.date === date ? { ...log, notes: notes.slice(0, 2000) } : log)),
      })),
    )
  }, [])

  const deleteLog = useCallback((date: string) => {
    setState((prev) =>
      mapActive(prev, (profile) => ({
        ...profile,
        logs: profile.logs.filter((log) => log.date !== date),
      })),
    )
  }, [])

  const applyTemplate = useCallback((template: RoutineTemplate) => {
    setState((prev) =>
      mapActive(prev, (profile) => {
        const muscleGroups = [...profile.muscleGroups]
        const ensureGroup = (name: string) => {
          const found = muscleGroups.find((g) => g.name.toLowerCase() === name.toLowerCase())
          if (found) return found.id
          const created: MuscleGroup = { id: uid('mg'), name }
          muscleGroups.push(created)
          return created.id
        }
        const days: WorkoutDay[] = WEEKDAY_LABELS.map((label, weekday) => {
          const templateDay = template.days[weekday]
          if (!templateDay) {
            return { weekday, name: template.restName, isRest: true, exercises: [] }
          }
          return {
            weekday,
            name: templateDay.name,
            isRest: false,
            exercises: templateDay.exercises.map((exercise) => ({
              id: uid('ex'),
              name: exercise.name,
              muscleGroupId: ensureGroup(exercise.group),
              sets: exercise.sets.map((s) => ({ reps: s.reps, weight: s.weight })),
            })),
          }
        })
        return { ...profile, muscleGroups, days }
      }),
    )
  }, [])

  const setDayCompleted = useCallback((date: string, completed: boolean, planWeekday?: number) => {
    setState((prev) =>
      mapActive(prev, (profile) => {
        const existing = profile.logs.find((log) => log.date === date)
        if (existing) {
          return {
            ...profile,
            logs: profile.logs.map((log) =>
              log.date === date
                ? { ...log, completed, completedAt: completed ? new Date().toISOString() : null }
                : log,
            ),
          }
        }
        if (!completed) return profile
        const log = createLogFromPlan(profile, date, planWeekday ?? weekdayIndex(date))
        log.completed = true
        log.completedAt = new Date().toISOString()
        return { ...profile, logs: [...profile.logs, log] }
      }),
    )
  }, [])

  const addWeight = useCallback((date: string, weightKg: number) => {
    setState((prev) =>
      mapActive(prev, (profile) => ({
        ...profile,
        weights: upsertWeight(profile.weights, date, weightKg),
      })),
    )
  }, [])

  const updateWeight = useCallback((id: string, date: string, weightKg: number) => {
    setState((prev) =>
      mapActive(prev, (profile) => {
        const withoutEntry = profile.weights.filter((w) => w.id !== id)
        return { ...profile, weights: upsertWeight(withoutEntry, date, weightKg) }
      }),
    )
  }, [])

  const deleteWeight = useCallback((id: string) => {
    setState((prev) =>
      mapActive(prev, (profile) => ({
        ...profile,
        weights: profile.weights.filter((w) => w.id !== id),
      })),
    )
  }, [])

  const importState = useCallback((next: AppState) => {
    setState(next)
  }, [])

  const resetAll = useCallback(() => {
    setState(emptyState())
  }, [])

  const profile = useMemo(
    () => state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0] ?? null,
    [state],
  )

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      state,
      profile,
      profiles: state.profiles,
      createProfile,
      updateProfile,
      switchProfile,
      deleteProfile,
      updateDay,
      addMuscleGroup,
      removeMuscleGroup,
      saveExercise,
      deleteExercise,
      startWorkout,
      updateSet,
      setLogNotes,
      deleteLog,
      applyTemplate,
      setDayCompleted,
      addWeight,
      updateWeight,
      deleteWeight,
      importState,
      resetAll,
    }),
    [
      hydrated,
      state,
      profile,
      createProfile,
      updateProfile,
      switchProfile,
      deleteProfile,
      updateDay,
      addMuscleGroup,
      removeMuscleGroup,
      saveExercise,
      deleteExercise,
      startWorkout,
      updateSet,
      setLogNotes,
      deleteLog,
      applyTemplate,
      setDayCompleted,
      addWeight,
      updateWeight,
      deleteWeight,
      importState,
      resetAll,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
