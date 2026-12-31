import { useEffect, useRef, useState } from 'preact/hooks'
import type { Exercise } from './catalog'
import { increment, records, setsDone, target, type Entry, type Session, type Target } from './coach'
import { journey, lifted, loadBar } from './extras'
import { home, useLayer } from './nav'
import { avoids, options, type Item, type Place, type Profile } from './programs'
import { Stage } from './Stage'
import { get, set, useStore } from './store'
import { Loading, Receipt } from './shapes'
import { shareCard } from './share'
import { tick, wakeSound, whistle } from './sound'
import { art, count, digits, Icon, number, Plate, range, REPS, Row, Sheet, SETS } from './ui'
import { askToNotify, buzz, restNotice } from './native'
import { t } from './lang'

const TOOLS: Record<Place, string[]> = {
  gym: ['machine', 'cable', 'barbell', 'dumbbell', 'body', 'kettlebell', 'band'],
  dumbbell: ['dumbbell', 'body'],
  body: ['body'],
}

/** Other exercises for the same movement: the ones of the plan first, then the ones for the same muscle. */
export function alternatives(all: Exercise[], profile: Profile, item: Item, taken: string[]) {
  const muscle = all.find((e) => e.id === item.exercise)?.muscles[0]?.name
  const planned = options(profile.place, item.slot, profile.level, profile.limits)
  const same = all.filter((e) => TOOLS[profile.place].includes(e.equipment) && e.muscles[0]?.name === muscle && !avoids(e.id, profile.limits)).map((e) => e.id)
  return [...new Set([...planned, ...(item.timed ? [] : same)])].filter((id) => !taken.includes(id)).slice(0, 16)
}

const ADVICE: Record<Target['advice'], (to: Target, item: Item, dumbbell: boolean) => string> = {
  first: () => t('أول مرة: اختار وزن تقدر تعمل بيه 5 عدات زيادة عن المطلوب.'),
  body: (to, i) => (i.timed ? t`حاول توصل ${to.reps} ثانية.` : t`حاول توصل ${count(to.reps, REPS)} في كل مجموعة.`),
  up: (to, _, d) => t`قفلت العدات كلها. زود الوزن لـ ${number(to.weight)} كجم${d ? t(' للدمبل الواحد') : ''}.`,
  same: (to) => t`نفس الوزن، وحاول توصل ${count(to.reps, REPS)}.`,
  down: (to) => t`الوزن كان تقيل مرتين ورا بعض. انزل لـ ${number(to.weight)} كجم وظبط الأداء.`,
  back: (to) => t`راجع بعد غياب. ابدأ بـ ${number(to.weight)} كجم وارجع بالراحة.`,
}

/** Fills the screen with the plate while resting. It can be made small to see the exercise. */
function Rest({ next, tip }: { next: string; tip?: string }) {
  const { restUntil, restFor } = useStore()
  const [now, setNow] = useState(Date.now())
  const [small, setSmall] = useState(false)
  useEffect(() => {
    if (!restUntil) return
    setNow(Date.now())
    let last = -1
    const timer = setInterval(() => {
      const t = Date.now()
      setNow(t)
      const secs = Math.ceil((restUntil - t) / 1000)
      if (secs !== last && secs > 0 && secs <= 3) tick()
      last = secs
      if (t < restUntil) return
      clearInterval(timer)
      // After a long time in the background nobody waits for the sound any more.
      if (t - restUntil < 5000) whistle()
      set({ restUntil: 0 })
    }, 250)
    return () => clearInterval(timer)
  }, [restUntil])
  // With the phone in the pocket the system says that the rest is over.
  useEffect(() => {
    if (!restUntil) return
    void askToNotify()
    const turn = () => void restNotice(document.hidden ? restUntil : 0, next)
    document.addEventListener('visibilitychange', turn)
    return () => document.removeEventListener('visibilitychange', turn)
  }, [restUntil, next])
  // The back button makes the timer small. The workout stays open.
  useLayer(Boolean(restUntil) && !small, () => setSmall(true))
  if (!restUntil) return null
  const left = Math.max(0, Math.ceil((restUntil - now) / 1000))
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
  const longer = () => set({ restUntil: restUntil + 30_000, restFor: restFor + 30 })
  const skip = () => set({ restUntil: 0 })
  if (small) {
    return (
      <div class="rest small">
        <button class="clock" aria-label={t('كبر عداد الراحة')} onClick={() => setSmall(false)}>{t('راحة')}{' '}<output role="timer">{clock}</output></button>
        <button onClick={longer}>+30</button>
        <button class="go" onClick={skip}>{t('كمل')}</button>
      </div>
    )
  }
  return (
    <div class={`rest ${left <= 3 ? 'last' : ''}`} style={{ '--left': left / Math.max(1, restFor) }}>
      <button class="icon" aria-label={t('صغر العداد وشوف التمرين')} onClick={() => setSmall(true)}><Icon name="shrink" /></button>
      <h2>{t('خد')}{' '}<mark>{t('نفسك')}</mark></h2>
      <Plate share={left / Math.max(1, restFor)} label={t('الراحة اللي فاضلة')}><output role="timer" class="num">{clock}</output></Plate>
      <div class="then">
        <small>{t('اللي جاي')}</small>
        <strong>{next}</strong>
        {tip && <p>{t('خد بالك:')}{' '}{tip}</p>}
      </div>
      <div class="two">
        <button class="ghost" onClick={longer}>{t('30 ثانية كمان')}</button>
        <button class="main" onClick={skip}>{t('كمل')}</button>
      </div>
    </div>
  )
}

function Stepper({ label, value, step, onChange }: { label: string; value: number; step: number; onChange: (n: number) => void }) {
  const [text, setText] = useState<string | null>(null)
  const put = (n: number) => onChange(Math.min(999, Math.max(0, Math.round(n * 100) / 100)))
  // The number can also be pulled like a tape measure.
  const pull = useRef<{ x: number; from: number } | null>(null)
  const NOTCH = 14
  return (
    <div class="stepper">
      <span>{label}</span>
      <div>
        <button aria-label={t`زود ${label}`} onClick={() => put(value + step)}>+</button>
        <input
          inputMode="decimal"
          aria-label={label}
          value={text ?? String(value)}
          onFocus={(e) => e.currentTarget.select()}
          onInput={(e) => {
            const next = digits(e.currentTarget.value)
            setText(next)
            if (next && Number.isFinite(Number(next))) put(Number(next))
          }}
          onBlur={() => setText(null)}
        />
        <button aria-label={t`قلل ${label}`} onClick={() => put(value - step)}>−</button>
      </div>
      <div
        class="ruler"
        aria-hidden="true"
        style={{ '--at': `${(value / step) * NOTCH}px` }}
        onPointerDown={(e) => {
          pull.current = { x: e.clientX, from: value }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!pull.current) return
          const next = Math.max(0, pull.current.from + Math.round((e.clientX - pull.current.x) / NOTCH) * step)
          if (next === value) return
          buzz(6)
          put(next)
        }}
        onPointerUp={() => (pull.current = null)}
        onPointerCancel={() => (pull.current = null)}
      />
    </div>
  )
}

/** One side of the bar with its plates, the heaviest inside. */
function Bar({ weight }: { weight: number }) {
  const load = loadBar(weight)
  if (!load || !weight) return <p class="load"><span>{t('البار لوحده 20 كجم.')}</span></p>
  return (
    <p class="load">
      <span>{load.plates.length ? <>{t('كل ناحية:')}{' '}<b>{load.plates.map(number).join(' + ')}</b></> : t('البار فاضي')}{load.off > 0 && t` (وناقص ${number(load.off)})`}</span>
      <i class="rod" aria-hidden="true">
        {load.plates.map((p, i) => <i key={`${i}-${p}`} style={{ height: `${30 + p * 2.8}%`, '--i': i }} class={p >= 20 ? 'red' : p >= 10 ? 'yellow' : 'pale'} />)}
      </i>
    </p>
  )
}

function Sets({ entry, exercise, goal, onChange }: { entry: Entry; exercise: Exercise; goal: Target; onChange: (logs: Entry['logs']) => void }) {
  const { logs } = entry
  const last = logs.at(-1)
  const [weight, setWeight] = useState(last?.weight ?? goal.weight)
  const [reps, setReps] = useState(goal.reps)
  const loaded = exercise.equipment !== 'body' && !entry.timed
  const step = increment(entry, exercise.equipment)
  const save = () => {
    wakeSound()
    onChange([...logs, { weight: loaded ? weight : 0, reps }])
  }
  return (
    <>
      <ol class="sets" aria-label={t('المجموعات')}>
        {Array.from({ length: Math.max(entry.sets, logs.length) }, (_, i) => (
          <li key={i} class={logs[i] ? 'done' : i === logs.length ? 'now' : ''}>
            {logs[i] ? (
              <>
                <b>{logs[i].weight ? t`${number(logs[i].weight)} كجم` : <Icon name="check" />}</b>
                <span>{entry.timed ? t`${logs[i].reps} ثانية` : count(logs[i].reps, REPS)}</span>
              </>
            ) : (
              <><b>{i + 1}</b><span>{range(entry)}</span></>
            )}
          </li>
        ))}
      </ol>
      <div class="log">
        {loaded && <Stepper label={exercise.equipment === 'dumbbell' ? t('كجم للدمبل') : t('كجم')} value={weight} step={step} onChange={setWeight} />}
        <Stepper label={entry.timed ? t('ثانية') : t('عدات')} value={reps} step={entry.timed ? 5 : 1} onChange={setReps} />
      </div>
      {exercise.equipment === 'barbell' && !exercise.id.startsWith('ez-') && <Bar weight={weight} />}
      <button class="main" disabled={!reps} onClick={save}>
        <Icon name="check" />
        {logs.length < entry.sets ? t`سجل المجموعة ${logs.length + 1}` : t('سجل مجموعة زيادة')}
      </button>
      {logs.length > 0 && (
        <button class="quiet" onClick={() => {
          setWeight(last!.weight)
          setReps(last!.reps)
          onChange(logs.slice(0, -1))
        }}>
          {t('امسح آخر مجموعة')}
        </button>
      )}
    </>
  )
}

function Done({ session, before, days, byId }: { session: Session; before: Session[]; days: number; byId: Map<string, Exercise> }) {
  const kg = lifted([session], byId)
  const old = lifted(before, byId)
  const thing = journey(old + kg).passed
  const name = (id: string) => byId.get(id)?.name ?? ''
  const reached = thing && thing !== journey(old).passed ? thing : null
  const better = records(before, session)
  const all = get().sessions
  const time = Math.max(1, Math.round((session.end! - session.start) / 60_000))
  const [state, setState] = useState<'' | 'busy' | 'failed'>('')
  const share = async () => {
    setState('busy')
    try {
      await shareCard(session, name, kg, time)
      setState('')
    } catch {
      setState('failed')
    }
  }
  return (
    <main class="finish">
      <img class="back" src={art('finish')} alt={t('الكابتن بيضحك وبيديك كف')} />
      <div class="confetti" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>
      <div class="words">
        <h1>{t('عاش')}{' '}<mark>{t('يا بطل!')}</mark></h1>
        <Receipt session={session} name={name} kg={kg} time={time} better={better.map((e) => name(e.exercise))} />
        {reached && (
          <div class="reached">
            <img src={art(`thing-${reached.picture}`)} alt="" />
            <p><b>{t('رفعت لحد دلوقتي وزن')}{' '}{reached.name}!</b>{' '}{t('حوالي')}{' '}{number(old + kg)}{' '}{t('كيلو من أول يوم.')}</p>
          </div>
        )}
        <p>
          {better.length
            ? t('كسرت أرقامك القديمة. الأوزان الجاية اتحسبت على أساس النهارده.')
            : all.length === 1
              ? t('دي أول تمرينة في سجلك. من المرة الجاية هقولك تزود إيه وإمتى.')
              : t('المرة الجاية هتلاقي الأوزان جاهزة على أساس النهارده.')}
          {days >= 4 ? '' : t(' سيب يوم راحة قبلها.')}
        </p>
        <div class="two">
          <button class="ghost" disabled={state === 'busy'} onClick={share}><Icon name="share" />{state === 'failed' ? t('جرب تاني') : t('شارك')}</button>
          <button class="main" onClick={() => home()}>{t('تمام|end')}</button>
        </div>
      </div>
    </main>
  )
}

export function Workout({ all, byId }: { all: Exercise[]; byId: Map<string, Exercise> }) {
  const state = useStore()
  const { active, at, profile } = state
  const [swapping, setSwapping] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [finished, setFinished] = useState<Session | null>(null)

  // The screen stays on during a workout, where the browser allows it.
  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    const ask = () => {
      if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((l) => (lock = l), () => {})
    }
    ask()
    document.addEventListener('visibilitychange', ask)
    return () => {
      document.removeEventListener('visibilitychange', ask)
      void lock?.release()
    }
  }, [])
  useEffect(() => scrollTo(0, 0), [at])

  if (finished) return <Done session={finished} before={state.sessions.filter((s) => s.id !== finished.id)} days={profile!.days} byId={byId} />
  const entry = active?.entries[at]
  const exercise = entry && byId.get(entry.exercise)
  if (!active || !entry || !exercise || !profile) {
    return (
      <main class="page plain">
        <h1>{t('مفيش تمرينة شغالة')}</h1>
        <button class="main" onClick={() => home()}>{t('ارجع للرئيسية')}</button>
      </main>
    )
  }

  const goal = target(state.sessions, entry, exercise.equipment, active.start)
  const patch = (next: Partial<Entry>) => ({ ...active, entries: active.entries.map((e, i) => (i === at ? { ...e, ...next } : e)) })
  const log = (logs: Entry['logs']) => {
    const added = logs.length > entry.logs.length
    set({ active: patch({ logs }), ...(added ? { restFor: entry.rest, restUntil: Date.now() + entry.rest * 1000 } : { restUntil: 0 }) })
  }
  const open = active.entries.findIndex((e, i) => i !== at && e.logs.length < e.sets)
  const complete = entry.logs.length >= entry.sets
  const finish = () => {
    if (!setsDone(active)) {
      home()
      return set({ active: null, restUntil: 0, at: 0 })
    }
    const session = { ...active, end: Date.now() }
    setFinished(session)
    scrollTo(0, 0)
    set({ sessions: [...state.sessions, session], active: null, at: 0, restUntil: 0 })
  }
  const swap = (id: string) => {
    // The plan changes too: next time the chosen exercise is there from the start.
    const plan = state.plan.map((d, i) => (i === active.day ? { ...d, items: d.items.map((x) => (x.slot === entry.slot && x.exercise === entry.exercise ? { ...x, exercise: id } : x)) } : d))
    set({ active: patch({ exercise: id, logs: [] }), plan, restUntil: 0 })
    setSwapping(false)
  }

  const setsLeft = entry.sets - entry.logs.length
  const after = active.entries[at + 1] && byId.get(active.entries[at + 1].exercise)
  const next = setsLeft > 0 ? t`${exercise.name}، مجموعة ${entry.logs.length + 1} من ${entry.sets}` : after ? after.name : t('آخر حاجة: اقفل التمرينة')
  const tip = exercise.mistakes.length ? exercise.mistakes[entry.logs.length % exercise.mistakes.length].label : undefined

  return (
    <main class="workout">
      <header class="bar">
        <button class="icon" aria-label={t('إنهاء التمرينة')} onClick={() => setLeaving(true)}><Icon name="close" /></button>
        <Loading parts={active.entries.map((e) => Math.min(1, e.logs.length / e.sets))} now={at} label={t`تمرين ${at + 1} من ${active.entries.length}`} />
        <b class="num">{at + 1}/{active.entries.length}</b>
      </header>
      <Stage exercise={exercise} sex={profile.sex} short>
        <section class="work">
          <div class="title">
            <h1>{exercise.name}</h1>
            <button class="icon" aria-label={t('بدل التمرين')} onClick={() => setSwapping(true)}><Icon name="swap" /></button>
          </div>
          <p class="advice">
            {at === 0 && !entry.logs.length && <b>{t('سخن 5 دقايق الأول.')}{' '}</b>}
            {ADVICE[goal.advice](goal, entry, exercise.equipment === 'dumbbell')}
          </p>
          <Sets key={`${at}-${entry.exercise}`} entry={entry} exercise={exercise} goal={goal} onChange={log} />
          <nav class="steps">
            <button disabled={at === 0} onClick={() => set({ at: at - 1, restUntil: 0 })}><Icon name="back" />{t('السابق')}</button>
            {at + 1 < active.entries.length
              ? <button class={complete ? 'go' : ''} onClick={() => set({ at: at + 1 })}>{t('التالي')}<Icon name="next" /></button>
              : <button class={complete ? 'go' : ''} onClick={() => (open >= 0 ? setLeaving(true) : finish())}>{t('خلصت')}<Icon name="check" /></button>}
          </nav>
        </section>
      </Stage>
      <Rest next={next} tip={setsLeft > 0 ? tip : undefined} />
      {swapping && (
        <Sheet title={t('بدل التمرين')} onClose={() => setSwapping(false)}>
          <p>{entry.logs.length ? t('المجموعات اللي سجلتها في التمرين ده هتتمسح.') : t('كلها بتشغل نفس العضلة، والاختيار بيتحفظ في برنامجك.')}</p>
          <div class="rows">
            {alternatives(all, profile, entry, active.entries.map((e) => e.exercise)).map((id) => byId.get(id)!).map((e) => (
              <Row key={e.id} exercise={e} sex={profile.sex} note={e.muscles.slice(0, 2).map((m) => t(m.name)).join(t('، '))} onClick={() => swap(e.id)} />
            ))}
          </div>
        </Sheet>
      )}
      {leaving && (
        <Sheet title={t('تخلص التمرينة؟')} onClose={() => setLeaving(false)}>
          <p>{setsDone(active) ? t`سجلت ${count(setsDone(active), SETS)}. اللي سجلته هيتحفظ.` : t('لسه ما سجلتش أي مجموعة، فالتمرينة مش هتتحفظ.')}</p>
          {open >= 0 && setsDone(active) > 0 && <button class="second" onClick={() => { set({ at: open }); setLeaving(false) }}>{t('روح للتمرين اللي لسه ما كملش')}</button>}
          <button class="main" onClick={finish}>{setsDone(active) ? t('خلص واحفظ') : t('اخرج')}</button>
          <button class="quiet" onClick={() => home()}>{t('سيبها شغالة وارجع بعدين')}</button>
        </Sheet>
      )}
    </main>
  )
}
