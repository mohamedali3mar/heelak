import type { ComponentChildren } from 'preact'
import { GOAL_SETS } from './extras'
import { setsDone, WEEKDAYS, type Session, type WeekDay } from './coach'
import { base, date, Icon, number } from './ui'

/** How far things are, as a bar that gets loaded: every part that is done is one more plate. */
export function Loading({ parts, now = -1, label }: { parts: number[]; now?: number; label: string }) {
  return (
    <div class="loading" role="img" aria-label={label}>
      {parts.map((share, i) => (
        <i key={i} class={`${i === now ? 'now' : ''} ${share >= 1 ? 'on' : ''}`}>
          <b style={{ height: `${share * 100}%` }} />
        </i>
      ))}
    </div>
  )
}

/** The week as one long bar, Saturday first. The days of the plan are empty places, and a workout puts a plate there. */
export function WeekBar({ days, done, wanted }: { days: WeekDay[]; done: number; wanted: number }) {
  return (
    <section class="weekbar">
      <header>
        <h2>{done >= wanted ? 'البار اتقفل!' : done ? `فاضل ${wanted - done === 1 ? 'طارة' : wanted - done === 2 ? 'طارتين' : `${wanted - done} طارات`}` : 'بار الأسبوع فاضي'}</h2>
        <b class="num">{done}/{wanted}</b>
      </header>
      <ol>
        {days.map((d, i) => (
          <li key={d.weekday} style={{ '--i': i }} class={`${d.wanted ? 'wanted' : ''} ${d.done ? 'done' : ''} ${d.today ? 'today' : ''}`} aria-label={`${WEEKDAYS[d.weekday]}: ${d.done ? 'اتمرنت' : d.wanted ? 'ميعاد تمرين' : 'راحة'}${d.today ? '، النهارده' : ''}`}>
            <i />
            <span>{WEEKDAYS[d.weekday]}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

const SEEN = {
  front: ['chest', 'back', 'shoulders', 'arms', 'core', 'legs', 'glutes'],
  back: ['back', 'shoulders', 'arms', 'core', 'legs', 'glutes'],
}
const KEYS: Record<string, string> = { الصدر: 'chest', الضهر: 'back', الكتف: 'shoulders', الدراع: 'arms', الرجل: 'legs', المؤخرة: 'glutes', البطن: 'core' }

/** The body from the front and from behind. A part shines more with every set of the week. */
export function BodyMap({ muscles, sex }: { muscles: { name: string; sets: number }[]; sex: string }) {
  const lit = Object.fromEntries(muscles.map((m) => [KEYS[m.name], m.sets ? 0.35 + 0.65 * Math.min(1, m.sets / GOAL_SETS) : 0]))
  const worked = muscles.filter((m) => m.sets).map((m) => m.name)
  return (
    <div class="bodymap" role="img" aria-label={worked.length ? `اشتغل الأسبوع ده: ${worked.join('، ')}` : 'لسه مفيش عضلة اشتغلت الأسبوع ده'}>
      {(['front', 'back'] as const).map((view) => (
        <div key={view}>
          <img src={`${base}muscles/body-${sex}-${view}.webp`} alt="" loading="lazy" />
          {SEEN[view].filter((p) => lit[p]).map((p, i) => <img key={p} class="lit" src={`${base}muscles/body-${sex}-${view}-${p}.webp`} alt="" style={{ '--lit': lit[p], '--i': i }} />)}
        </div>
      ))}
    </div>
  )
}

/** One line of the receipt: the best set says enough. */
export function lines(session: Session, name: (id: string) => string) {
  return session.entries.filter((e) => e.logs.length).map((e) => {
    const top = e.logs.reduce((a, b) => (b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a))
    return { name: name(e.exercise), what: `${e.logs.length}×${top.reps}${e.timed ? 'ث' : ''}`, kg: top.weight ? `${number(top.weight)} كجم` : 'جسمك' }
  })
}

/** The workout as a receipt that comes out of the machine. */
export function Receipt({ session, name, kg, time, better, children }: { session: Session; name: (id: string) => string; kg: number; time: number; better: string[]; children?: ComponentChildren }) {
  return (
    <div class="receipt">
      <div class="paper">
        <header>
          <strong>فاتورة تمرينة</strong>
          <small>{date(session.start)}</small>
          <small>{session.name}</small>
        </header>
        <ul>
          {lines(session, name).map((l, i) => (
            <li key={i}><span>{l.name}{better.includes(l.name) && <em>رقم جديد</em>}</span><bdi>{l.what}</bdi><b>{l.kg}</b></li>
          ))}
        </ul>
        <dl>
          <div><dt>المجموعات</dt><dd>{setsDone(session)}</dd></div>
          <div><dt>الوقت</dt><dd>{time} دقيقة</dd></div>
          {kg > 0 && <div class="sum"><dt>الإجمالي</dt><dd>{number(kg)} كجم</dd></div>}
        </dl>
        <i class="code" aria-hidden="true" />
        <p>خالص بالعرق. المرتجعات مش مقبولة.</p>
        {children}
      </div>
    </div>
  )
}

/** A strip of tape across the picture. The words run on it. */
export const Tape = ({ words }: { words: string[] }) => (
  <div class="tape" aria-hidden="true">
    <div>{[0, 1].map((n) => <span key={n}>{words.map((w) => <b key={w}>{w}<i /></b>)}</span>)}</div>
  </div>
)

/** The button in the middle of the menu. */
export const PlateButton = ({ onClick, busy }: { onClick: () => void; busy: boolean }) => (
  <button class={`go-plate ${busy ? 'busy' : ''}`} aria-label={busy ? 'كمل التمرينة' : 'ابدأ تمرينة النهارده'} onClick={onClick}>
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="49" fill="#c22f1a" />
      <circle cx="50" cy="50" r="45" fill="#ff4b33" />
      <circle cx="50" cy="50" r="34" fill="none" stroke="#c22f1a" stroke-width="3" />
      <path d="M50 5a45 45 0 0 1 39 22" fill="none" stroke="#ff9a8a" stroke-width="3" stroke-linecap="round" />
      <circle cx="50" cy="50" r="23" fill="#ffc933" />
    </svg>
    <Icon name="play" />
  </button>
)
