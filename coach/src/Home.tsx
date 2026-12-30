import { useEffect, useState } from 'preact/hooks'
import type { Exercise } from './catalog'
import { daysBetween, isEasyWeek, message, nextDay, planned, planWeek, sessionsInWeek, startSession, streak, today as plannedToday, WEEKDAYS, weekDays, WEEKS } from './coach'
import { adjust, journey, lifted, muscleWeek, MOODS, type Mood } from './extras'
import { go } from './nav'
import { minutes } from './programs'
import { loadPlayer } from './Stage'
import { BodyMap, WeekBar } from './shapes'
import { set, useStore } from './store'
import { art, base, Count, count, doseText, Icon, Logo, MOVES_, Row, Said, scene, unit, WEEKS_, KILOS } from './ui'

export function Home({ byId }: { byId: Map<string, Exercise> }) {
  const state = useStore()
  const { profile, plan, sessions, active } = state
  const now = Date.now()
  const [day, setDay] = useState(() => (active && active.day >= 0 ? active.day : nextDay(state)))
  const [mood, setMood] = useState<Mood>('good')
  const [more, setMore] = useState(false)
  const shown = plan[Math.min(day, plan.length - 1)]
  const done = sessionsInWeek(planned(sessions), now).length
  const week = planWeek(state, now)
  const row = streak(sessions, now)
  const first = shown?.items[0]?.exercise

  // Fetches the 3D part and the first exercise while the person reads this page.
  useEffect(() => {
    if (!first) return
    const timer = setTimeout(() => {
      void loadPlayer().catch(() => {})
      void fetch(`${base}data/clips/${first}-${profile!.sex}.bin`).catch(() => {})
    }, 1200)
    return () => clearTimeout(timer)
  }, [first])

  if (!profile || !shown) return null
  const start = () => {
    if (!active) {
      const session = startSession(state, day, Date.now())
      set({ active: { ...session, entries: adjust(session.entries, mood) }, at: 0, restUntil: 0 })
    }
    go('/workout')
  }
  const over = daysBetween(state.planStart, now) >= WEEKS * 7
  const last = planned(sessions).at(-1)
  const trained = Boolean(last && daysBetween(last.start, now) === 0)
  const { train, missed, next: nextWeekday } = plannedToday(state, now)
  const rest = !active && !more && !train
  const items = active ? active.entries : adjust(shown.items, mood)
  const picture = rest ? 'rest' : scene(active ?? shown)
  const lazy = muscleWeek(sessionsInWeek(sessions, now), byId).filter((m) => !m.sets).map((m) => m.name)
  const kg = lifted(sessions, byId)
  const { passed, next, left } = journey(kg)

  return (
    <main class="home">
      <section class={`cover ${rest ? 'resting' : ''}`}>
        <img key={picture} class="back" src={art(picture)} alt="" />
        <header>
          <Logo />
          <span class="tag">أسبوع {week} من {WEEKS}{isEasyWeek(week) ? ' · خفيف' : ''}</span>
        </header>
        <div class="words">
          {rest ? (
            <>
              <h1>{done >= profile.days ? <>قفلت <mark>الأسبوع</mark></> : trained ? <>خد <mark>راحتك</mark></> : <>النهارده <mark>راحة</mark></>}</h1>
              <p>{nextWeekday !== null && <><b>ميعادنا الجاي يوم {WEEKDAYS[nextWeekday]}.</b> </>}العضلة بتكبر وإنت مرتاح.</p>
              <button class="ghost" onClick={() => setMore(true)}>{trained ? 'لأ، عاوز تمرينة كمان' : 'لأ، عاوز أتمرن النهارده'}</button>
            </>
          ) : (
            <>
              <h1>{active ? active.name : shown.name}</h1>
              <p>{count(items.length, MOVES_)} · حوالي {minutes({ name: '', items })} دقيقة{missed && !active ? '. فاتك ميعاد، وده مكانه' : ''}</p>
              {!active && (
                <div class="mood" role="group" aria-label="جسمك عامل إيه النهارده؟">
                  <span>جسمك عامل إيه؟</span>
                  {MOODS.map((m) => <button key={m.value} aria-pressed={mood === m.value} onClick={() => setMood(m.value)}>{m.name}</button>)}
                  <small role="status">{MOODS.find((m) => m.value === mood)!.said}</small>
                </div>
              )}
              <button class="main" onClick={start}>
                {active ? 'كمل التمرينة' : 'ابدأ التمرينة'}
                <Icon name="play" />
              </button>
            </>
          )}
        </div>
      </section>

      <div class="page">
        <WeekBar days={weekDays(state, now)} done={done} wanted={profile.days} />
        <Said>{over ? 'خلصت الـ 12 أسبوع! اعمل برنامج جديد من الإعدادات عشان جسمك ياخد تحدي مختلف.' : message(state, now)}</Said>

        <a class="mapcard" href="#/progress">
          <BodyMap muscles={muscleWeek(sessionsInWeek(sessions, now), byId)} sex={profile.sex} />
          <span>
            <strong>{sessions.length ? 'جسمك دلوقتي' : 'نوّر جسمك'}</strong>
            <small>{lazy.length === 7 ? 'كل عضلة تشتغل بتنور هنا' : lazy.length ? `لسه مطفي: ${lazy.slice(0, 3).join('، ')}` : 'منور كله. عاش!'}</small>
            {row > 0 && <b class="num"><Count to={row} /><i> {unit(row, WEEKS_)} ورا بعض</i></b>}
          </span>
        </a>

        <section class="extras">
          <a class="wheelcard" href="#/spin">
            <span>
              <strong>لف الطارة</strong>
              <small>مش عارف تلعب إيه؟ 3 تمارين على السريع</small>
            </span>
            <i aria-hidden="true" />
          </a>
          <a class="darecard" href="#/dare">
            <span>
              <strong>تحدي الدقيقة</strong>
              <small>اعمل رقم، وابعته لصاحبك يكسره</small>
            </span>
            <b class="num" aria-hidden="true">60</b>
          </a>
          <a class="thing" href="#/progress">
            <img src={art(`thing-${(next ?? passed!).picture}`)} alt="" loading="lazy" />
            <span>
              <strong>{next ? `فاضلك ${count(left, KILOS)}` : 'شلت كل حاجة'}</strong>
              <small>{next ? `وتبقى رفعت وزن ${next.name}` : `حتى ${passed!.name}`}</small>
            </span>
          </a>
        </section>

        <section>
          <h2>أيام برنامجك</h2>
          <div class="scenes" role="group" aria-label="أيام البرنامج">
            {plan.map((d, i) => (
              <button key={i} aria-pressed={i === (active ? active.day : day)} disabled={Boolean(active) && i !== active!.day} onClick={() => { setDay(i); setMore(true) }}>
                <img src={art(scene(d))} alt="" loading="lazy" />
                <span>
                  <strong>{d.name}</strong>
                  <small>{minutes(d)} دقيقة</small>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2>{active ? active.name : shown.name}: <span class="dim">{count(items.length, MOVES_)}</span></h2>
          <div class="rows">
            {items.map((i, n) => byId.get(i.exercise) && (
              <Row key={i.slot} order={n + 1} exercise={byId.get(i.exercise)!} sex={profile.sex} note={doseText(i)} href={`#/exercise/${i.exercise}`} />
            ))}
          </div>
        </section>

        {!sessions.length && (
          <section class="firstday">
            <h2>أول يوم ليك <mark>في الجيم؟</mark></h2>
            <ol>
              <li><b>خد معاك</b> مية وفوطة وكوتشي نعله ثابت.</li>
              <li><b>لف لفة</b> في المكان واعرف الدمبل والأجهزة فين.</li>
              <li><b>اسأل</b> حد من الموظفين يظبطلك كرسي الجهاز. ده طبيعي جدًا.</li>
              <li><b>الجهاز مشغول؟</b> دوس "بدل التمرين" وهجيبلك واحد لنفس العضلة.</li>
              <li><b>شد العضل</b> بعد يوم أو اتنين عادي. وجع حاد أو في المفصل معناه وقف.</li>
            </ol>
          </section>
        )}
      </div>
    </main>
  )
}
