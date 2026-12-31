import type { Exercise } from './catalog'
import { daysBetween, records, streak, type Session } from './coach'
import { options, type Day, type Item, type Profile, type Slot } from './programs'
import { t } from './lang'

/** How the person feels today changes the workout, not the plan. */
export type Mood = 'good' | 'tired' | 'hurry'
export const MOODS: { value: Mood; name: string; said: string }[] = [
  { value: 'good', name: t('تمام'), said: '' },
  { value: 'tired', name: t('تعبان'), said: t('نفس الأوزان ومجموعة أقل في كل تمرين') },
  { value: 'hurry', name: t('مستعجل'), said: t('أهم التمارين بس، وراحة أقصر') },
]
export function adjust<T extends Item>(items: T[], mood: Mood): T[] {
  if (mood === 'tired') return items.map((i) => ({ ...i, sets: Math.max(2, i.sets - 1) }))
  // The most important movements come first in every day.
  if (mood === 'hurry') return items.slice(0, 3).map((i) => ({ ...i, sets: Math.min(3, i.sets), rest: Math.min(i.rest, 60) }))
  return items
}

/** The wheel: short sessions for one part of the body. */
export const SPINS: { name: string; day: string; slots: Slot[] }[] = [
  { name: t('صدر'), day: 'دفع سريع: صدر', slots: ['push', 'incline', 'triceps'] },
  { name: t('رجل'), day: 'رجل سريعة', slots: ['squat', 'lunge', 'calf'] },
  { name: t('ضهر'), day: 'سحب سريع: ضهر', slots: ['pull', 'row', 'biceps'] },
  { name: t('بطن'), day: 'بطن سريعة', slots: ['core', 'corehold', 'hinge'] },
  { name: t('كتف'), day: 'علوي سريع: كتف', slots: ['press', 'lateral', 'rear'] },
  { name: t('مؤخرة'), day: 'سفلي سريع: مؤخرة', slots: ['hinge', 'glute', 'lunge'] },
]

/** The parts that did not work hard today or yesterday. When all of them did, any will do. */
export function rested(sessions: Session[], now: number) {
  const tired = new Set(sessions.filter((s) => daysBetween(s.start, now) <= 1).flatMap((s) => s.entries.filter((e) => e.logs.length).map((e) => e.slot)))
  const free = SPINS.map((_, i) => i).filter((i) => !SPINS[i].slots.slice(0, 2).some((s) => tired.has(s)))
  return free.length ? free : SPINS.map((_, i) => i)
}

export function quickItems(spin: number, { place, level, limits }: Profile, turn: number): Item[] {
  const taken = new Set<string>()
  const items: Item[] = []
  for (const slot of [...SPINS[spin].slots, 'corehold', 'squat', 'core', 'row', 'push', 'glute'] as Slot[]) {
    const list = options(place, slot, level, limits)
    const exercise = [...list.slice(turn % Math.max(1, list.length)), ...list].find((id) => !taken.has(id))
    if (!exercise || items.length === 3) continue
    taken.add(exercise)
    items.push(slot === 'corehold' ? { slot, exercise, sets: 2, min: 20, max: 45, rest: 40, timed: true } : { slot, exercise, sets: 2, min: 10, max: 15, rest: 45 })
  }
  return items
}

export const quickSession = (spin: number, profile: Profile, turn: number, now: number): Session => ({
  id: now, day: -1, name: SPINS[spin].day, start: now, entries: quickItems(spin, profile, turn).map((i) => ({ ...i, logs: [] })),
})

/** Movements that hold one dumbbell. The others hold two, and the log has the weight of one. */
const ONE = /goblet|pullover|overhead-tricep|sumo|russian|hip-thrust|single-leg-calf/
/** About how many kilos went up in all. */
export function lifted(sessions: Session[], byId: Map<string, Exercise>) {
  let sum = 0
  for (const s of sessions) for (const e of s.entries) {
    const hands = byId.get(e.exercise)?.equipment === 'dumbbell' && !ONE.test(e.exercise) ? 2 : 1
    for (const l of e.logs) sum += l.weight * l.reps * hands
  }
  return Math.round(sum)
}

/** Rough weights of well-known things, the lightest first. */
export const THINGS: { kg: number; name: string; picture: string }[] = [
  { kg: 27, name: t('أنبوبة بوتاجاز'), picture: 'gas' },
  { kg: 130, name: t('موتوسيكل'), picture: 'moto' },
  { kg: 350, name: t('توكتوك'), picture: 'tuktuk' },
  { kg: 600, name: t('جاموسة'), picture: 'buffalo' },
  { kg: 1000, name: t('عربية ملاكي'), picture: 'car' },
  { kg: 2500, name: t('حجر من الهرم'), picture: 'stone' },
  { kg: 5000, name: t('فيل'), picture: 'elephant' },
  { kg: 12000, name: t('أتوبيس'), picture: 'bus' },
  { kg: 41000, name: t('طيارة ركاب'), picture: 'plane' },
  { kg: 230000, name: t('مسلة فرعونية'), picture: 'obelisk' },
]
export function journey(kg: number) {
  const at = THINGS.findLastIndex((t) => t.kg <= kg)
  const next = THINGS[at + 1]
  const from = THINGS[at]?.kg ?? 0
  return { passed: THINGS[at], next, left: next ? next.kg - kg : 0, share: next ? (kg - from) / (next.kg - from) : 1 }
}

/** Sets of the week for each part of the body. A set counts for the muscles that do most of the work. */
const PARTS: [string, string[]][] = [
  ['الصدر', ['الصدر']],
  ['الضهر', ['المجنص', 'أعلى الضهر', 'الترابيس', 'أسفل الضهر']],
  ['الكتف', ['الكتف الأمامي', 'الكتف الجانبي', 'الكتف الخلفي']],
  ['الدراع', ['البايسبس', 'الترايسبس', 'السواعد']],
  ['الرجل', ['الفخذ الأمامي', 'الفخذ الخلفي', 'السمانة', 'الضامة']],
  ['المؤخرة', ['المؤخرة', 'جانب الحوض']],
  ['البطن', ['عضلات الجذع', 'جوانب البطن']],
]
export const GOAL_SETS = 10
export function muscleWeek(sessions: Session[], byId: Map<string, Exercise>) {
  return PARTS.map(([name, muscles]) => ({
    name,
    sets: sessions.flatMap((s) => s.entries).reduce((sum, e) => {
      const worked = byId.get(e.exercise)?.muscles ?? []
      const top = Math.max(0, ...worked.map((m) => m.share))
      return worked.some((m) => muscles.includes(m.name) && m.share >= top * 0.6) ? sum + e.logs.length : sum
    }, 0),
  }))
}

const BAR = 20
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25]
/** The plates for each side of a bar of 20 kilos, the heaviest inside. `off` is what no plate can fill. */
export function loadBar(weight: number) {
  let side = (weight - BAR) / 2
  if (side < 0) return null
  const plates: number[] = []
  for (const p of PLATES) while (side >= p - 1e-9) {
    plates.push(p)
    side -= p
  }
  return { plates, off: Math.round(side * 200) / 100 }
}

/** What was reached. A medal is never taken back. */
export function medals(sessions: Session[], kg: number): { name: string; big: string; got: boolean }[] {
  const n = sessions.length
  const row = sessions.reduce((most, s, i) => Math.max(most, streak(sessions.slice(0, i + 1), s.start)), 0)
  return [
    { name: t('أول تمرينة'), big: '1', got: n >= 1 },
    { name: t('أول رقم اتكسر'), big: 'PR', got: sessions.some((s, i) => records(sessions.slice(0, i), s).length > 0) },
    { name: t('10 تمارين'), big: '10', got: n >= 10 },
    { name: t('رفعت طن'), big: '1T', got: kg >= 1000 },
    { name: t('4 أسابيع ورا بعض'), big: '4', got: row >= 4 },
    { name: t('50 تمرينة'), big: '50', got: n >= 50 },
  ]
}

/** Every day of a plan has its own scene, with a man or a woman like the 3D model. */
const SCENES: [RegExp, string][] = [
  [/كامل أ/, 'full'],
  [/كامل ب|دفع/, 'push'],
  [/سحب|علوي ب/, 'pull'],
  [/علوي/, 'upper'],
  [/./, 'legs'],
]
export const scene = (day: Pick<Day, 'name'>, sex: string) => `${SCENES.find(([match]) => match.test(day.name))![1]}-${sex}`
