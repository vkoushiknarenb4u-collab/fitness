import { addDays, dateRange, isValidISODate, parseISODate, startOfWeek, toISODate, todayISO, weekDates, weekdayIndex } from './dates'
import type {
  Achievement,
  AppState,
  DayLog,
  DayStat,
  DayStatus,
  Exercise,
  Goal,
  LifetimeStats,
  LoggedExercise,
  LoggedSet,
  MuscleGroup,
  MuscleGroupLoad,
  PeriodSummary,
  PersonalRecord,
  Profile,
  ProfileInput,
  StrengthChange,
  VolumeWeek,
  WeightEntry,
  WeightSummary,
  WorkoutDay,
} from './types'

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const WEEKDAY_LABELS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const WEEKDAY_SLUGS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']

export const GOAL_LABELS: Record<Goal, string> = {
  'lose-fat': 'Lose fat',
  'build-muscle': 'Build muscle',
  'get-stronger': 'Get stronger',
  'stay-fit': 'Stay fit',
  'general-fitness': 'General fitness',
}
export const GOAL_OPTIONS = Object.keys(GOAL_LABELS) as Goal[]
export const DEFAULT_MUSCLE_GROUPS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core']

export function uid(prefix = 'id'): string {
  const c = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined
  if (c && typeof c.randomUUID === 'function') return `${prefix}_${c.randomUUID()}`
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
}

export function createDefaultMuscleGroups(): MuscleGroup[] {
  return DEFAULT_MUSCLE_GROUPS.map((name) => ({ id: uid('mg'), name }))
}

export function createDefaultWeek(): WorkoutDay[] {
  return WEEKDAY_LABELS.map((name, weekday) => ({
    weekday,
    name,
    isRest: weekday >= 5,
    exercises: [],
  }))
}

export function buildProfile(id: string, input: ProfileInput): Profile {
  const createdAt = new Date().toISOString()
  const weights: WeightEntry[] =
    input.weightKg !== null && input.weightKg > 0 ? [{ id: uid('w'), date: todayISO(), weightKg: input.weightKg }] : []
  return {
    id,
    name: input.name.trim() || 'Athlete',
    age: input.age,
    heightCm: input.heightCm,
    weightKg: input.weightKg,
    targetWeightKg: input.targetWeightKg,
    goal: input.goal,
    unit: input.unit,
    createdAt,
    muscleGroups: createDefaultMuscleGroups(),
    days: createDefaultWeek(),
    logs: [],
    weights,
  }
}

export function createLogFromPlan(profile: Profile, date: string, planWeekday: number): DayLog {
  const day = profile.days[planWeekday] ?? profile.days[0]
  return {
    date,
    planWeekday: day.weekday,
    startedAt: new Date().toISOString(),
    completed: false,
    completedAt: null,
    notes: '',
    exercises: day.exercises.map((ex) => ({
      exerciseId: ex.id,
      name: ex.name,
      muscleGroupId: ex.muscleGroupId,
      sets: ex.sets.map((s) => ({
        plannedReps: s.reps,
        plannedWeight: s.weight,
        reps: s.reps,
        weight: s.weight,
        completed: false,
      })),
    })),
  }
}

/* ---------- profile / weight helpers ---------- */

export function sortWeights(entries: WeightEntry[]): WeightEntry[] {
  return [...entries].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
}

export function upsertWeight(entries: WeightEntry[], date: string, weightKg: number): WeightEntry[] {
  const existing = entries.find((w) => w.date === date)
  if (existing) return entries.map((w) => (w.id === existing.id ? { ...w, weightKg } : w))
  return [...entries, { id: uid('w'), date, weightKg }]
}

export function currentWeightKg(profile: Profile): number | null {
  const sorted = sortWeights(profile.weights)
  return sorted.length ? sorted[sorted.length - 1].weightKg : profile.weightKg
}

export function weightSummary(entries: WeightEntry[]): WeightSummary | null {
  if (!entries.length) return null
  const sorted = sortWeights(entries)
  const values = sorted.map((e) => e.weightKg)
  const first = sorted[0]
  const last = sorted[sorted.length - 1]
  return {
    first,
    last,
    changeKg: last.weightKg - first.weightKg,
    minKg: Math.min(...values),
    maxKg: Math.max(...values),
    averageKg: values.reduce((a, b) => a + b, 0) / values.length,
    count: sorted.length,
  }
}

export function weightsInRange(profile: Profile, from: string, to: string): WeightEntry[] {
  return sortWeights(profile.weights.filter((w) => w.date >= from && w.date <= to))
}

/* ---------- daily / weekly / monthly progress ---------- */

export function isScheduledDay(day: WorkoutDay | undefined): boolean {
  return !!day && !day.isRest && day.exercises.length > 0
}

export function getDayLog(profile: Profile, date: string): DayLog | undefined {
  return profile.logs.find((log) => log.date === date)
}

export function getLogProgress(log: DayLog): { completedSets: number; totalSets: number; percent: number } {
  let completedSets = 0
  let totalSets = 0
  for (const ex of log.exercises) {
    for (const set of ex.sets) {
      totalSets += 1
      if (set.completed) completedSets += 1
    }
  }
  return {
    completedSets,
    totalSets,
    percent: totalSets === 0 ? 0 : Math.round((completedSets / totalSets) * 100),
  }
}

export function logVolume(log: DayLog): number {
  let total = 0
  for (const ex of log.exercises) {
    for (const set of ex.sets) {
      if (set.completed) total += Math.max(0, set.reps) * Math.max(0, set.weight)
    }
  }
  return total
}

export function buildDayStats(profile: Profile, dates: string[], today: string = todayISO()): DayStat[] {
  return dates.map((date) => {
    const weekday = weekdayIndex(date)
    const day = profile.days[weekday] ?? { weekday, name: WEEKDAY_LABELS[weekday], isRest: false, exercises: [] }
    const log = getDayLog(profile, date)
    const scheduled = isScheduledDay(day)
    const completed = !!log?.completed
    const progress = log ? getLogProgress(log) : null

    let status: DayStatus
    if (completed) status = 'completed'
    else if (log) status = 'in-progress'
    else if (day.isRest) status = 'rest'
    else if (!scheduled) status = 'unplanned'
    else if (date < today) status = 'missed'
    else status = 'pending'

    return {
      date,
      weekday,
      name: day.name || WEEKDAY_LABELS[weekday],
      isRest: day.isRest,
      scheduled,
      hasLog: !!log,
      completed,
      status,
      setsCompleted: progress?.completedSets ?? 0,
      setsTotal: progress?.totalSets ?? 0,
      setsPercent: progress?.percent ?? 0,
      exerciseCount: log ? log.exercises.length : day.exercises.length,
    }
  })
}

export function summarizeStats(profile: Profile, stats: DayStat[]): PeriodSummary {
  let completed = 0
  let eligible = 0
  let setsCompleted = 0
  let setsTotal = 0
  let workoutCount = 0
  let volumeKg = 0

  for (const stat of stats) {
    if (stat.scheduled || stat.completed) eligible += 1
    if (stat.completed) completed += 1
    if (stat.hasLog) workoutCount += 1
    setsCompleted += stat.setsCompleted
    setsTotal += stat.setsTotal
    const log = getDayLog(profile, stat.date)
    if (log) volumeKg += logVolume(log)
  }

  return {
    scheduled: eligible,
    completed,
    pending: Math.max(0, eligible - completed),
    percent: eligible > 0 ? Math.min(100, Math.round((completed / eligible) * 100)) : 0,
    setsCompleted,
    setsTotal,
    workoutCount,
    volumeKg,
  }
}

export function summarizeWeek(profile: Profile, weekStart: string, today: string = todayISO()) {
  const dates = weekDates(weekStart)
  const stats = buildDayStats(profile, dates, today)
  return { weekStart, dates, stats, ...summarizeStats(profile, stats) }
}

export interface MonthWeek {
  weekStart: string
  from: string
  to: string
}

export function monthWeeks(year: number, month: number): MonthWeek[] {
  const first = toISODate(new Date(year, month, 1))
  const last = toISODate(new Date(year, month + 1, 0))
  const weeks: MonthWeek[] = []
  let weekStart = startOfWeek(first)
  while (weekStart <= last) {
    const weekEnd = addDays(weekStart, 6)
    weeks.push({
      weekStart,
      from: weekStart < first ? first : weekStart,
      to: weekEnd > last ? last : weekEnd,
    })
    weekStart = addDays(weekStart, 7)
  }
  return weeks
}

export interface MonthWeekBreakdown extends MonthWeek {
  stats: DayStat[]
  summary: PeriodSummary
}

export interface MonthSummary {
  year: number
  month: number
  from: string
  to: string
  weeks: MonthWeekBreakdown[]
  totals: PeriodSummary
  consistency: number
  strength: StrengthChange[]
  weights: WeightEntry[]
}

export function summarizeMonth(profile: Profile, year: number, month: number, today: string = todayISO()): MonthSummary {
  const from = toISODate(new Date(year, month, 1))
  const to = toISODate(new Date(year, month + 1, 0))
  const weeks: MonthWeekBreakdown[] = monthWeeks(year, month).map((w) => {
    const stats = buildDayStats(profile, dateRange(w.from, w.to), today)
    return { ...w, stats, summary: summarizeStats(profile, stats) }
  })
  const totals = summarizeStats(
    profile,
    weeks.flatMap((w) => w.stats),
  )
  const activeWeeks = weeks.filter((w) => w.summary.scheduled > 0)
  const consistency = activeWeeks.length
    ? Math.round(activeWeeks.reduce((acc, w) => acc + w.summary.percent, 0) / activeWeeks.length)
    : 0

  return {
    year,
    month,
    from,
    to,
    weeks,
    totals,
    consistency,
    strength: monthStrength(profile, from, to),
    weights: weightsInRange(profile, from, to),
  }
}

/* ---------- strength ---------- */

function bestSet(sets: LoggedSet[]): { weight: number; reps: number } | null {
  const pool = sets.some((s) => s.completed) ? sets.filter((s) => s.completed) : sets
  let best: { weight: number; reps: number } | null = null
  for (const s of pool) {
    const candidate = { weight: Math.max(0, s.weight || 0), reps: Math.max(0, s.reps || 0) }
    if (candidate.weight === 0 && candidate.reps === 0) continue
    if (
      !best ||
      candidate.weight > best.weight ||
      (candidate.weight === best.weight && candidate.reps > best.reps)
    ) {
      best = candidate
    }
  }
  return best
}

export function monthStrength(profile: Profile, from: string, to: string): StrengthChange[] {
  const logs = profile.logs
    .filter((l) => l.date >= from && l.date <= to)
    .sort((a, b) => a.date.localeCompare(b.date))

  const grouped = new Map<
    string,
    {
      name: string
      groupName: string | null
      sessions: number
      firstDate: string
      lastDate: string
      firstWeight: number
      firstReps: number
      lastWeight: number
      lastReps: number
    }
  >()

  const resolveGroup = (id: string | null) => profile.muscleGroups.find((g) => g.id === id)?.name ?? null

  for (const log of logs) {
    for (const ex of log.exercises) {
      const best = bestSet(ex.sets)
      const key = ex.name.trim().toLowerCase()
      if (!best || !key) continue
      const entry = grouped.get(key)
      if (!entry) {
        grouped.set(key, {
          name: ex.name.trim(),
          groupName: resolveGroup(ex.muscleGroupId),
          sessions: 1,
          firstDate: log.date,
          lastDate: log.date,
          firstWeight: best.weight,
          firstReps: best.reps,
          lastWeight: best.weight,
          lastReps: best.reps,
        })
      } else {
        entry.sessions += 1
        entry.lastDate = log.date
        entry.lastWeight = best.weight
        entry.lastReps = best.reps
        if (!entry.groupName) entry.groupName = resolveGroup(ex.muscleGroupId)
      }
    }
  }

  return [...grouped.values()]
    .filter((entry) => entry.sessions >= 2)
    .map((entry) => ({
      name: entry.name,
      groupName: entry.groupName,
      sessions: entry.sessions,
      firstDate: entry.firstDate,
      lastDate: entry.lastDate,
      firstWeight: entry.firstWeight,
      lastWeight: entry.lastWeight,
      firstReps: entry.firstReps,
      lastReps: entry.lastReps,
      weightDelta: entry.lastWeight - entry.firstWeight,
      repsDelta: entry.lastReps - entry.firstReps,
      firstOneRm: estimateOneRm(entry.firstWeight, entry.firstReps),
      lastOneRm: estimateOneRm(entry.lastWeight, entry.lastReps),
    }))
    .sort(
      (a, b) =>
        Math.abs(b.weightDelta) - Math.abs(a.weightDelta) ||
        Math.abs(b.repsDelta) - Math.abs(a.repsDelta) ||
        a.name.localeCompare(b.name),
    )
}

/* ---------- streak ---------- */

export function computeStreak(profile: Profile, today: string = todayISO()): number {
  let count = 0
  let cursor = today
  for (let i = 0; i < 400; i += 1) {
    const weekday = weekdayIndex(cursor)
    const day = profile.days[weekday]
    const log = getDayLog(profile, cursor)
    const scheduled = isScheduledDay(day)
    if (log?.completed) {
      count += 1
    } else if (cursor !== today && scheduled) {
      break
    }
    cursor = addDays(cursor, -1)
  }
  return count
}

/* ---------- backup parsing ---------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function finiteOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function positiveOrZero(value: unknown): number {
  const n = finiteOrNull(value)
  return n !== null && n > 0 ? n : 0
}

function sanitizeProfile(raw: unknown): Profile | null {
  if (!isRecord(raw)) return null

  const goal = GOAL_OPTIONS.includes(raw.goal as Goal) ? (raw.goal as Goal) : 'general-fitness'
  const unit = raw.unit === 'lb' ? 'lb' : 'kg'

  const muscleGroups: MuscleGroup[] = Array.isArray(raw.muscleGroups)
    ? raw.muscleGroups
        .filter(isRecord)
        .map((g) => ({ id: text(g.id) || uid('mg'), name: text(g.name).trim() || 'Group' }))
    : createDefaultMuscleGroups()

  const rawDays = Array.isArray(raw.days) ? raw.days.filter(isRecord) : []
  const days: WorkoutDay[] = WEEKDAY_LABELS.map((fallbackName, weekday) => {
    const found = rawDays.find((d) => d.weekday === weekday) ?? rawDays[weekday]
    if (!found) return { weekday, name: fallbackName, isRest: weekday >= 5, exercises: [] }
    const exercises: Exercise[] = Array.isArray(found.exercises)
      ? found.exercises.filter(isRecord).map((ex) => ({
          id: text(ex.id) || uid('ex'),
          name: text(ex.name).trim() || 'Exercise',
          muscleGroupId: typeof ex.muscleGroupId === 'string' ? ex.muscleGroupId : null,
          sets: Array.isArray(ex.sets)
            ? ex.sets.filter(isRecord).map((s) => ({
                reps: Math.max(0, Math.round(finiteOrNull(s.reps) ?? 0)),
                weight: positiveOrZero(s.weight),
              }))
            : [],
        }))
      : []
    return {
      weekday,
      name: text(found.name).trim() || fallbackName,
      isRest: Boolean(found.isRest),
      exercises,
    }
  })

  const logs: DayLog[] = Array.isArray(raw.logs)
    ? raw.logs.filter(isRecord).flatMap((log) => {
        const date = text(log.date)
        if (!isValidISODate(date)) return []
        const planWeekdayRaw = finiteOrNull(log.planWeekday)
        const exercises: LoggedExercise[] = Array.isArray(log.exercises)
          ? log.exercises.filter(isRecord).map((ex) => ({
              exerciseId: text(ex.exerciseId) || uid('ex'),
              name: text(ex.name).trim() || 'Exercise',
              muscleGroupId: typeof ex.muscleGroupId === 'string' ? ex.muscleGroupId : null,
              sets: Array.isArray(ex.sets)
                ? ex.sets.filter(isRecord).map((s) => ({
                    plannedReps: Math.max(0, Math.round(finiteOrNull(s.plannedReps) ?? 0)),
                    plannedWeight: positiveOrZero(s.plannedWeight),
                    reps: Math.max(0, Math.round(finiteOrNull(s.reps) ?? 0)),
                    weight: positiveOrZero(s.weight),
                    completed: Boolean(s.completed),
                  }))
                : [],
            }))
          : []
        return [
          {
            date,
            planWeekday:
              planWeekdayRaw !== null ? Math.min(6, Math.max(0, Math.round(planWeekdayRaw))) : weekdayIndex(date),
            startedAt: text(log.startedAt, new Date().toISOString()),
            completed: Boolean(log.completed),
            completedAt: typeof log.completedAt === 'string' ? log.completedAt : null,
            notes: typeof log.notes === 'string' ? log.notes.slice(0, 2000) : '',
            exercises,
          },
        ]
      })
    : []

  const weights: WeightEntry[] = Array.isArray(raw.weights)
    ? raw.weights.filter(isRecord).flatMap((w) => {
        const date = text(w.date)
        const kg = finiteOrNull(w.weightKg)
        if (!isValidISODate(date) || kg === null || kg <= 0) return []
        return [{ id: text(w.id) || uid('w'), date, weightKg: kg }]
      })
    : []

  return {
    id: text(raw.id) || uid('p'),
    name: text(raw.name).trim() || 'Athlete',
    age: finiteOrNull(raw.age),
    heightCm: finiteOrNull(raw.heightCm),
    weightKg: finiteOrNull(raw.weightKg),
    targetWeightKg: finiteOrNull(raw.targetWeightKg),
    goal,
    unit,
    createdAt: text(raw.createdAt, new Date().toISOString()),
    muscleGroups,
    days,
    logs,
    weights,
  }
}

export function parseBackup(input: unknown): AppState {
  if (!isRecord(input)) throw new Error('That file is not a B1 Fitness backup.')
  const root = isRecord(input.data) && Array.isArray(input.data.profiles) ? input.data : input
  if (!Array.isArray(root.profiles)) throw new Error('That file is not a B1 Fitness backup.')
  const profiles = root.profiles
    .map(sanitizeProfile)
    .filter((p): p is Profile => p !== null)
  if (!profiles.length) throw new Error('The backup does not contain a usable profile.')
  const active = text(root.activeProfileId)
  return {
    version: 1,
    profiles,
    activeProfileId: profiles.some((p) => p.id === active) ? active : profiles[0].id,
  }
}

export function emptyState(): AppState {
  return { version: 1, profiles: [], activeProfileId: null }
}

/* ---------- records, 1RM & analytics ---------- */

export function estimateOneRm(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0
  if (reps === 1) return weightKg
  return weightKg * (1 + reps / 30)
}

export function setVolume(set: Pick<LoggedSet, 'weight' | 'reps'>): number {
  return Math.max(0, set.weight) * Math.max(0, set.reps)
}

export interface SetPR {
  weight: boolean
  oneRm: boolean
}

/** Flags completed sets in a workout that beat the best result from earlier dates. Keys are `${exerciseIndex}-${setIndex}`. */
export function workoutPRs(profile: Profile, date: string): Record<string, SetPR> {
  const log = getDayLog(profile, date)
  if (!log) return {}

  const prior = new Map<string, { weight: number; oneRm: number }>()
  for (const other of profile.logs) {
    if (other.date >= date) continue
    for (const ex of other.exercises) {
      const key = ex.name.trim().toLowerCase()
      if (!key) continue
      const entry = prior.get(key) ?? { weight: 0, oneRm: 0 }
      for (const s of ex.sets) {
        if (!s.completed) continue
        if (s.weight > entry.weight) entry.weight = s.weight
        const rm = estimateOneRm(s.weight, s.reps)
        if (rm > entry.oneRm) entry.oneRm = rm
      }
      prior.set(key, entry)
    }
  }

  const result: Record<string, SetPR> = {}
  log.exercises.forEach((ex, exerciseIndex) => {
    const base = prior.get(ex.name.trim().toLowerCase())
    if (!base || base.weight <= 0) return
    ex.sets.forEach((s, setIndex) => {
      if (!s.completed) return
      const weight = s.weight > base.weight
      const oneRm = estimateOneRm(s.weight, s.reps) > base.oneRm
      if (weight || oneRm) result[`${exerciseIndex}-${setIndex}`] = { weight, oneRm }
    })
  })
  return result
}

export function personalRecords(profile: Profile): PersonalRecord[] {
  const map = new Map<string, PersonalRecord>()
  const logs = [...profile.logs].sort((a, b) => a.date.localeCompare(b.date))
  const resolveGroup = (id: string | null) => profile.muscleGroups.find((g) => g.id === id)?.name ?? null

  for (const log of logs) {
    for (const ex of log.exercises) {
      const key = ex.name.trim().toLowerCase()
      if (!key) continue
      const completed = ex.sets.filter((s) => s.completed)
      if (!completed.length) continue

      const record: PersonalRecord = map.get(key) ?? {
        key,
        name: ex.name.trim(),
        groupName: resolveGroup(ex.muscleGroupId),
        bestWeightKg: 0,
        bestWeightReps: 0,
        bestOneRm: 0,
        bestOneRmReps: 0,
        bestReps: 0,
        sessions: 0,
        totalVolumeKg: 0,
        firstDate: log.date,
        lastDate: log.date,
      }

      for (const s of completed) {
        if (s.weight > record.bestWeightKg || (s.weight === record.bestWeightKg && s.reps > record.bestWeightReps)) {
          record.bestWeightKg = s.weight
          record.bestWeightReps = s.reps
        }
        const rm = estimateOneRm(s.weight, s.reps)
        if (rm > record.bestOneRm) {
          record.bestOneRm = rm
          record.bestOneRmReps = s.reps
        }
        if (s.reps > record.bestReps) record.bestReps = s.reps
        record.totalVolumeKg += setVolume(s)
      }
      record.sessions += 1
      if (log.date < record.firstDate) record.firstDate = log.date
      if (log.date > record.lastDate) record.lastDate = log.date
      if (!record.groupName) record.groupName = resolveGroup(ex.muscleGroupId)
      map.set(key, record)
    }
  }

  return [...map.values()].sort((a, b) => b.bestOneRm - a.bestOneRm || a.name.localeCompare(b.name))
}

export function lifetimeStats(profile: Profile): LifetimeStats {
  let completed = 0
  let sets = 0
  let volumeKg = 0
  const names = new Set<string>()
  for (const log of profile.logs) {
    if (log.completed) completed += 1
    for (const ex of log.exercises) {
      if (ex.name.trim()) names.add(ex.name.trim().toLowerCase())
      for (const s of ex.sets) {
        if (s.completed) {
          sets += 1
          volumeKg += setVolume(s)
        }
      }
    }
  }
  return {
    sessions: profile.logs.length,
    completed,
    sets,
    volumeKg,
    exercises: names.size,
    weighIns: profile.weights.length,
  }
}

/** Longest run of consecutive completed sessions, ignoring rest and unscheduled days. */
export function bestStreak(profile: Profile, today: string = todayISO()): number {
  if (!profile.logs.length) return 0
  const firstDate = profile.logs.map((l) => l.date).sort()[0]
  let best = 0
  let current = 0
  let cursor = firstDate
  let guard = 0
  while (cursor <= today && guard < 3700) {
    guard += 1
    const log = getDayLog(profile, cursor)
    const day = profile.days[weekdayIndex(cursor)]
    if (log?.completed) current += 1
    else if (isScheduledDay(day)) current = 0
    if (current > best) best = current
    cursor = addDays(cursor, 1)
  }
  return best
}

export function muscleGroupLoad(profile: Profile, from: string, to: string): MuscleGroupLoad[] {
  const map = new Map<string, { name: string; sets: number; volumeKg: number }>()
  for (const log of profile.logs) {
    if (log.date < from || log.date > to) continue
    for (const ex of log.exercises) {
      const completed = ex.sets.filter((s) => s.completed)
      if (!completed.length) continue
      const groupName = profile.muscleGroups.find((g) => g.id === ex.muscleGroupId)?.name ?? 'Unassigned'
      const entry = map.get(groupName) ?? { name: groupName, sets: 0, volumeKg: 0 }
      entry.sets += completed.length
      for (const s of completed) entry.volumeKg += setVolume(s)
      map.set(groupName, entry)
    }
  }
  const rows = [...map.values()].sort((a, b) => b.sets - a.sets || b.volumeKg - a.volumeKg)
  const totalSets = rows.reduce((acc, r) => acc + r.sets, 0)
  return rows.map((r) => ({ ...r, percent: totalSets > 0 ? Math.round((r.sets / totalSets) * 100) : 0 }))
}

export function weeklyVolumeSeries(profile: Profile, weeks: number, today: string = todayISO()): VolumeWeek[] {
  const currentStart = startOfWeek(today)
  const out: VolumeWeek[] = []
  for (let i = weeks - 1; i >= 0; i -= 1) {
    const weekStart = addDays(currentStart, -7 * i)
    let volumeKg = 0
    let sessions = 0
    for (const date of weekDates(weekStart)) {
      const log = getDayLog(profile, date)
      if (!log) continue
      if (log.completed) sessions += 1
      volumeKg += logVolume(log)
    }
    const start = parseISODate(weekStart)
    out.push({ weekStart, label: `${MONTH_SHORT[start.getMonth()]} ${start.getDate()}`, volumeKg, sessions })
  }
  return out
}

export function computeAchievements(profile: Profile, today: string = todayISO()): Achievement[] {
  const stats = lifetimeStats(profile)
  const streak = Math.max(computeStreak(profile, today), bestStreak(profile, today))
  const scheduledDays = profile.days.filter((d) => isScheduledDay(d)).length

  const make = (
    id: string,
    title: string,
    description: string,
    icon: Achievement['icon'],
    current: number,
    target: number,
    unit: string,
  ): Achievement => ({
    id,
    title,
    description,
    icon,
    unlocked: current >= target,
    current: Math.min(current, target),
    target,
    unit,
  })

  return [
    make('first-session', 'First rep', 'Complete your first workout.', 'zap', stats.completed, 1, 'workout'),
    make('sessions-10', 'Ten deep', 'Log 10 completed workouts.', 'dumbbell', stats.completed, 10, 'workouts'),
    make('sessions-25', 'Quarter century', 'Log 25 completed workouts.', 'trophy', stats.completed, 25, 'workouts'),
    make('streak-3', 'On a roll', 'Complete 3 sessions in a row.', 'flame', streak, 3, 'day streak'),
    make('streak-7', 'Week warrior', 'Keep a 7-session streak alive.', 'crown', streak, 7, 'day streak'),
    make('sets-100', 'Set collector', 'Tick off 100 completed sets.', 'calendar', stats.sets, 100, 'sets'),
    make('volume-10k', 'Ten tonne club', 'Lift 10,000 kg in total volume.', 'dumbbell', stats.volumeKg, 10000, 'kg'),
    make('volume-100k', 'Six figures', 'Lift 100,000 kg in total volume.', 'trophy', stats.volumeKg, 100000, 'kg'),
    make('weighins-5', 'Scale watcher', 'Record 5 weigh-ins.', 'scale', stats.weighIns, 5, 'weigh-ins'),
    make('split-3', 'Split builder', 'Plan at least 3 training days.', 'target', scheduledDays, 3, 'days'),
  ]
}
