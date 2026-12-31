import { useEffect, useState } from 'preact/hooks'
import type { Exercise } from './catalog'
import { daysBetween, isEasyWeek, message, nextDay, planned, planWeek, sessionsInWeek, startSession, streak, today as plannedToday, WEEKDAYS, weekDays, WEEKS } from './coach'
import { adjust, journey, lifted, muscleWeek, MOODS, type Mood, scene } from './extras'
import { go } from './nav'
import { minutes } from './programs'
import { loadPlayer } from './Stage'
import { BodyMap, WeekBar } from './shapes'
import { set, useStore } from './store'
import { art, base, Count, count, doseText, Icon, Logo, MOVES_, Row, Said, unit, WEEKS_, KILOS } from './ui'
import { t } from './lang'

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
  const picture = rest ? 'rest' : scene(active ?? shown, profile!.sex)
  const lazy = muscleWeek(sessionsInWeek(sessions, now), byId).filter((m) => !m.sets).map((m) => t(m.name))
  const kg = lifted(sessions, byId)
  const { passed, next, left } = journey(kg)

  return (
    <main class="home">
      <section class={`cover ${rest ? 'resting' : ''}`}>
        <img key={picture} class="back" src={art(picture)} alt="" />
        <header>
          <Logo />
          <span class="tag">{t('أسبوع|tag')}{' '}{week}{' '}{t('من')}{' '}{WEEKS}{isEasyWeek(week) ? t(' · خفيف') : ''}</span>
        </header>
        <div class="words">
          {rest ? (
            <>
              <h1>{done >= profile.days ? <>{t('قفلت')}{' '}<mark>{t('الأسبوع')}</mark></> : trained ? <>{t('خد')}{' '}<mark>{t('راحتك')}</mark></> : <>{t('النهارده')}{' '}<mark>{t('راحة')}</mark></>}</h1>
              <p>{nextWeekday !== null && <><b>{t('ميعادنا الجاي يوم')}{' '}{WEEKDAYS[nextWeekday]}.</b> </>}{t('العضلة بتكبر وإنت مرتاح.')}</p>
              <button class="ghost" onClick={() => setMore(true)}>{trained ? t('لأ، عاوز تمرينة كمان') : t('لأ، عاوز أتمرن النهارده')}</button>
            </>
          ) : (
            <>
              <h1>{t(active ? active.name : shown.name)}</h1>
              <p>{count(items.length, MOVES_)}{' '}{t('· حوالي')}{' '}{minutes({ name: '', items })}{' '}{t('دقيقة')}{missed && !active ? t('. فاتك ميعاد، وده مكانه') : ''}</p>
              {!active && (
                <div class="mood" role="group" aria-label={t('جسمك عامل إيه النهارده؟')}>
                  <span>{t('جسمك عامل إيه؟')}</span>
                  {MOODS.map((m) => <button key={m.value} aria-pressed={mood === m.value} onClick={() => setMood(m.value)}>{m.name}</button>)}
                  <small role="status">{MOODS.find((m) => m.value === mood)!.said}</small>
                </div>
              )}
              <button class="main" onClick={start}>
                {active ? t('كمل التمرينة') : t('ابدأ التمرينة')}
                <Icon name="play" />
              </button>
            </>
          )}
        </div>
      </section>

      <div class="page">
        <WeekBar days={weekDays(state, now)} done={done} wanted={profile.days} />
        <Said>{over ? t('خلصت الـ 12 أسبوع! اعمل برنامج جديد من الإعدادات عشان جسمك ياخد تحدي مختلف.') : message(state, now)}</Said>

        <a class="mapcard" href="#/progress">
          <BodyMap muscles={muscleWeek(sessionsInWeek(sessions, now), byId)} sex={profile.sex} />
          <span>
            <strong>{sessions.length ? t('جسمك دلوقتي') : t('نوّر جسمك')}</strong>
            <small>{lazy.length === 7 ? t('كل عضلة تشتغل بتنور هنا') : lazy.length ? t`لسه مطفي: ${lazy.slice(0, 3).join(t('، '))}` : t('منور كله. عاش!')}</small>
            {row > 0 && <b class="num"><Count to={row} /><i> {unit(row, WEEKS_)}{' '}{t('ورا بعض')}</i></b>}
          </span>
        </a>

        <section class="extras">
          <a class="wheelcard" href="#/spin">
            <span>
              <strong>{t('لف الطارة')}</strong>
              <small>{t('مش عارف تلعب إيه؟ 3 تمارين على السريع')}</small>
            </span>
            <i aria-hidden="true" />
          </a>
          <a class="darecard" href="#/dare">
            <span>
              <strong>{t('تحدي الدقيقة')}</strong>
              <small>{t('اعمل رقم، وابعته لصاحبك يكسره')}</small>
            </span>
            <b class="num" aria-hidden="true">60</b>
          </a>
          <a class="thing" href="#/progress">
            <img src={art(`thing-${(next ?? passed!).picture}`)} alt="" loading="lazy" />
            <span>
              <strong>{next ? t`فاضلك ${count(left, KILOS)}` : t('شلت كل حاجة')}</strong>
              <small>{next ? t`وتبقى رفعت وزن ${next.name}` : t`حتى ${passed!.name}`}</small>
            </span>
          </a>
        </section>

        <section>
          <h2>{t('أيام برنامجك')}</h2>
          <div class="scenes" role="group" aria-label={t('أيام البرنامج')}>
            {plan.map((d, i) => (
              <button key={i} aria-pressed={i === (active ? active.day : day)} disabled={Boolean(active) && i !== active!.day} onClick={() => { setDay(i); setMore(true) }}>
                <img src={art(scene(d, profile.sex))} alt="" loading="lazy" />
                <span>
                  <strong>{t(d.name)}</strong>
                  <small>{minutes(d)}{' '}{t('دقيقة')}</small>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2>{t(active ? active.name : shown.name)}: <span class="dim">{count(items.length, MOVES_)}</span></h2>
          <div class="rows">
            {items.map((i, n) => byId.get(i.exercise) && (
              <Row key={i.slot} order={n + 1} exercise={byId.get(i.exercise)!} sex={profile.sex} note={doseText(i)} href={`#/exercise/${i.exercise}`} />
            ))}
          </div>
        </section>

        {!sessions.length && (
          <section class="firstday">
            <h2>{t('أول يوم ليك')}{' '}<mark>{t('في الجيم؟')}</mark></h2>
            <ol>
              <li><b>{t('خد معاك')}</b>{' '}{t('مية وفوطة وكوتشي نعله ثابت.')}</li>
              <li><b>{t('لف لفة')}</b>{' '}{t('في المكان واعرف الدمبل والأجهزة فين.')}</li>
              <li><b>{t('اسأل')}</b>{' '}{t('حد من الموظفين يظبطلك كرسي الجهاز. ده طبيعي جدًا.')}</li>
              <li><b>{t('الجهاز مشغول؟')}</b>{' '}{t('دوس "بدل التمرين" وهجيبلك واحد لنفس العضلة.')}</li>
              <li><b>{t('شد العضل')}</b>{' '}{t('بعد يوم أو اتنين عادي. وجع حاد أو في المفصل معناه وقف.')}</li>
            </ol>
          </section>
        )}
      </div>
    </main>
  )
}
