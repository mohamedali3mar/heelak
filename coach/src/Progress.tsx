import { useState } from 'preact/hooks'
import type { Exercise } from './catalog'
import { best, daysBetween, history, planWeek, sessionsInWeek, setsDone, streak, weekStart, WEEKS, DAY } from './coach'
import { GOAL_SETS, journey, lifted, medals, muscleWeek } from './extras'
import { BodyMap } from './shapes'
import { set, useStore } from './store'
import { art, Count, count, date, digits, Icon, number, Row, SETS, unit, WEEKS_ } from './ui'
import { t } from './lang'

export function Progress({ byId }: { byId: Map<string, Exercise> }) {
  const state = useStore()
  const { sessions, weights, profile, planStart } = state
  const [typed, setTyped] = useState('')
  const now = Date.now()
  const done = [...sessions].reverse()
  const ids = [...new Set(done.flatMap((s) => s.entries.filter((e) => e.logs.some((l) => l.weight)).map((e) => e.exercise)))]
  const lifts = ids.map((id) => {
    const past = history(sessions, id)
    return { id, first: best(past[0].entry.logs), top: best(past.flatMap((h) => h.entry.logs)), times: past.length }
  }).sort((a, b) => b.times - a.times)
  const value = Number(digits(typed))
  const valid = value >= 25 && value <= 350
  const add = () => {
    if (!valid) return
    set({ weights: [...weights.filter((w) => daysBetween(w.date, now) !== 0), { date: now, kg: value }] })
    setTyped('')
  }
  const change = weights.length > 1 ? weights.at(-1)!.kg - weights[0].kg : 0
  const row = streak(sessions, now)
  const week = planWeek(state, now)
  const inWeek = (n: number) => {
    // From the middle of the first day, so that a change of the clock does not move the week.
    const start = weekStart(weekStart(planStart) + n * 7 * DAY + DAY / 2)
    return sessions.filter((s) => weekStart(s.start) === start).length
  }
  const kg = lifted(sessions, byId)
  const { passed, next, left, share } = journey(kg)
  const thing = next ?? passed!
  const muscles = muscleWeek(sessionsInWeek(sessions, now), byId)
  const lazy = muscles.filter((m) => !m.sets).map((m) => t(m.name))
  const got = medals(sessions, kg)
  const sets = sessionsInWeek(sessions, now).reduce((sum, s) => sum + setsDone(s), 0)

  return (
    <main class="progress">
      <header class="top">
        <h1>{t('كل طارة')}{' '}<mark>{t('بتفرق')}</mark></h1>
      </header>
      <div class="page">
        {done.length ? (
          <div class="bento">
            <div class="t-red"><b><Count to={done.length} /></b><span>{t('تمرينة خلصتها')}</span></div>
            <div class="t-yellow"><b><Count to={row} /></b><span>{unit(row, WEEKS_)}{' '}{t('ورا بعض')}</span></div>
            <div class="t-white"><b><Count to={sets} /></b><span>{unit(sets, SETS)}{' '}{t('الأسبوع ده')}</span></div>
          </div>
        ) : (
          <a class="empty" href="#/">
            <img src={art('notes')} alt="" />
            <span>
              <strong>{t('دفترك لسه فاضي')}</strong>
              <small>{t('خلص أول تمرينة وهكتبلك هنا أوزانك وأرقامك.')}</small>
            </span>
          </a>
        )}
        {done.length > 0 && (
          <section class="journey">
            <img src={art(`thing-${thing.picture}`)} alt={thing.name} loading="lazy" />
            <div>
              <h2>{t('رفعت لحد دلوقتي')}</h2>
              <p class="tons"><b><Count to={kg} /></b>{' '}{t('كيلو')}</p>
              <p>{next ? <>{passed && t`عديت ${passed.name}. `}{t('فاضلك')}{' '}{number(left)}{' '}{t('كيلو وتوصل لوزن')}{' '}<mark>{next.name}</mark></> : <>{t('عديت كل حاجة، حتى')}{' '}<mark>{thing.name}</mark></>}</p>
              <i class="meter"><b style={{ width: `${share * 100}%` }} /></i>
            </div>
          </section>
        )}
        {done.length > 0 && (
          <section>
            <h2>{t('عضلاتك الأسبوع ده')}</h2>
            <div class="mapcard big"><BodyMap muscles={muscles} sex={profile?.sex ?? 'male'} /></div>
            <ul class="parts-list">
              {muscles.map((m) => (
                <li key={m.name}>
                  <span>{t(m.name)}</span>
                  <i class="meter"><b style={{ width: `${Math.min(1, m.sets / GOAL_SETS) * 100}%` }} /></i>
                  <b>{m.sets}</b>
                </li>
              ))}
            </ul>
            <p class="dim">{!sets ? t('لسه ما اتمرنتش الأسبوع ده.') : lazy.length ? t`لسه ما اشتغلوش: ${lazy.join(t('، '))}.` : t('كل عضلاتك اشتغلت الأسبوع ده.')}{' '}{t('الهدف حوالي')}{' '}{GOAL_SETS}{' '}{t('مجموعات لكل عضلة.')}</p>
          </section>
        )}
        {done.length > 0 && (
          <section>
            <h2>{t('ميدالياتك:')}{' '}<span class="dim">{got.filter((m) => m.got).length}{' '}{t('من')}{' '}{got.length}</span></h2>
            <ul class="medals">
              {got.map((m, i) => (
                <li key={m.name} class={m.got ? 'got' : ''} style={{ '--i': i }}>
                  <i><b>{m.big}</b></i>
                  <span>{m.name}{!m.got && <span class="sr">{' '}{t('(لسه)')}</span>}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {profile && (
          <section>
            <h2>{t('الـ 12 أسبوع')}</h2>
            <ol class="weeks">
              {Array.from({ length: WEEKS }, (_, i) => {
                const n = inWeek(i)
                return (
                  <li key={i} class={`${i + 1 === week ? 'now' : ''} ${n >= profile.days ? 'full' : ''}`} style={{ '--i': i, '--share': Math.min(1, n / profile.days) }} aria-label={t`أسبوع ${i + 1}: ${n} من ${profile.days}`}>
                    <span>{n >= profile.days ? <Icon name="check" /> : i + 1}</span>
                  </li>
                )
              })}
            </ol>
          </section>
        )}
        {lifts.length > 0 && (
          <section>
            <h2>{t('قوتك:')}{' '}<span class="dim">{t('أقصى وزن متوقع لعدة واحدة')}</span></h2>
            <div class="rows">
              {lifts.slice(0, 12).map((l) => byId.get(l.id) && (
                <Row key={l.id} exercise={byId.get(l.id)!} sex={profile?.sex ?? 'male'} href={`#/exercise/${l.id}`}
                  note={<><b class="kilos">{number(l.top)}{' '}{t('كجم')}</b>{l.top - l.first >= 0.5 ? <em>+{number(l.top - l.first)}{' '}{t('من أول مرة')}</em> : null}</>} />
              ))}
            </div>
          </section>
        )}
        <section>
          <h2>{t('وزن جسمك')}</h2>
          <form class="weigh" onSubmit={(e) => { e.preventDefault(); add() }}>
            <input inputMode="decimal" placeholder={t('كجم')} aria-label={t('وزنك بالكيلو')} value={typed} onInput={(e) => setTyped(e.currentTarget.value)} />
            <button class="second" disabled={!valid}>{t('سجل وزن النهارده')}</button>
          </form>
          {weights.length > 0 && (
            <>
              <p class="bignum"><b>{number(weights.at(-1)!.kg)}</b>{' '}{t('كجم')}{change !== 0 && t`، ${change > 0 ? t('زدت') : t('نزلت')} ${number(Math.abs(change))} من أول تسجيل`}</p>
              <ul class="log-list">{weights.slice(-6).reverse().map((w) => <li key={w.date}><span>{date(w.date)}</span><b>{number(w.kg)}{' '}{t('كجم')}</b></li>)}</ul>
            </>
          )}
        </section>
        {done.length > 0 && (
          <section>
            <h2>{t('آخر التمارين')}</h2>
            <ul class="log-list">
              {done.slice(0, 20).map((s) => <li key={s.id}><span><b>{t(s.name)}</b><small>{date(s.start)}</small></span><span>{count(setsDone(s), SETS)}</span></li>)}
            </ul>
          </section>
        )}
      </div>
    </main>
  )
}
