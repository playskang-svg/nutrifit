import exercisesJson from '@/data/gen/exercises.json'

export type Exercise = {
  slug: string
  name: string
  category: string
  met: { light: number; moderate: number; vigorous: number }
  note: string
  videos?: { title: string; url: string; thumb: string | null; age: string; sec: number }[]
}
export const EXERCISES = (exercisesJson as { items: Exercise[] }).items
export const EXERCISE_CATEGORIES = ['유산소', '근력', '스포츠', '필라테스·체조', '그 외']
export const getExercise = (slug: string) => EXERCISES.find((e) => e.slug === slug) ?? null

// kcal = MET × 3.5 × 체중(kg) × 분 ÷ 200 (ACSM 산식, MET × 체중 × 시간 × 1.05와 같다).
export const kcalBurned = (met: number, kg: number, minutes: number) => (met * 3.5 * kg * minutes) / 200
export const minutesFor = (kcal: number, met: number, kg: number) => (kcal * 200) / (met * 3.5 * kg)

// "같은 칼로리 운동" strip on food pages: 60 kg, moderate intensity.
export const BURN_SET = ['walking', 'running', 'cycling', 'swimming', 'weight-training', 'jump-rope']
export const burnEquivalents = (kcal: number, kg = 60) =>
  BURN_SET.map((slug) => getExercise(slug))
    .filter(Boolean)
    .map((e) => ({ slug: e!.slug, name: e!.name, minutes: minutesFor(kcal, e!.met.moderate, kg) }))
