import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { find, readCatalog } from '../src/catalog'
import { DAY, message, nextDay, planned, planWeek, records, startSession, streak, target, today, weekDays, weekStart, type Session, type SetLog, type State } from '../src/coach'
import { calendar } from '../src/remind'
import { adjust, journey, lifted, loadBar, muscleWeek, quickItems, quickSession, rested, scene, SPINS, THINGS } from '../src/extras'
import { avoids, crowded, makePlan, minutes, MOVES, reasons, type Focus, type Item, type Limit, type Profile } from '../src/programs'

const root = new URL('../../', import.meta.url)
const all = readCatalog(JSON.parse(readFileSync(new URL('coach/public/catalog.json', root), 'utf8')))
const byId = new Map(all.map((e) => [e.id, e]))
const now = new Date(2026, 11, 30, 18).getTime() // a Wednesday

const profiles = (['muscle', 'strength', 'fitness'] as const).flatMap((goal) =>
  (['new', 'trained'] as const).flatMap((level) =>
    (['gym', 'dumbbell', 'body'] as const).flatMap((place) =>
      ([2, 3, 4, 5] as const).flatMap((days) => ([30, 45, 60] as const).map((min): Profile => ({ goal, level, place, days, minutes: min, sex: 'male' }))),
    ),
  ),
)

describe('catalog', () => {
  it('has an Arabic name for every exercise', () => {
    expect(all).toHaveLength(JSON.parse(readFileSync(new URL('data/catalog.json', root), 'utf8')).length)
    for (const e of all) expect(e.name, e.id).toMatch(/[\u0600-\u06ff]/)
    expect(new Set(all.map((e) => e.name)).size).toBe(all.length)
  })
  it('finds with other spellings and in English', () => {
    expect(find(all, 'أرنولد')[0].id).toBe('arnold-press')
    expect(find(all, 'ارنولد')[0].id).toBe('arnold-press')
    expect(find(all, 'bench press').length).toBeGreaterThan(5)
    expect(find(all, 'xyz')).toHaveLength(0)
  })
})

describe('plans', () => {
  it('only uses exercises that exist, with a clip for both bodies', () => {
    for (const id of new Set(Object.values(MOVES).flatMap((p) => Object.values(p).flatMap((o) => [...o.list, o.trained ?? o.list[0]])))) {
      expect(byId.has(id), id).toBe(true)
      for (const sex of ['male', 'female']) expect(existsSync(new URL(`data/clips/${id}-${sex}.bin`, root)), id).toBe(true)
    }
  })
  it('fits the equipment', () => {
    for (const o of Object.values(MOVES.body)) for (const id of o.list) expect(byId.get(id)!.equipment, id).toBe('body')
    for (const o of Object.values(MOVES.dumbbell)) for (const id of o.list) expect(['body', 'dumbbell'], id).toContain(byId.get(id)!.equipment)
  })
  it.each(profiles)('$goal $level $place $days days $minutes min', (profile) => {
    const plan = makePlan(profile)
    expect(plan).toHaveLength(profile.days)
    for (const day of plan) {
      expect(day.items.length).toBeGreaterThanOrEqual(4)
      expect(new Set(day.items.map((i) => i.exercise)).size).toBe(day.items.length)
      expect(Math.abs(minutes(day) - profile.minutes), `${day.name}: ${minutes(day)}`).toBeLessThanOrEqual(10)
    }
    const slots = new Set(plan.flatMap((d) => d.items.map((i) => i.slot)))
    for (const slot of ['squat', 'hinge', 'push', 'row'] as const) expect(slots, slot).toContain(slot)
  })
})

const item: Item = { slot: 'push', exercise: 'barbell-bench-press', sets: 3, min: 8, max: 12, rest: 90 }
const session = (daysAgo: number, logs: SetLog[], day = 0): Session => {
  const start = now - daysAgo * DAY
  return { id: start, name: 'x', day, start, end: start + 1, entries: [{ ...item, logs }] }
}
const three = (weight: number, reps: number) => [1, 2, 3].map(() => ({ weight, reps }))
const next = (...sessions: Session[]) => target(sessions, item, 'barbell', now)

describe('progression', () => {
  it('starts without a weight', () => expect(next()).toEqual({ weight: 0, reps: 8, advice: 'first' }))
  it('adds a repetition', () => expect(next(session(3, three(40, 9)))).toEqual({ weight: 40, reps: 10, advice: 'same' }))
  it('adds weight at the top', () => expect(next(session(3, three(40, 12)))).toEqual({ weight: 42.5, reps: 8, advice: 'up' }))
  it('adds no weight when a set is missing', () => expect(next(session(3, three(40, 12).slice(1))).advice).toBe('same'))
  it('goes down after two bad days, not after one', () => {
    expect(next(session(3, three(40, 6))).advice).toBe('same')
    const t = next(session(6, three(40, 6)), session(3, three(40, 5)))
    expect(t.advice).toBe('down')
    expect(t.weight).toBeLessThan(40)
  })
  it('is lighter after a break', () => expect(next(session(20, three(40, 12)))).toMatchObject({ advice: 'back', weight: 35 }))
  it('never suggests a negative weight', () => expect(next(session(20, three(2.5, 8))).weight).toBeGreaterThan(0))
  it('counts repetitions without weight', () => expect(next(session(3, three(0, 10)))).toEqual({ weight: 0, reps: 11, advice: 'body' }))
})

describe('follow-up', () => {
  const profile: Profile = { goal: 'muscle', level: 'new', place: 'gym', days: 3, minutes: 45, sex: 'male' }
  const state = (sessions: Session[], planStart = now - 20 * DAY): State => ({ profile, plan: makePlan(profile), planStart, sessions, active: null, at: 0, restUntil: 0, restFor: 0, weights: [], dares: {} })

  it('starts the week on Saturday', () => {
    expect(new Date(weekStart(now)).getDay()).toBe(6)
    expect(weekStart(weekStart(now))).toBe(weekStart(now))
  })
  it('counts weeks in a row', () => {
    expect(streak([], now)).toBe(0)
    expect(streak([session(14, []), session(7, []), session(0, [])], now)).toBe(3)
    expect(streak([session(7, [])], now)).toBe(1)
    expect(streak([session(21, []), session(0, [])], now)).toBe(1)
  })
  it('goes to the next day of the plan', () => {
    expect(nextDay(state([]))).toBe(0)
    expect(nextDay(state([session(1, [], 1)]))).toBe(2)
    expect(nextDay(state([session(1, [], 2)]))).toBe(0)
    expect(nextDay(state([session(30, [], 1)]))).toBe(0)
  })
  it('has fewer sets in an easy week', () => {
    const start = weekStart(now) - 35 * DAY
    expect(planWeek({ planStart: start }, now)).toBe(6)
    expect(startSession(state([], start), 0, now).entries[0].sets).toBe(2)
  })
  it('finds records, but not on the first time', () => {
    expect(records([], session(0, three(40, 10)))).toHaveLength(0)
    expect(records([session(3, three(40, 9))], session(0, three(40, 10)))).toHaveLength(1)
    expect(records([session(3, three(40, 10))], session(0, three(40, 10)))).toHaveLength(0)
  })
  it('always says something', () => {
    for (const gap of [0, 1, 2, 5, 15]) expect(message(state([session(gap, three(40, 10))]), now)).not.toBe('')
    expect(message(state([session(20, [])]), now)).toContain('20')
  })
})

describe('extras', () => {
  const day = makePlan(profiles[0])[0].items
  const done = (exercise: string, slot: Item['slot'], weight: number, daysAgo = 0): Session => ({ id: 1, name: '', day: 0, start: now - daysAgo * DAY, entries: [{ ...item, slot, exercise, logs: [{ weight, reps: 10 }] }] })

  it('changes the workout with the mood and leaves the plan alone', () => {
    const before = JSON.stringify(day)
    expect(adjust(day, 'good')).toBe(day)
    adjust(day, 'tired').forEach((i, n) => expect(i.sets).toBe(Math.max(2, day[n].sets - 1)))
    expect(adjust(day, 'hurry')).toHaveLength(3)
    expect(minutes({ name: '', items: adjust(day, 'hurry') })).toBeLessThan(minutes({ name: '', items: day }))
    expect(JSON.stringify(day)).toBe(before)
  })
  it('gives three known exercises for every turn of the wheel', () => {
    for (const profile of profiles) for (let spin = 0; spin < SPINS.length; spin++) for (let turn = 0; turn < 5; turn++) {
      const items = quickItems(spin, profile, turn)
      expect(new Set(items.map((i) => i.exercise)).size).toBe(3)
      for (const i of items) expect(byId.has(i.exercise)).toBe(true)
      expect(minutes({ name: '', items })).toBeLessThanOrEqual(20)
    }
  })
  it('lets tired parts rest', () => {
    const chest = SPINS.findIndex((s) => s.name === 'صدر')
    expect(rested([], now)).toHaveLength(SPINS.length)
    expect(rested([done('push-up', 'push', 0, 1)], now)).not.toContain(chest)
    expect(rested([done('push-up', 'push', 0, 2)], now)).toContain(chest)
  })
  it('does not count a short session as a day of the plan', () => {
    const plan = makePlan(profiles[0])
    const quick = quickSession(0, profiles[0], 0, now)
    expect(planned([quick])).toHaveLength(0)
    expect(nextDay({ sessions: [done('push-up', 'push', 0, 1), quick], plan, planStart: now - 9 * DAY } as unknown as State)).toBe(1)
  })
  it('adds up the kilos of both hands', () => {
    expect(lifted([done('barbell-squat', 'squat', 50)], byId)).toBe(500)
    expect(lifted([done('dumbbell-curl', 'biceps', 10)], byId)).toBe(200)
    expect(lifted([done('dumbbell-goblet-squat', 'squat', 10)], byId)).toBe(100)
  })
  it('knows the next thing to lift', () => {
    expect(journey(0)).toMatchObject({ passed: undefined, next: THINGS[0], share: 0 })
    expect(journey(27).passed).toBe(THINGS[0])
    expect(journey(1e9)).toMatchObject({ passed: THINGS.at(-1), next: undefined, share: 1 })
  })
  it('counts the sets of the main muscles', () => {
    const week = muscleWeek([done('barbell-bench-press', 'push', 40)], byId)
    expect(week.find((m) => m.name === 'الصدر')!.sets).toBe(1)
    expect(week.find((m) => m.name === 'الرجل')!.sets).toBe(0)
  })
  it('loads the bar', () => {
    expect(loadBar(15)).toBeNull()
    expect(loadBar(20)).toEqual({ plates: [], off: 0 })
    expect(loadBar(102.5)).toEqual({ plates: [25, 15, 1.25], off: 0 })
    expect(loadBar(61)).toEqual({ plates: [20], off: 1 })
  })
})

describe('planner', () => {
  const base: Profile = { goal: 'muscle', level: 'new', place: 'gym', days: 3, minutes: 45, sex: 'male' }
  const limitSets: Limit[][] = [['knee'], ['back'], ['shoulder'], ['knee', 'back'], ['back', 'shoulder'], ['knee', 'back', 'shoulder']]

  it('puts the workouts on the chosen days, Saturday first', () => {
    const plan = makePlan({ ...base, weekdays: [3, 6, 1] })
    expect(plan.map((d) => d.weekday)).toEqual([6, 1, 3])
    expect(plan.every((d) => d.name.startsWith('جسم كامل'))).toBe(true)
  })
  it('divides the body when days follow each other', () => {
    const plan = makePlan({ ...base, weekdays: [6, 0, 3] })
    expect(plan.map((d) => d.name)).toEqual(['علوي أ', 'سفلي أ', 'جسم كامل ب'])
    expect(crowded([6, 0, 3])).toBe(true)
    expect(crowded([5, 6])).toBe(true)
    expect(crowded([6, 1, 3])).toBe(false)
  })
  it('never works the same main movement on two days in a row with four days', () => {
    for (const weekdays of [[6, 0, 1, 2], [6, 0, 2, 3], [0, 1, 3, 4]]) {
      const plan = makePlan({ ...base, days: 4, weekdays })
      plan.forEach((d, i) => {
        const next = plan[i + 1]
        if (next && (next.weekday! - d.weekday! + 7) % 7 === 1) expect(d.items.some((a) => next.items.some((b) => a.slot === b.slot && a.slot !== 'corehold'))).toBe(false)
      })
    }
  })
  it('keeps away from what hurts and still fills the day', () => {
    for (const profile of profiles) for (const limits of limitSets) {
      const plan = makePlan({ ...profile, limits })
      for (const day of plan) {
        const what = `${profile.place} ${profile.days}/${profile.minutes} ${limits.join('+')} ${day.name}`
        expect(day.items.length, what).toBeGreaterThanOrEqual(4)
        expect(new Set(day.items.map((i) => i.exercise)).size, what).toBe(day.items.length)
        expect(day.items.some((i) => avoids(i.exercise, limits)), what).toBe(false)
        expect(Math.abs(minutes(day) - profile.minutes), `${what}: ${minutes(day)}`).toBeLessThanOrEqual(15)
      }
      for (let spin = 0; spin < SPINS.length; spin++) expect(quickItems(spin, { ...profile, limits }, 1).filter((i) => !avoids(i.exercise, limits)), `${limits} ${spin}`).toHaveLength(3)
    }
  })
  it('gives more to the part in focus', () => {
    const chest = (focus: Focus) => muscleWeek(makePlan({ ...base, days: 4, focus }).map((d) => ({ id: 1, name: '', day: 0, start: now, entries: d.items.map((i) => ({ ...i, logs: Array.from({ length: i.sets }, () => ({ weight: 1, reps: 1 })) })) })), byId).find((m) => m.name === 'الصدر')!.sets
    expect(chest('chest')).toBeGreaterThan(chest('none'))
    for (const profile of profiles) for (const focus of ['chest', 'back', 'shoulders', 'arms', 'legs', 'glutes'] as const)
      for (const day of makePlan({ ...profile, focus })) expect(Math.abs(minutes(day) - profile.minutes), `${focus} ${JSON.stringify(profile)}`).toBeLessThanOrEqual(15)
  })
  it('knows what today is for', () => {
    // now is a Wednesday. The plan: Saturday, Monday, Wednesday.
    const plan = makePlan({ ...base, weekdays: [6, 1, 3] })
    const state = (sessions: Session[], p = plan): State => ({ profile: base, plan: p, planStart: now - 20 * DAY, sessions, active: null, at: 0, restUntil: 0, restFor: 0, weights: [], dares: {} })
    const s = (ago: number) => session(ago, [{ weight: 1, reps: 1 }])
    expect(today(state([]), now)).toMatchObject({ train: true, missed: false })
    expect(today(state([s(4), s(2)]), now)).toMatchObject({ train: true, missed: false, next: 6 })
    expect(today(state([s(4), s(2), s(0)]), now)).toMatchObject({ train: false, next: 6 })
    expect(today(state([s(3)]), now - DAY)).toMatchObject({ train: true, missed: true, next: 3 })
    expect(today(state([s(3), s(1)]), now - DAY)).toMatchObject({ train: false, next: 3 })
    expect(today(state([s(9)], makePlan(base)), now)).toMatchObject({ train: true, next: null })
    const week = weekDays(state([s(4)]), now)
    expect(week.map((d) => d.weekday)).toEqual([6, 0, 1, 2, 3, 4, 5])
    expect(week.filter((d) => d.done)).toHaveLength(1)
    expect(week.find((d) => d.today)!.wanted).toBe(true)
  })
  it('explains every plan', () => {
    for (const profile of profiles) expect(reasons(profile, makePlan(profile)).length).toBeGreaterThanOrEqual(2)
  })
})

describe('reminders', () => {
  it('starts on the next free day and repeats for the whole plan', () => {
    const file = calendar([6, 1, 3], '19:00', now)
    expect(file).toContain('DTSTART:20261230T190000')
    expect(calendar([6, 1], '07:30', now)).toContain('DTSTART:20270102T073000')
    expect(file).toContain('BYDAY=SA,MO,WE;COUNT=36')
    expect(file.split('\r\n').every((l) => !l.includes('\n'))).toBe(true)
  })
})

describe('pictures', () => {
  it('shows a day with the same person as the model', () => {
    const names = new Set(profiles.flatMap((p) => makePlan(p)).map((d) => d.name))
    for (const name of names) for (const sex of ['male', 'female'] as const) {
      const picture = scene({ name }, sex)
      expect(picture).toMatch(new RegExp(`-${sex}$`))
      expect(existsSync(new URL(`coach/public/art/${picture}.webp`, root)), picture).toBe(true)
    }
  })
})
