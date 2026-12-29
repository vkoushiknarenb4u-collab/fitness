export type Unit = 'kg' | 'lb'

export type Goal = 'lose-fat' | 'build-muscle' | 'get-stronger' | 'stay-fit' | 'general-fitness'

export interface MuscleGroup {
  id: string
  name: string
}

export interface PlannedSet {
  reps: number
  weight: number // always stored in kg
}

export interface Exercise {
  id: string
  name: string
  muscleGroupId: string | null
  sets: PlannedSet[]
}

export interface WorkoutDay {
  weekday: number // 0 = Monday ... 6 = Sunday
  name: string
  isRest: boolean
  exercises: Exercise[]
}

export interface LoggedSet {
  plannedReps: number
  plannedWeight: number // kg
  reps: number // actual, kg-independent
  weight: number // actual, kg
  completed: boolean
}

export interface LoggedExercise {
  exerciseId: string
  name: string
  muscleGroupId: string | null
  sets: LoggedSet[]
}

export interface DayLog {
  date: string // YYYY-MM-DD (local)
  planWeekday: number
  startedAt: string
  completed: boolean
  completedAt: string | null
  notes?: string
  exercises: LoggedExercise[]
}

export interface WeightEntry {
  id: string
  date: string // YYYY-MM-DD
  weightKg: number
}

export interface Profile {
  id: string
  name: string
  age: number | null
  heightCm: number | null
  weightKg: number | null
  targetWeightKg: number | null
  goal: Goal
  unit: Unit
  createdAt: string
  muscleGroups: MuscleGroup[]
  days: WorkoutDay[]
  logs: DayLog[]
  weights: WeightEntry[]
}

export interface ProfileInput {
  name: string
  age: number | null
  heightCm: number | null
  weightKg: number | null
  targetWeightKg: number | null
  goal: Goal
  unit: Unit
}

export interface AppState {
  version: 1
  profiles: Profile[]
  activeProfileId: string | null
}

export type DayStatus = 'completed' | 'in-progress' | 'pending' | 'missed' | 'rest' | 'unplanned'

export interface DayStat {
  date: string
  weekday: number
  name: string
  isRest: boolean
  scheduled: boolean
  hasLog: boolean
  completed: boolean
  status: DayStatus
  setsCompleted: number
  setsTotal: number
  setsPercent: number
  exerciseCount: number
}

export interface PeriodSummary {
  scheduled: number
  completed: number
  pending: number
  percent: number
  setsCompleted: number
  setsTotal: number
  workoutCount: number
  volumeKg: number
}

export interface StrengthChange {
  name: string
  groupName: string | null
  sessions: number
  firstDate: string
  lastDate: string
  firstWeight: number
  lastWeight: number
  firstReps: number
  lastReps: number
  weightDelta: number
  repsDelta: number
  firstOneRm: number
  lastOneRm: number
}

export interface PersonalRecord {
  key: string
  name: string
  groupName: string | null
  bestWeightKg: number
  bestWeightReps: number
  bestOneRm: number
  bestOneRmReps: number
  bestReps: number
  sessions: number
  totalVolumeKg: number
  firstDate: string
  lastDate: string
}

export interface MuscleGroupLoad {
  name: string
  sets: number
  volumeKg: number
  percent: number
}

export interface VolumeWeek {
  weekStart: string
  label: string
  volumeKg: number
  sessions: number
}

export interface LifetimeStats {
  sessions: number
  completed: number
  sets: number
  volumeKg: number
  exercises: number
  weighIns: number
}

export type AchievementIcon = 'flame' | 'dumbbell' | 'trophy' | 'scale' | 'target' | 'calendar' | 'zap' | 'crown'

export interface Achievement {
  id: string
  title: string
  description: string
  icon: AchievementIcon
  unlocked: boolean
  current: number
  target: number
  unit: string
}

export interface WeightSummary {
  first: WeightEntry
  last: WeightEntry
  changeKg: number
  minKg: number
  maxKg: number
  averageKg: number
  count: number
}
