import { useEffect, useRef, useState } from 'preact/hooks'
import type { Exercise } from './catalog'
import { quickItems, quickSession, rested, SPINS } from './extras'
import { back, go } from './nav'
import { minutes } from './programs'
import { get, set, useStore } from './store'
import { calm, doseText, Icon, Row, Said } from './ui'
import { buzz } from './native'
import { t } from './lang'

const COLOURS = [['#ff4b33', '#072425'], ['#fffdf8', '#072425'], ['#ffc933', '#072425']]
const STEP = 360 / SPINS.length
const point = (angle: number, r: number) => `${50 + r * Math.sin((angle * Math.PI) / 180)} ${50 - r * Math.cos((angle * Math.PI) / 180)}`

/** The plate as a wheel: it picks a part of the body that has rested, and makes a short session for it. */
export function Spin({ byId }: { byId: Map<string, Exercise> }) {
  const { profile, sessions, active } = useStore()
  const [angle, setAngle] = useState(0)
  const [result, setResult] = useState(-1)
  const [turning, setTurning] = useState(false)
  const [turn, setTurn] = useState(() => sessions.length)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  if (!profile) return null

  const spin = () => {
    if (turning) return
    const free = rested(sessions, Date.now())
    const others = free.filter((i) => i !== result)
    const list = others.length ? others : free
    const pick = list[Math.floor(Math.random() * list.length)]
    const quiet = calm()
    setResult(-1)
    setTurning(true)
    setTurn(turn + 1)
    // Five rounds, and it stops somewhere inside the part, not always in the middle.
    setAngle(Math.ceil(angle / 360) * 360 + 1800 - pick * STEP + (Math.random() - 0.5) * STEP * 0.6)
    buzz([20, 40, 20, 60, 20, 90, 20, 140, 20, 220, 20])
    timer.current = window.setTimeout(() => {
      setTurning(false)
      setResult(pick)
    }, quiet ? 0 : 3300)
  }
  const items = result >= 0 ? quickItems(result, profile, turn) : []
  const start = () => {
    if (get().active) return
    set({ active: quickSession(result, profile, turn, Date.now()), at: 0, restUntil: 0 })
    go('/workout')
  }
  return (
    <main class={`spin ${result >= 0 ? 'landed' : ''}`}>
      <header class="bar">
        <button class="icon" aria-label={t('رجوع')} onClick={() => back()}><Icon name="back" /></button>
        <span class="tag">{t('تمرينة سريعة')}</span>
      </header>
      <h1>{result >= 0 ? <>{t('طلعلك')}{' '}<mark>{SPINS[result].name}</mark></> : <>{t('لف')}{' '}<mark>{t('الطارة')}</mark></>}</h1>
      <button class="wheel" aria-label={t('لف الطارة')} disabled={turning} onClick={spin}>
        <svg class="disc" viewBox="0 0 100 100" style={{ transform: `rotate(${angle}deg)` }} aria-hidden="true">
          <circle cx="50" cy="50" r="49.5" fill="#c22f1a" />
          {SPINS.map((s, i) => {
            const [fill, ink] = COLOURS[i % 3]
            return (
              <g key={s.name}>
                <path d={`M50 50L${point((i - 0.5) * STEP, 45)}A45 45 0 0 1 ${point((i + 0.5) * STEP, 45)}Z`} fill={fill} />
                <text x="50" y="23" textLength={s.name.length > 7 ? 32 : undefined} lengthAdjust="spacingAndGlyphs" transform={`rotate(${i * STEP} 50 50)`} fill={ink} text-anchor="middle">{s.name}</text>
              </g>
            )
          })}
          <circle cx="50" cy="50" r="13" fill="#0c3a3b" />
          <circle cx="50" cy="50" r="5" fill="#072425" />
        </svg>
        <svg class="pin" viewBox="0 0 24 30" aria-hidden="true"><path d="M12 29 2 11a11 11 0 1 1 20 0z" fill="#fffdf8" stroke="#072425" stroke-width="2" /><circle cx="12" cy="10" r="3.4" fill="#072425" /></svg>
      </button>
      <div class="under" role="status">
        {result >= 0 ? (
          <>
            <div class="rows">
              {items.map((i) => byId.get(i.exercise) && <Row key={i.exercise} exercise={byId.get(i.exercise)!} sex={profile.sex} note={doseText(i)} href={`#/exercise/${i.exercise}`} />)}
            </div>
            {active ? <p class="note">{t('عندك تمرينة شغالة. كملها أو اقفلها الأول.')}</p> : (
              <div class="two">
                <button class="ghost" onClick={spin}>{t('لف تاني')}</button>
                <button class="main" onClick={start}>{t('يلا،')}{' '}{minutes({ name: '', items })}{' '}{t('دقيقة')}</button>
              </div>
            )}
          </>
        ) : (
          <>
            <Said>{t('مش عارف تلعب إيه؟ لفها وأنا هطلعلك 3 تمارين على السريع. العضلة اللي اتمرنت امبارح مش هتطلع.')}</Said>
            <button class="main" disabled={turning} onClick={spin}>{turning ? t('بتلف…') : t('لف الطارة')}</button>
          </>
        )}
      </div>
    </main>
  )
}
