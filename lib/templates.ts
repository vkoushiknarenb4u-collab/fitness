export interface TemplateSet {
  reps: number
  weight: number // kg
}

export interface TemplateExercise {
  name: string
  group: string
  sets: TemplateSet[]
}

export interface TemplateDay {
  name: string
  exercises: TemplateExercise[]
}

export interface RoutineTemplate {
  id: string
  name: string
  tagline: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  daysPerWeek: number
  accent: string
  /** Keyed by weekday: 0 = Monday ... 6 = Sunday. Missing days become rest days. */
  days: Partial<Record<number, TemplateDay>>
  restName: string
}

function ex(name: string, group: string, count: number, reps: number, weight: number): TemplateExercise {
  return {
    name,
    group,
    sets: Array.from({ length: count }, () => ({ reps, weight })),
  }
}

export const ROUTINE_TEMPLATES: RoutineTemplate[] = [
  {
    id: 'ppl',
    name: 'Push Pull Legs',
    tagline: 'The classic 6-day hypertrophy split. Two rotations of push, pull and legs.',
    level: 'Intermediate',
    daysPerWeek: 6,
    accent: '6-day split',
    restName: 'Rest & recover',
    days: {
      0: {
        name: 'Push A',
        exercises: [
          ex('Barbell Bench Press', 'Chest', 4, 8, 40),
          ex('Overhead Press', 'Shoulders', 3, 8, 25),
          ex('Incline Dumbbell Press', 'Chest', 3, 10, 14),
          ex('Lateral Raise', 'Shoulders', 3, 12, 6),
          ex('Triceps Pushdown', 'Arms', 3, 12, 20),
        ],
      },
      1: {
        name: 'Pull A',
        exercises: [
          ex('Deadlift', 'Back', 3, 5, 60),
          ex('Barbell Row', 'Back', 3, 8, 35),
          ex('Lat Pulldown', 'Back', 3, 10, 35),
          ex('Face Pull', 'Shoulders', 3, 12, 15),
          ex('Barbell Curl', 'Arms', 3, 10, 15),
        ],
      },
      2: {
        name: 'Legs A',
        exercises: [
          ex('Back Squat', 'Legs', 4, 6, 50),
          ex('Romanian Deadlift', 'Legs', 3, 8, 45),
          ex('Leg Press', 'Legs', 3, 10, 80),
          ex('Walking Lunge', 'Legs', 3, 10, 10),
          ex('Standing Calf Raise', 'Legs', 4, 12, 30),
          ex('Hanging Leg Raise', 'Core', 3, 12, 0),
        ],
      },
      3: {
        name: 'Push B',
        exercises: [
          ex('Overhead Press', 'Shoulders', 4, 6, 30),
          ex('Incline Bench Press', 'Chest', 3, 8, 35),
          ex('Cable Chest Fly', 'Chest', 3, 12, 10),
          ex('Lateral Raise', 'Shoulders', 3, 15, 6),
          ex('Overhead Triceps Extension', 'Arms', 3, 12, 15),
        ],
      },
      4: {
        name: 'Pull B',
        exercises: [
          ex('Pull-Up', 'Back', 3, 8, 0),
          ex('Seated Cable Row', 'Back', 3, 10, 40),
          ex('Single-Arm Dumbbell Row', 'Back', 3, 10, 20),
          ex('Reverse Fly', 'Shoulders', 3, 12, 8),
          ex('Hammer Curl', 'Arms', 3, 12, 12),
        ],
      },
      5: {
        name: 'Legs B',
        exercises: [
          ex('Front Squat', 'Legs', 4, 6, 40),
          ex('Hip Thrust', 'Legs', 3, 10, 60),
          ex('Bulgarian Split Squat', 'Legs', 3, 10, 12),
          ex('Leg Curl', 'Legs', 3, 12, 25),
          ex('Standing Calf Raise', 'Legs', 4, 15, 30),
          ex('Cable Crunch', 'Core', 3, 12, 20),
        ],
      },
    },
  },
  {
    id: 'upper-lower',
    name: 'Upper Lower',
    tagline: 'Four focused sessions a week — two upper-body days, two lower-body days.',
    level: 'Intermediate',
    daysPerWeek: 4,
    accent: '4-day split',
    restName: 'Rest & recover',
    days: {
      0: {
        name: 'Upper A',
        exercises: [
          ex('Barbell Bench Press', 'Chest', 4, 8, 40),
          ex('Barbell Row', 'Back', 4, 8, 35),
          ex('Overhead Press', 'Shoulders', 3, 10, 25),
          ex('Lat Pulldown', 'Back', 3, 10, 35),
          ex('Dumbbell Curl', 'Arms', 3, 12, 10),
          ex('Triceps Pushdown', 'Arms', 3, 12, 20),
        ],
      },
      1: {
        name: 'Lower A',
        exercises: [
          ex('Back Squat', 'Legs', 4, 6, 50),
          ex('Romanian Deadlift', 'Legs', 3, 8, 45),
          ex('Leg Press', 'Legs', 3, 10, 80),
          ex('Standing Calf Raise', 'Legs', 4, 12, 30),
          ex('Hanging Leg Raise', 'Core', 3, 12, 0),
        ],
      },
      3: {
        name: 'Upper B',
        exercises: [
          ex('Incline Dumbbell Press', 'Chest', 4, 10, 16),
          ex('Seated Cable Row', 'Back', 4, 10, 40),
          ex('Lateral Raise', 'Shoulders', 3, 15, 6),
          ex('Pull-Up', 'Back', 3, 8, 0),
          ex('Hammer Curl', 'Arms', 3, 12, 12),
          ex('Overhead Triceps Extension', 'Arms', 3, 12, 15),
        ],
      },
      4: {
        name: 'Lower B',
        exercises: [
          ex('Deadlift', 'Back', 4, 5, 60),
          ex('Bulgarian Split Squat', 'Legs', 3, 10, 12),
          ex('Hip Thrust', 'Legs', 3, 10, 60),
          ex('Leg Curl', 'Legs', 3, 12, 25),
          ex('Standing Calf Raise', 'Legs', 4, 15, 30),
          ex('Cable Crunch', 'Core', 3, 12, 20),
        ],
      },
    },
  },
  {
    id: 'full-body',
    name: 'Full Body',
    tagline: 'Three efficient full-body sessions — ideal for busy weeks and beginners.',
    level: 'Beginner',
    daysPerWeek: 3,
    accent: '3-day split',
    restName: 'Rest & recover',
    days: {
      0: {
        name: 'Full Body A',
        exercises: [
          ex('Back Squat', 'Legs', 3, 8, 45),
          ex('Barbell Bench Press', 'Chest', 3, 8, 35),
          ex('Barbell Row', 'Back', 3, 8, 30),
          ex('Overhead Press', 'Shoulders', 3, 10, 20),
          ex('Hanging Leg Raise', 'Core', 3, 12, 0),
        ],
      },
      2: {
        name: 'Full Body B',
        exercises: [
          ex('Deadlift', 'Back', 3, 5, 60),
          ex('Incline Dumbbell Press', 'Chest', 3, 10, 14),
          ex('Lat Pulldown', 'Back', 3, 10, 35),
          ex('Walking Lunge', 'Legs', 3, 10, 10),
          ex('Dumbbell Curl', 'Arms', 3, 12, 10),
          ex('Triceps Pushdown', 'Arms', 3, 12, 20),
        ],
      },
      4: {
        name: 'Full Body C',
        exercises: [
          ex('Front Squat', 'Legs', 3, 8, 35),
          ex('Push-Up', 'Chest', 3, 12, 0),
          ex('Dumbbell Row', 'Back', 3, 10, 18),
          ex('Lateral Raise', 'Shoulders', 3, 12, 6),
          ex('Leg Curl', 'Legs', 3, 12, 25),
          ex('Cable Crunch', 'Core', 3, 12, 20),
        ],
      },
    },
  },
  {
    id: 'bro-split',
    name: 'Body Part Split',
    tagline: 'One muscle group per day, five days a week. Maximum focus per session.',
    level: 'Advanced',
    daysPerWeek: 5,
    accent: '5-day split',
    restName: 'Rest & recover',
    days: {
      0: {
        name: 'Chest Day',
        exercises: [
          ex('Barbell Bench Press', 'Chest', 4, 8, 40),
          ex('Incline Dumbbell Press', 'Chest', 3, 10, 16),
          ex('Cable Chest Fly', 'Chest', 3, 12, 10),
          ex('Push-Up', 'Chest', 3, 12, 0),
        ],
      },
      1: {
        name: 'Back Day',
        exercises: [
          ex('Deadlift', 'Back', 4, 5, 60),
          ex('Barbell Row', 'Back', 4, 8, 35),
          ex('Lat Pulldown', 'Back', 3, 10, 35),
          ex('Seated Cable Row', 'Back', 3, 10, 40),
          ex('Face Pull', 'Shoulders', 3, 12, 15),
        ],
      },
      2: {
        name: 'Leg Day',
        exercises: [
          ex('Back Squat', 'Legs', 4, 6, 50),
          ex('Leg Press', 'Legs', 3, 10, 80),
          ex('Romanian Deadlift', 'Legs', 3, 8, 45),
          ex('Leg Curl', 'Legs', 3, 12, 25),
          ex('Standing Calf Raise', 'Legs', 4, 15, 30),
        ],
      },
      3: {
        name: 'Shoulder Day',
        exercises: [
          ex('Overhead Press', 'Shoulders', 4, 6, 30),
          ex('Lateral Raise', 'Shoulders', 4, 12, 6),
          ex('Reverse Fly', 'Shoulders', 3, 12, 8),
          ex('Front Raise', 'Shoulders', 3, 12, 8),
          ex('Face Pull', 'Shoulders', 3, 15, 15),
        ],
      },
      4: {
        name: 'Arm Day',
        exercises: [
          ex('Barbell Curl', 'Arms', 4, 8, 15),
          ex('Triceps Pushdown', 'Arms', 4, 10, 20),
          ex('Hammer Curl', 'Arms', 3, 12, 12),
          ex('Overhead Triceps Extension', 'Arms', 3, 12, 15),
          ex('Cable Crunch', 'Core', 3, 12, 20),
        ],
      },
    },
  },
]

export function templateExerciseCount(template: RoutineTemplate): number {
  return Object.values(template.days).reduce((total, day) => total + (day?.exercises.length ?? 0), 0)
}
