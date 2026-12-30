import { useEffect, useRef, useState } from 'preact/hooks'
import { native, shareText, SITE } from './native'
import type { Exercise } from './catalog'
import { back } from './nav'
import { tick, whistle, wakeSound } from './sound'
import { set, useStore } from './store'
import { count, Count, Icon, Plate, REPS, Said, Thumb } from './ui'

const DARES = ['push-up', 'bodyweight-squat', 'crunches']
const TIME = 60

/** One minute, as many as possible, and a link that a friend has to beat. The number travels in the link. */
export function Dare({ byId, id, reps }: { byId: Map<string, Exercise>; id?: string; reps?: string }) {
  const { profile, dares } = useStore()
  const beat = id && DARES.includes(id) ? Math.min(300, Math.max(0, Math.floor(Number(reps)) || 0)) : 0
  const [move, setMove] = useState(beat ? id! : DARES[0])
  const [phase, setPhase] = useState<'pick' | 'ready' | 'go' | 'done'>('pick')
  const [end, setEnd] = useState(0)
  const [now, setNow] = useState(0)
  const [n, setN] = useState(0)
  const [note, setNote] = useState('')
  const [record, setRecord] = useState(false)
  const reached = useRef(0)
  reached.current = n
  const exercise = byId.get(move)!
  const best = dares[move] ?? 0
  const goal = move === id && beat ? beat : 0

  useEffect(() => {
    if (phase !== 'ready' && phase !== 'go') return
    let last = -1
    const timer = setInterval(() => {
      const t = Date.now()
      setNow(t)
      const left = Math.ceil((end - t) / 1000)
      if (left !== last && left > 0 && left <= 3) tick()
      last = left
      if (t < end) return
      clearInterval(timer)
      whistle()
      if (phase === 'ready') {
        setEnd(Date.now() + TIME * 1000)
        return setPhase('go')
      }
      const made = reached.current
      setRecord(made > best)
      if (made > best) set({ dares: { ...dares, [move]: made } })
      setPhase('done')
    }, 100)
    return () => clearInterval(timer)
  }, [phase, end])

  const begin = () => {
    wakeSound()
    setN(0)
    setNote('')
    setNow(Date.now())
    setEnd(Date.now() + 3000)
    setPhase('ready')
  }
  const left = Math.max(0, Math.ceil((end - now) / 1000))
  const send = async () => {
    const url = `${native() ? SITE : location.origin + location.pathname}#/dare/${move}/${n}`
    const text = `عملت ${count(n, REPS)} ${exercise.ar} في دقيقة. تقدر تكسرها؟`
    try {
      if (!(await shareText(text, url))) setNote('اللينك اتنسخ. ابعته لصاحبك.')
    } catch {
      setNote('المشاركة ما نفعتش على الجهاز ده.')
    }
  }

  if (phase === 'ready' || phase === 'go') {
    return (
      <main class="dare running">
        <header class="bar">
          <button class="icon" aria-label="وقف التحدي" onClick={() => setPhase('pick')}><Icon name="close" /></button>
          <span class="tag">{exercise.ar}{goal ? ` · اكسر ${goal}` : ''}</span>
        </header>
        <button class="tapper" disabled={phase === 'ready'} aria-label="دوس مع كل عدة" onPointerDown={() => { setN((x) => x + 1); navigator.vibrate?.(12) }} onKeyDown={(e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) setN((x) => x + 1) }}>
          <Plate share={phase === 'ready' ? 1 : left / TIME} label="الوقت اللي فاضل">
            <b key={phase === 'ready' ? `r${left}` : n} class="num hit">{phase === 'ready' ? left || 1 : n}</b>
          </Plate>
          <strong class="num" role="timer">{phase === 'ready' ? 'استعد' : `0:${String(left).padStart(2, '0')}`}</strong>
          <span>{phase === 'ready' ? 'هتبدأ مع الصفارة' : 'دوس في أي حتة مع كل عدة'}</span>
        </button>
      </main>
    )
  }
  if (phase === 'done') {
    const won = goal > 0 && n > goal
    return (
      <main class="dare over">
        <h1>{goal ? (won ? <>كسرته <mark>يا وحش!</mark></> : n === goal ? <>تعادل.. <mark>لسه بدري</mark></> : <>قربت <mark>جرب تاني</mark></>) : record ? <>رقمك <mark>الجديد!</mark></> : <>عاش <mark>يا بطل</mark></>}</h1>
        <Plate share={goal ? Math.min(1, n / goal) : 1} label={`عملت ${n}`}><b class="num"><Count to={n} /></b></Plate>
        <p>{exercise.ar} في دقيقة{goal ? `، ورقم صاحبك ${goal}` : best ? `، وأحسن رقم ليك ${Math.max(best, n)}` : ''}</p>
        {note && <p class="note" role="status">{note}</p>}
        <button class="main" disabled={!n} onClick={send}><Icon name="share" />تحدى صاحبك</button>
        <div class="two">
          <button class="ghost" onClick={() => back()}>كفاية</button>
          <button class="ghost" onClick={begin}>جرب تاني</button>
        </div>
      </main>
    )
  }
  return (
    <main class="dare">
      <header class="bar">
        <button class="icon" aria-label="رجوع" onClick={() => back()}><Icon name="back" /></button>
        <span class="tag">60 ثانية</span>
      </header>
      <h1>{goal ? <>صاحبك عمل <mark>{goal}</mark></> : <>تحدي <mark>الدقيقة</mark></>}</h1>
      <div class="moves" role="group" aria-label="التمرين">
        {DARES.map((d) => (
          <button key={d} aria-pressed={d === move} onClick={() => setMove(d)}>
            <Thumb id={d} sex={profile?.sex ?? 'male'} />
            <strong>{byId.get(d)!.ar}</strong>
            <small>{dares[d] ? `رقمك ${dares[d]}` : 'لسه ما جربتش'}</small>
          </button>
        ))}
      </div>
      <Said>{move === 'push-up' ? 'حط الموبايل على الأرض تحت وشك، ومع كل نزلة المسه بمناخيرك.' : 'امسك الموبايل، ومع كل عدة كاملة دوس على الشاشة.'} لو حسيت بوجع وقف على طول.</Said>
      <button class="main" onClick={begin}>أنا جاهز<Icon name="play" /></button>
    </main>
  )
}
