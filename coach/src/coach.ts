import type { Equipment } from './catalog'
import type { Day, Item, Profile } from './programs'
import { english, t } from './lang'

export interface SetLog {
  weight: number
  reps: number
}
export interface Entry extends Item {
  logs: SetLog[]
}
export interface Session {
  id: number
  name: string
  /** The day of the plan, or -1 for a short extra session. */
  day: number
  start: number
  end?: number
  entries: Entry[]
}
export interface State {
  profile: Profile | null
  plan: Day[]
  planStart: number
  sessions: Session[]
  active: Session | null
  /** Index of the open exercise of the active session. */
  at: number
  restUntil: number
  restFor: number
  weights: { date: number; kg: number }[]
  /** The best of one minute, by exercise. */
  dares: Record<string, number>
}

export const DAY = 86_400_000
export const WEEKS = 12

/** Midnight of the Saturday that starts the week. */
export function weekStart(time: number) {
  const d = new Date(time)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 1) % 7))
  return d.getTime()
}

/** Calendar days, so that a change of the clock does not matter. */
export function daysBetween(from: number, to: number) {
  const day = (t: number) => {
    const d = new Date(t)
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY
  }
  return day(to) - day(from)
}

export function planWeek(state: Pick<State, 'planStart'>, now: number) {
  return Math.min(WEEKS, Math.max(1, Math.floor(daysBetween(weekStart(state.planStart), now) / 7) + 1))
}

/** An easier week in the middle and at the end of the plan. */
export const isEasyWeek = (week: number) => week === 6 || week === 12

export function sessionsInWeek(sessions: Session[], now: number) {
  const start = weekStart(now)
  return sessions.filter((s) => s.start >= start && s.start <= now)
}
/** Extra sessions are welcome, but they do not take the place of a day of the plan. */
export const planned = (sessions: Session[]) => sessions.filter((s) => s.day >= 0)

/** Weeks in a row with training. A week that has just begun does not break it. */
export function streak(sessions: Session[], now: number) {
  const weeks = new Set(sessions.map((s) => weekStart(s.start)))
  let week = weekStart(now)
  const back = (t: number) => weekStart(t - DAY)
  if (!weeks.has(week)) week = back(week)
  let count = 0
  while (weeks.has(week)) {
    count++
    week = back(week)
  }
  return count
}

export function nextDay({ sessions, plan, planStart }: State) {
  const last = planned(sessions).filter((s) => s.start >= planStart).at(-1)
  return last && plan.length ? (last.day + 1) % plan.length : 0
}

/** English names are too long for a row of seven. */
export const shortDay = (day: number) => english ? WEEKDAYS[day].slice(0, 3) : WEEKDAYS[day]
export const WEEKDAYS = [t('الحد'), t('الاتنين'), t('التلات'), t('الأربع'), t('الخميس'), t('الجمعة'), t('السبت')]
export interface WeekDay {
  weekday: number
  start: number
  /** A day of the plan stands here. */
  wanted: boolean
  done: boolean
  today: boolean
}
/** The seven days from Saturday, with what was planned and what was done. */
export function weekDays(state: Pick<State, 'plan' | 'sessions'>, now: number): WeekDay[] {
  const first = weekStart(now)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(first)
    d.setDate(d.getDate() + i)
    const start = d.getTime()
    return {
      weekday: d.getDay(), start,
      wanted: state.plan.some((p) => p.weekday === d.getDay()),
      done: planned(state.sessions).some((s) => daysBetween(s.start, start) === 0),
      today: daysBetween(start, now) === 0,
    }
  })
}

/**
 * What today is for. A missed day is not lost: it can be done on a free day of the same week,
 * and the next one of the plan is always the one that comes now.
 */
export function today(state: State, now: number): { train: boolean; missed: boolean; next: number | null } {
  const { profile, plan, sessions } = state
  const scheduled = plan.some((d) => d.weekday !== undefined)
  const week = sessionsInWeek(planned(sessions), now)
  const done = week.length
  const trained = week.some((s) => daysBetween(s.start, now) === 0)
  const full = Boolean(profile) && done >= profile!.days
  const days = weekDays(state, now)
  let next: number | null = null
  if (scheduled) {
    for (let i = 1; i <= 7 && next === null; i++) {
      const d = new Date(now)
      d.setDate(d.getDate() + i)
      if (plan.some((p) => p.weekday === d.getDay())) next = d.getDay()
    }
  }
  if (trained || full) return { train: false, missed: false, next }
  if (!scheduled || !sessions.length) return { train: true, missed: false, next }
  // Days before the plan began were not missed.
  const past = days.filter((d) => d.wanted && !d.today && d.start < now && daysBetween(state.planStart, d.start) >= 0).length
  const wanted = days.some((d) => d.today && d.wanted)
  const missed = !wanted && past > done
  return { train: wanted || missed, missed, next }
}

/** The logs of an exercise, the oldest first. */
export function history(sessions: Session[], exercise: string) {
  return sessions.flatMap((s) => s.entries.filter((e) => e.exercise === exercise && e.logs.length).map((e) => ({ date: s.start, entry: e })))
}

const LEGS = new Set(['squat', 'hinge', 'glute'])
export function increment(item: Pick<Item, 'slot'>, equipment: Equipment) {
  if (equipment === 'dumbbell' || equipment === 'kettlebell') return 2
  return equipment === 'barbell' && LEGS.has(item.slot) ? 5 : 2.5
}

const round = (kg: number, step: number) => Math.max(0, Math.round(kg / step) * step)

export type Advice = 'first' | 'body' | 'up' | 'same' | 'down' | 'back'
export interface Target {
  weight: number
  reps: number
  advice: Advice
}

/**
 * Double progression: first more repetitions with the same weight, then more weight.
 * After two sessions below the range, or a long break, the weight goes down by a tenth.
 */
export function target(sessions: Session[], item: Item, equipment: Equipment, now: number): Target {
  const past = history(sessions, item.exercise)
  const last = past.at(-1)
  if (!last) return { weight: 0, reps: item.min, advice: 'first' }
  const step = increment(item, equipment)
  const logs = last.entry.logs
  const weight = Math.max(...logs.map((l) => l.weight))
  const least = Math.min(...logs.map((l) => l.reps))
  const more = Math.min(item.max, Math.max(item.min, least + (item.timed ? 5 : 1)))
  if (!weight) return { weight: 0, reps: more, advice: 'body' }
  const lighter = () => Math.min(weight - step, round(weight * 0.9, step))
  if (daysBetween(last.date, now) > 14 && weight > step) return { weight: lighter(), reps: item.min, advice: 'back' }
  const full = logs.length >= last.entry.sets && logs.every((l) => l.weight === weight)
  if (full && least >= item.max) return { weight: weight + step, reps: item.min, advice: 'up' }
  const failed = (e: Entry) => Math.max(...e.logs.map((l) => l.reps)) < item.min
  const before = past.at(-2)
  if (before && failed(last.entry) && failed(before.entry) && weight > step) return { weight: lighter(), reps: item.min, advice: 'down' }
  return { weight, reps: more, advice: 'same' }
}

/** The weight that could be lifted once, by the formula of Epley. */
export const oneRep = ({ weight, reps }: SetLog) => (reps <= 1 ? weight : weight * (1 + reps / 30))

export const best = (logs: SetLog[]) => Math.max(0, ...logs.map(oneRep))

/** Exercises of the session that were better than ever before. The first time does not count. */
export function records(before: Session[], session: Session) {
  return session.entries.filter((entry) => {
    const past = history(before, entry.exercise).flatMap((h) => h.entry.logs)
    if (!past.length || !entry.logs.length) return false
    const top = (logs: SetLog[]) => best(logs) || Math.max(...logs.map((l) => l.reps))
    return top(entry.logs) > top(past) + 0.01
  })
}

export const setsDone = (s: Session) => s.entries.reduce((sum, e) => sum + e.logs.length, 0)

export function startSession(state: State, day: number, now: number): Session {
  const easy = isEasyWeek(planWeek(state, now))
  return {
    id: now,
    day,
    name: state.plan[day].name,
    start: now,
    entries: state.plan[day].items.map((item) => ({ ...item, sets: easy ? Math.max(2, item.sets - 1) : item.sets, logs: [] })),
  }
}

/** What the coach says on the first screen. */
export function message(state: State, now: number): string {
  const { sessions, profile } = state
  if (!profile) return ''
  const last = sessions.at(-1)
  if (!last) return t('أول تمرينة. خليك على وزن سهل وركز على شكل الحركة، والزيادة هتيجي لوحدها.')
  const gap = daysBetween(last.start, now)
  const done = sessionsInWeek(planned(sessions), now).length
  const left = profile.days - done
  const week = planWeek(state, now)
  if (gap === 0) return t('تمرينة النهارده اتسجلت. كُل كويس ونام كويس، العضلة بتكبر في الراحة.')
  if (gap > 14) return t`بقالك ${gap} يوم من غير تمرين. ولا يهمك، قللتلك الأوزان شوية عشان ترجع بالراحة.`
  if (gap >= 5) return t`آخر تمرينة كانت من ${gap} أيام. كمل من مكانك، مش محتاج تعوض اللي فات.`
  if (left <= 0) return t('خلصت تمارين الأسبوع كلها. خد راحتك، ولو عاوز تتحرك امشي نص ساعة.')
  if (isEasyWeek(week)) return t('ده أسبوع خفيف: مجموعات أقل بنفس الأوزان، عشان جسمك يستشفى.')
  if (gap === 1 && profile.days <= 3) return t('اتمرنت امبارح. لو جسمك تعبان، يوم راحة هيفيدك أكتر.')
  if (left === 2) return t('فاضلك تمرينتين الأسبوع ده.')
  return left === 1 ? t('فاضلك تمرينة واحدة وتقفل الأسبوع.') : t`فاضلك ${left} تمارين الأسبوع ده.`
}
