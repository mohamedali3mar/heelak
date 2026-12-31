import { t } from './lang'

export type Goal = 'muscle' | 'strength' | 'fitness'
export type Level = 'new' | 'trained'
export type Place = 'gym' | 'dumbbell' | 'body'

export interface Profile {
  goal: Goal
  level: Level
  place: Place
  days: 2 | 3 | 4 | 5
  minutes: 30 | 45 | 60
  sex: 'male' | 'female'
  /** The days that are free, 0 is Sunday. Without them only the number of days is known. */
  weekdays?: number[]
  /** When the reminder comes, like 19:00. */
  time?: string
  focus?: Focus
  limits?: Limit[]
}

export type Focus = 'none' | 'chest' | 'back' | 'shoulders' | 'arms' | 'legs' | 'glutes'
/** Parts that hurt sometimes. The plan leaves out what loads them the most. */
export type Limit = 'knee' | 'back' | 'shoulder'

export interface Item {
  slot: Slot
  exercise: string
  sets: number
  /** Repetitions, or seconds when `timed`. */
  min: number
  max: number
  rest: number
  timed?: boolean
}

export interface Day {
  /** 0 is Sunday. */
  weekday?: number
  name: string
  items: Item[]
}

export type Slot =
  | 'squat' | 'hinge' | 'lunge' | 'legcurl' | 'legext' | 'glute' | 'calf'
  | 'push' | 'incline' | 'press' | 'fly' | 'lateral' | 'triceps'
  | 'pull' | 'row' | 'rear' | 'biceps' | 'core' | 'corehold'

/** The first exercise is for people who are new. `trained` moves one to the front. */
interface Options {
  list: string[]
  trained?: string
}

export const MOVES: Record<Place, Partial<Record<Slot, Options>>> = {
  gym: {
    squat: { list: ['machine-leg-press', 'dumbbell-goblet-squat', 'barbell-squat', 'machine-hack-squat', 'smith-machine-squat'], trained: 'barbell-squat' },
    hinge: { list: ['dumbbell-stiff-leg-deadlift', 'barbell-romanian-deadlift', 'machine-back-extension', 'barbell-deadlift'], trained: 'barbell-romanian-deadlift' },
    lunge: { list: ['dumbbell-reverse-lunge', 'dumbbell-walking-lunges', 'dumbbell-bulgarian-split-squat', 'bodyweight-reverse-lunge'], trained: 'dumbbell-bulgarian-split-squat' },
    legcurl: { list: ['seated-leg-curl', 'lying-leg-curl'] },
    legext: { list: ['machine-leg-extension', 'machine-single-leg-extension'] },
    glute: { list: ['machine-hip-thrust', 'barbell-hip-thrust', 'cable-kickback', 'machine-hip-abduction'], trained: 'barbell-hip-thrust' },
    calf: { list: ['standing-calf-raise-machine', 'machine-seated-calf-raise', 'calf-press'] },
    push: { list: ['machine-chest-press', 'dumbbell-bench-press', 'barbell-bench-press', 'smith-machine-bench-press'], trained: 'barbell-bench-press' },
    incline: { list: ['dumbbell-incline-bench-press', 'incline-machine-chest-press', 'barbell-incline-bench-press'] },
    press: { list: ['selectorized-overhead-press-machine', 'dumbbell-seated-overhead-press', 'barbell-overhead-press'], trained: 'dumbbell-seated-overhead-press' },
    fly: { list: ['machine-pec-fly', 'cable-pec-fly', 'dumbbell-chest-fly'] },
    lateral: { list: ['dumbbell-lateral-raise', 'machine-lateral-raise', 'cable-low-single-arm-lateral-raise'] },
    triceps: { list: ['cable-rope-pushdown', 'cable-rope-overhead-tricep-extension', 'cable-bar-pushdown'] },
    pull: { list: ['lat-pulldown', 'neutral-grip-lat-pulldown', 'machine-assisted-pull-up', 'pull-ups'] },
    row: { list: ['machine-seated-cable-row', 'chest-supported-dumbbell-row', 'barbell-bent-over-row', 'dumbbell-single-arm-row'], trained: 'barbell-bent-over-row' },
    rear: { list: ['cable-rope-face-pulls', 'reverse-pec-deck', 'dumbbell-rear-delt-fly'] },
    biceps: { list: ['dumbbell-curl', 'cable-bar-curl', 'dumbbell-hammer-curl', 'ez-bar-curl'] },
    core: { list: ['kneeling-cable-crunch', 'reverse-crunch', 'hanging-knee-raises', 'crunches'] },
    corehold: { list: ['front-plank-on-elbows', 'elbow-side-plank'] },
  },
  dumbbell: {
    squat: { list: ['dumbbell-goblet-squat', 'dumbbell-front-squat', 'dumbbell-squat', 'dumbbell-sumo-squat'], trained: 'dumbbell-front-squat' },
    hinge: { list: ['dumbbell-stiff-leg-deadlift', 'dumbbell-deadlift', 'single-leg-dumbbell-romanian-deadlift'] },
    lunge: { list: ['dumbbell-reverse-lunge', 'dumbbell-walking-lunges', 'dumbbell-bulgarian-split-squat', 'dumbbell-lateral-lunge'], trained: 'dumbbell-bulgarian-split-squat' },
    glute: { list: ['dumbbell-single-leg-hip-thrust', 'single-leg-glute-bridge', 'glute-bridge'] },
    calf: { list: ['dumbbell-single-leg-calf-raise', 'single-leg-standing-calf-raise'] },
    push: { list: ['floor-press', 'push-up', 'dumbbell-close-grip-push-up', 'dumbbell-bench-press'] },
    incline: { list: ['push-up', 'bodyweight-knee-push-ups', 'decline-push-up', 'dumbbell-incline-bench-press'] },
    press: { list: ['standing-neutral-grip-dumbbell-overhead-press', 'standing-dumbbell-overhead-press', 'arnold-press'] },
    lateral: { list: ['dumbbell-lateral-raise', 'dumbbell-seated-lateral-raises'] },
    triceps: { list: ['dumbbell-seated-overhead-tricep-extension', 'dumbbell-tricep-kickback', 'dumbbell-skullcrusher'] },
    pull: { list: ['dumbbell-single-arm-row', 'dumbbell-pullover'] },
    row: { list: ['dumbbell-row-bilateral', 'dumbbell-single-arm-row', 'chest-supported-dumbbell-row'] },
    rear: { list: ['dumbbell-rear-delt-fly', 'dumbbell-seated-rear-delt-fly'] },
    biceps: { list: ['dumbbell-curl', 'dumbbell-hammer-curl', 'zottman-curl'] },
    core: { list: ['reverse-crunch', 'dead-bug', 'dumbbell-russian-twist', 'crunches'] },
    corehold: { list: ['front-plank-on-elbows', 'elbow-side-plank'] },
  },
  body: {
    squat: { list: ['bodyweight-squat', 'squat-to-calf-raise', 'bodyweight-box-squat', 'jump-squats'], trained: 'jump-squats' },
    hinge: { list: ['glute-bridge', 'single-leg-glute-bridge', 'towel-slide-leg-curl'], trained: 'single-leg-glute-bridge' },
    lunge: { list: ['bodyweight-reverse-lunge', 'walking-lunge', 'bulgarian-split-squat', 'bodyweight-alternating-lateral-lunge'], trained: 'bulgarian-split-squat' },
    glute: { list: ['quadruped-bent-knee-hip-extension', 'fire-hydrants', 'frog-pump'] },
    calf: { list: ['single-leg-standing-calf-raise', 'bodyweight-donkey-calf-raise'] },
    push: { list: ['bodyweight-knee-push-ups', 'incline-push-up', 'push-up', 'wide-push-up'], trained: 'push-up' },
    incline: { list: ['incline-push-up', 'push-up', 'decline-push-up'], trained: 'decline-push-up' },
    press: { list: ['pike-push-up', 'incline-push-up'] },
    triceps: { list: ['bench-dips', 'diamond-push-ups'], trained: 'diamond-push-ups' },
    pull: { list: ['towel-doorframe-row', 'chin-ups', 'pull-ups'] },
    row: { list: ['backpack-row', 'towel-doorframe-row', 'inverted-row'] },
    rear: { list: ['supermans', 'prone-y-t-raises'] },
    biceps: { list: ['backpack-curls', 'towel-isometric-curls'] },
    core: { list: ['dead-bug', 'reverse-crunch', 'bicycle-crunches', 'mountain-climber'] },
    corehold: { list: ['front-plank-on-elbows', 'elbow-side-plank'] },
  },
}

/** The most important movements come first: a short session keeps the top of the list. */
const FULL: Slot[][] = [
  ['squat', 'push', 'row', 'hinge', 'corehold', 'lateral', 'biceps', 'calf'],
  ['hinge', 'press', 'pull', 'lunge', 'core', 'triceps', 'rear', 'glute'],
  ['squat', 'incline', 'row', 'glute', 'corehold', 'lateral', 'triceps', 'legcurl'],
]
const UPPER: Slot[][] = [
  ['push', 'row', 'press', 'pull', 'biceps', 'triceps', 'lateral', 'rear'],
  ['pull', 'incline', 'row', 'lateral', 'triceps', 'biceps', 'rear', 'fly'],
]
const LOWER: Slot[][] = [
  ['squat', 'hinge', 'lunge', 'corehold', 'calf', 'legcurl', 'legext'],
  ['hinge', 'squat', 'glute', 'core', 'legcurl', 'calf', 'lunge'],
]
const PUSH: Slot[] = ['push', 'press', 'incline', 'lateral', 'triceps', 'fly', 'corehold']
const PULL: Slot[] = ['pull', 'row', 'rear', 'biceps', 'core', 'glute']

const SPLITS: Record<Profile['days'], [name: string, slots: Slot[]][]> = {
  2: [['جسم كامل أ', FULL[0]], ['جسم كامل ب', FULL[1]]],
  3: [['جسم كامل أ', FULL[0]], ['جسم كامل ب', FULL[1]], ['جسم كامل ج', FULL[2]]],
  4: [['علوي أ', UPPER[0]], ['سفلي أ', LOWER[0]], ['علوي ب', UPPER[1]], ['سفلي ب', LOWER[1]]],
  5: [['دفع', PUSH], ['سحب', PULL], ['رجل', LOWER[0]], ['علوي', UPPER[1]], ['سفلي', LOWER[1]]],
}

const FOCUS: Record<Focus, Slot[]> = {
  none: [],
  chest: ['push', 'incline', 'fly'],
  back: ['pull', 'row'],
  shoulders: ['press', 'lateral', 'rear'],
  arms: ['biceps', 'triceps'],
  legs: ['squat', 'lunge', 'legext', 'legcurl'],
  glutes: ['glute', 'hinge', 'lunge'],
}

const HARD: Record<Limit, RegExp> = {
  knee: /(?<!box-)squat|lunge|leg-extension|jump|burpee|high-knees|mountain/,
  back: /barbell-(squat|deadlift|romanian|bent|overhead)|deadlift|back-extension|dumbbell-row-bilateral|russian|smith-machine-squat|hack-squat|front-squat|supermans|backpack-row/,
  shoulder: /overhead|arnold|dips|pike|barbell-(incline-)?bench|chest-fly|decline-push|incline-bench|lateral-raise|upright|pullover|pull-ups|chin-ups|y-t-raises/,
}
export const avoids = (id: string, limits: Limit[] = []) => limits.some((l) => HARD[l].test(id))
/** What takes the place of a movement when nothing gentle is left of it. */
const GENTLE: Partial<Record<Slot, Slot>> = { squat: 'glute', hinge: 'glute', lunge: 'glute', legext: 'legcurl', legcurl: 'glute', press: 'rear', lateral: 'rear', incline: 'push', fly: 'push', triceps: 'biceps', pull: 'row' }
const SPARE: Slot[] = ['row', 'push', 'glute', 'core', 'corehold', 'biceps', 'calf', 'triceps', 'rear', 'squat']

/** The week starts on Saturday. */
export const weekOrder = (days: number[]) => [...new Set(days)].sort((a, b) => ((a + 1) % 7) - ((b + 1) % 7))
const gap = (a: number, b: number) => Math.min((a - b + 7) % 7, (b - a + 7) % 7)
/** Free days with another one right before or after, also over the end of the week. */
export const crowded = (days: number[]) => days.some((a) => days.some((b) => a !== b && gap(a, b) === 1))

/** Which kind of workout stands on which day. */
function split({ days, weekdays }: Profile): [string, Slot[]][] {
  if (days !== 3 || !weekdays || weekdays.length !== 3 || !crowded(weekdays)) return SPLITS[days]
  // With days in a row the same muscles would work twice without a rest. The day that stands most alone is for everything.
  const alone = weekdays.map((d) => Math.min(...weekdays.filter((o) => o !== d).map((o) => gap(d, o))))
  const full = alone.lastIndexOf(Math.max(...alone))
  const halves: [string, Slot[]][] = [['علوي أ', UPPER[0]], ['سفلي أ', LOWER[0]]]
  return weekdays.map((_, i) => (i === full ? ['جسم كامل ب', FULL[1]] : halves.shift()!))
}

const COUNT: Record<Profile['minutes'], number> = { 30: 4, 45: 6, 60: 8 }
const MAIN = new Set<Slot>(['squat', 'hinge', 'push', 'press', 'pull', 'row', 'incline', 'lunge'])

/** Sets, repetitions and rest for one movement. */
function dose(slot: Slot, { goal, level, place, minutes }: Profile): Omit<Item, 'slot' | 'exercise'> {
  const short = minutes === 30 ? 60 : 0
  if (slot === 'corehold') return { sets: 3, min: 20, max: 45, rest: 45, timed: true }
  if (!MAIN.has(slot)) return { sets: level === 'trained' ? 3 : 2, min: goal === 'fitness' ? 12 : 10, max: goal === 'fitness' ? 20 : 15, rest: 60 }
  const sets = level === 'trained' && minutes === 60 ? 4 : 3
  // Without weights the way to make it harder is more repetitions.
  if (place === 'body') return { sets, min: 8, max: 20, rest: short || 75 }
  if (goal === 'strength') return level === 'new' ? { sets, min: 6, max: 8, rest: 120 } : { sets, min: 4, max: 6, rest: 150 }
  if (goal === 'fitness') return { sets, min: 10, max: 15, rest: short || 75 }
  return { sets, min: 8, max: 12, rest: short || 90 }
}

export function options(place: Place, slot: Slot, level: Level, limits: Limit[] = []): string[] {
  const found = MOVES[place][slot]
  if (!found) return []
  const { list, trained } = found
  const all = level === 'trained' && trained ? [trained, ...list.filter((id) => id !== trained)] : list
  return limits.length ? all.filter((id) => !avoids(id, limits)) : all
}

export function makePlan(input: Profile): Day[] {
  const profile = input.weekdays ? { ...input, weekdays: weekOrder(input.weekdays) } : input
  const { place, level, limits = [], focus = 'none' } = profile
  const wanted = FOCUS[focus]
  const used = new Map<Slot, number>()
  const has = (slot: Slot) => options(place, slot, level, limits).length > 0
  return split(profile).map(([name, slots], n) => {
    const today = new Set<string>()
    const items: Item[] = []
    const kind = slots.map((s) => (has(s) || !MOVES[place][s] ? s : GENTLE[s] ?? s)).filter(has)
    // The first two movements stay the heavy ones. Right after them comes what the person wants more of.
    const rest = kind.slice(2)
    const list = [...kind.slice(0, 2), ...rest.filter((s) => wanted.includes(s)), ...rest.filter((s) => !wanted.includes(s))]
    const size = COUNT[profile.minutes]
    for (const slot of limits.length ? [...list, ...SPARE.filter(has)] : list) {
      if (items.length >= size) break
      const choice = options(place, slot, level, limits)
      // The second time in a week is another exercise, so that the muscle is trained in two ways.
      const turn = used.get(slot) ?? 0
      const pick = [...choice.slice(turn % 2), ...choice].find((id) => !today.has(id))
      if (!pick) continue
      used.set(slot, turn + 1)
      today.add(pick)
      items.push({ slot, exercise: pick, ...dose(slot, profile) })
    }
    const day = fit({ name, items }, profile.minutes)
    // One more set for the part to focus on, from a movement that is not.
    if (wanted.length && day.items.some((i) => wanted.includes(i.slot))) {
      for (const i of day.items.filter((x) => wanted.includes(x.slot) && x.sets < 4).slice(0, 2)) {
        i.sets++
        const other = day.items.findLast((x) => !wanted.includes(x.slot) && x.sets > 2)
        if (minutes(day) > profile.minutes + 5 && other) other.sets--
      }
    }
    return profile.weekdays ? { ...day, weekday: profile.weekdays[n] } : day
  })
}

/** The 12 weeks in parts. */
export const PHASES: { from: number; to: number; name: string; said: string }[] = [
  { from: 1, to: 2, name: t('تأسيس'), said: t('وزن خفيف وحركة مظبوطة') },
  { from: 3, to: 5, name: t('بناء'), said: t('نزود العدات وبعدها الوزن') },
  { from: 6, to: 6, name: t('راحة نشطة'), said: t('مجموعات أقل عشان جسمك يستشفى') },
  { from: 7, to: 11, name: t('تقدم'), said: t('أوزان أعلى من أول البرنامج') },
  { from: 12, to: 12, name: t('ختام'), said: t('أسبوع خفيف، ونشوف وصلت لفين') },
]

/** Why the plan is as it is, in the words of the coach. Only what is true for this plan. */
export function reasons(profile: Profile, plan: Day[]): string[] {
  const { goal, level, weekdays = [], focus = 'none', limits = [], days } = profile
  const full = plan.filter((d) => d.name.startsWith('جسم كامل')).length
  const said: string[] = []
  if (full === days) said.push(weekdays.length && !crowded(weekdays) ? t('أيامك بينها راحة، فكل تمرينة هتشغل جسمك كله.') : t('كل تمرينة بتشغل جسمك كله، فكل عضلة بتاخد نصيبها أكتر من مرة.'))
  else if (days === 3) said.push(t('عندك أيام ورا بعض، فقسمتهم علوي وسفلي عشان العضلة ترتاح.'))
  else said.push(t('قسمت الجسم على الأيام عشان كل عضلة ترتاح قبل ما تشتغل تاني.'))
  if (days === 2 && crowded(weekdays)) said.push(t('اليومين ورا بعض. لو تقدر تسيب يوم بينهم هيبقى أحسن.'))
  if (goal === 'muscle') said.push(t('أوزان متوسطة وعدات من 8 لـ 12، دي أنسب حاجة لبناء العضل.'))
  if (goal === 'strength') said.push(t('أوزان أتقل وعدات أقل وراحة أطول، عشان القوة.'))
  if (goal === 'fitness') said.push(t('عدات أكتر وراحة أقصر، عشان نفسك يطول وتحرق أكتر.'))
  if (profile.place === 'body') said[said.length - 1] = t('من غير أوزان، فالزيادة هتبقى في العدات.')
  if (level === 'new') said.push(t('بدأت معاك بأسهل حركة في كل نوع.'))
  const more: Record<Focus, string> = { none: '', chest: t('الصدر'), back: t('الضهر'), shoulders: t('الكتف'), arms: t('الدراع'), legs: t('الرجل'), glutes: t('المؤخرة') }
  if (focus !== 'none') said.push(t`زودت شغل ${more[focus].toLowerCase()} وقدمته في الترتيب.`)
  if (limits.length) said.push(t`شلت التمارين اللي بتحمل على ${limits.map((l) => ({ knee: t('الركبة'), back: t('أسفل الضهر'), shoulder: t('الكتف') })[l].toLowerCase()).join(t(' و'))}. لو فيه وجع، اسأل دكتور الأول.`)
  return said
}

/** Makes a day as long as was asked for: less at the end of a long one, more sets in a short one. */
function fit(day: Day, wanted: number): Day {
  const { items } = day
  while (minutes(day) > wanted + 5 && items.length > 4) items.pop()
  while (minutes(day) > wanted + 5) {
    const most = items.filter((i) => i.sets > 2).sort((a, b) => b.sets - a.sets).at(0)
    if (!most) break
    most.sets--
  }
  while (minutes(day) < wanted - 5) {
    const least = items.filter((i) => i.sets < 4).sort((a, b) => a.sets - b.sets).at(0)
    if (!least) break
    least.sets++
  }
  return day
}

/** About how long a day takes, with five minutes to warm up. */
export function minutes(day: Day) {
  const seconds = day.items.reduce((sum, i) => sum + i.sets * ((i.timed ? i.max : i.max * 3.5) + i.rest) + 45, 300)
  return Math.round(seconds / 300) * 5
}
