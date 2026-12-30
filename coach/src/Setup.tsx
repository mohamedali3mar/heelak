import { useEffect, useRef, useState } from 'preact/hooks'
import { WEEKDAYS, WEEKS } from './coach'
import { back, go, home, rewind } from './nav'
import { crowded, makePlan, minutes, PHASES, reasons, type Profile } from './programs'
import { remind } from './remind'
import { Loading, Tape } from './shapes'
import { set, useStore } from './store'
import { art, base, Count, Icon, Logo, MOVES_, scene, thumb, unit } from './ui'

export function Welcome() {
  return (
    <main class="welcome">
      <picture>
        <source media="(min-width: 60rem)" srcset={art('cover')} />
        <img class="back" src={art('hero')} alt="الكابتن واقف قدام طارة حمرا كبيرة" />
      </picture>
      <Logo />
      <Tape words={['684 تمرين 3D', 'من غير نت', 'من غير حساب', 'مجاني للآخر']} />
      <div class="words">
        <h1>
          شد حيلك..
          <br />
          <mark>والباقي عليا</mark>
        </h1>
        <p>برنامج على مقاسك، وشرح 3D لكل حركة، ومتابعة لأوزانك تمرينة بتمرينة.</p>
        <a class="main" href="#/setup">
          يلا نبدأ
          <Icon name="next" />
        </a>
        <a class="quiet" href="#/library">
          اتفرج على الـ 684 تمرين الأول
        </a>
      </div>
      <span class="sticker" aria-hidden="true">
        <b>مجاني</b>
        ومن غير حساب
      </span>
    </main>
  )
}

interface Option<K extends keyof Profile> {
  value: NonNullable<Profile[K]> extends (infer V)[] ? V : Profile[K]
  title: string
  note?: string
  image?: string
  big?: string
}
interface Question<K extends keyof Profile = keyof Profile> {
  key: K
  title: string
  mark: string
  said: string
  look: 'tiles' | 'lines' | 'numbers' | 'week' | 'parts'
  /** More than one answer, or none. */
  many?: boolean
  options: Option<K>[]
}
const ask = <K extends keyof Profile>(q: Question<K>) => q as unknown as Question

const QUESTIONS = [
  ask({
    key: 'goal', title: 'عاوز توصل', mark: 'لإيه؟', said: 'مفيش إجابة غلط.. قول اللي في نفسك', look: 'lines',
    options: [
      { value: 'muscle', title: 'أبني عضل', note: 'أوزان متوسطة وعدات أكتر', image: art('ask-muscle') },
      { value: 'strength', title: 'أبقى أقوى', note: 'أوزان أتقل وراحة أطول', image: art('ask-strength') },
      { value: 'fitness', title: 'أخس وأبقى لايق', note: 'راحة أقل. ونزول الوزن معظمه من الأكل', image: art('ask-fitness') },
    ],
  }),
  ask({
    key: 'level', title: 'بتتمرن', mark: 'من إمتى؟', said: 'كلنا بدأنا من الصفر', look: 'lines',
    options: [
      { value: 'new', title: 'لسه بادئ', note: 'هنبدأ بأجهزة وحركات سهلة', image: art('ask-new') },
      { value: 'trained', title: 'من 6 شهور وأكتر', note: 'هندخل على البار والمجموعات الأكتر', image: art('ask-trained') },
    ],
  }),
  ask({
    key: 'place', title: 'هتتمرن', mark: 'بإيه؟', said: 'حتى من غير أدوات.. هنشتغل', look: 'tiles',
    options: [
      { value: 'gym', title: 'جيم كامل', note: 'بار وأجهزة وكابلات', image: art('gym') },
      { value: 'dumbbell', title: 'دمبل في البيت', note: 'دمبل وبس', image: art('home') },
      { value: 'body', title: 'وزن جسمك', note: 'من غير أدوات خالص', image: art('body') },
    ],
  }),
  ask({
    key: 'weekdays', title: 'فاضي', mark: 'أنهي أيام؟', said: 'اختار اللي هتلتزم بيه.. وأنا هرتب الباقي', look: 'week', many: true,
    options: [6, 0, 1, 2, 3, 4, 5].map((d) => ({ value: d, title: WEEKDAYS[d] })),
  }),
  ask({
    key: 'minutes', title: 'معاك وقت', mark: 'قد إيه؟', said: 'نص ساعة مظبوطة تكفي', look: 'numbers',
    options: [
      { value: 30, title: 'دقيقة', big: '30' },
      { value: 45, title: 'دقيقة', big: '45' },
      { value: 60, title: 'دقيقة', big: '60' },
    ],
  }),
  ask({
    key: 'focus', title: 'عاوز', mark: 'تركز على إيه؟', said: 'هزودلك شغلها.. من غير ما ننسى الباقي', look: 'parts',
    options: [
      { value: 'none', title: 'متوازن', image: `${base}muscles/quads.webp` },
      { value: 'chest', title: 'صدر', image: `${base}muscles/chest.webp` },
      { value: 'back', title: 'ضهر', image: `${base}muscles/back.webp` },
      { value: 'shoulders', title: 'كتف', image: `${base}muscles/shoulders.webp` },
      { value: 'arms', title: 'دراع', image: `${base}muscles/biceps.webp` },
      { value: 'legs', title: 'رجل', image: `${base}muscles/cardio.webp` },
      { value: 'glutes', title: 'مؤخرة', image: `${base}muscles/glutes.webp` },
    ],
  }),
  ask({
    key: 'limits', title: 'في حاجة', mark: 'بتوجعك؟', said: 'هبعدك عن اللي يحمل عليها', look: 'lines', many: true,
    options: [
      { value: 'knee', title: 'الركبة', note: 'هنقلل السكوات العميق والنط', image: art('ask-knee') },
      { value: 'back', title: 'أسفل الضهر', note: 'هنبعد عن الديدليفت والميل', image: art('ask-back') },
      { value: 'shoulder', title: 'الكتف', note: 'هنبعد عن الضغط فوق الراس', image: art('ask-shoulder') },
    ],
  }),
  ask({
    key: 'sex', title: 'مين', mark: 'يشرحلك؟', said: 'المجسم ده هيوريك كل حركة', look: 'tiles',
    options: [
      { value: 'male', title: 'مجسم راجل', image: thumb('double-kettlebell-clean-and-press', 'male') },
      { value: 'female', title: 'مجسم ست', image: thumb('double-kettlebell-clean-and-press', 'female') },
    ],
  }),
]

function hint(days: number[]) {
  if (days.length < 2) return 'اختار يومين على الأقل. 3 أيام بداية ممتازة.'
  if (days.length === 5) return '5 أيام آخرك. جسمك بيكبر في الراحة.'
  if (days.length <= 3 && crowded(days)) return 'في أيام ورا بعض. لو تقدر تسيب يوم بينهم يبقى أحسن، ولو لأ هقسمهالك.'
  return days.length === 4 ? 'تمام. هقسمهم علوي وسفلي.' : 'توزيع ممتاز، بين كل تمرينة والتانية راحة.'
}

/** The answers so far. They stay when the page is loaded again in the middle. */
const DRAFT = 'setup'
function draft(): Partial<Profile> {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT) ?? '{}') as Partial<Profile>
  } catch {
    return {}
  }
}

/** Every question has its own address, so the phone's back button goes to the one before. */
export function Setup({ at }: { at: number }) {
  const { profile, active } = useStore()
  const [p, setP] = useState<Partial<Profile>>(() => ({ ...profile, ...draft() }))
  const busy = useRef(false)
  const open = QUESTIONS.findIndex((q) => p[q.key] === undefined)
  const step = Math.min(Math.max(0, at || 0), open < 0 ? QUESTIONS.length - 1 : open)
  const q = QUESTIONS[step]
  useEffect(() => {
    busy.current = false
  }, [step])

  const chosen = q.many ? ((p[q.key] as (number | string)[] | undefined) ?? []) : []
  const week = q.key === 'weekdays'
  const flip = (value: number | string) => {
    if (busy.current) return
    setP({ ...p, [q.key]: chosen.includes(value) ? chosen.filter((v) => v !== value) : [...chosen, value] })
  }
  const pick = (value: Profile[keyof Profile]) => {
    if (busy.current) return
    busy.current = true
    const next = { ...p, [q.key]: value, ...(week ? { days: (value as number[]).length as Profile['days'] } : {}) }
    setP(next)
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify(next))
    } catch {
      // Without storage only a reload loses the answers.
    }
    // The choice is seen for a moment before the next question comes.
    setTimeout(() => {
      if (step + 1 < QUESTIONS.length) return go(`/setup/${step + 1}`)
      const full = next as Profile
      set({ profile: full, plan: makePlan(full), planStart: Date.now(), active: null, at: 0, restUntil: 0 })
      // Asks the browser not to clean the training log away.
      void navigator.storage?.persist?.()
      try {
        sessionStorage.removeItem(DRAFT)
      } catch {
        // Nothing was kept.
      }
      // The questions are taken out of the history: back does not lead into them again.
      rewind(step, '/ready', 'forward')
    }, 220)
  }
  return (
    <main class="setup">
      <header class="bar">
        <button class="icon" aria-label="رجوع" onClick={() => back()}>
          <Icon name="back" />
        </button>
        <Loading now={step} parts={QUESTIONS.map((_, i) => (i < step ? 1 : 0))} label={`سؤال ${step + 1} من ${QUESTIONS.length}`} />
        <b class="num">{step + 1}/{QUESTIONS.length}</b>
      </header>
      <section key={step} class="question">
        <h1>
          {q.title} <mark>{q.mark}</mark>
        </h1>
        <p class="hand">{q.said}</p>
        <div class={`options ${q.look}`} role="group" aria-label={`${q.title} ${q.mark}`}>
          {q.options.map((o, i) => (
            <button key={o.value} style={{ '--i': i }} aria-pressed={q.many ? chosen.includes(o.value as number) : p[q.key] === o.value} disabled={week && chosen.length >= 5 && !chosen.includes(o.value as number)} onClick={() => (q.many ? flip(o.value as number) : pick(o.value as Profile[keyof Profile]))}>
              {o.image && <img src={o.image} alt="" />}
              {o.big && <b>{o.big}</b>}
              <i class="tickmark"><Icon name="check" /></i>
              <span>
                <strong>{o.title}</strong>
                {o.note && <small>{o.note}</small>}
              </span>
            </button>
          ))}
        </div>
        {week && <p class="hint" role="status">{hint(chosen as number[])}</p>}
        {q.many && (
          <button class="main" disabled={week && chosen.length < 2} onClick={() => pick(chosen as Profile[keyof Profile])}>
            {chosen.length ? 'تمام، كمل' : week ? 'اختار أيامك' : 'لأ، كله تمام'}
            <Icon name="next" />
          </button>
        )}
        {step === 0 && active && <p class="note">عندك تمرينة شغالة دلوقتي. لو كملت لآخر سؤال هتتمسح.</p>}
        {step === 0 && <small class="legal">لو عندك إصابة أو مرض مزمن أو حمل، اسأل دكتور قبل ما تبدأ. الكلام هنا إرشاد عام مش نصيحة طبية.</small>}
      </section>
    </main>
  )
}

export function Ready() {
  const { plan, profile } = useStore()
  const [note, setNote] = useState('')
  if (!profile) return <Welcome />
  const moves = new Set(plan.flatMap((d) => d.items.map((i) => i.exercise))).size
  return (
    <main class="ready">
      <h1>
        برنامجك <mark>جاهز</mark>
      </h1>
      <div class="bento">
        <div class="t-red"><b><Count to={WEEKS} /></b><span>أسبوع</span></div>
        <div class="t-white"><b><Count to={profile.days} /></b><span>{profile.days === 2 ? 'يومين في الأسبوع' : 'أيام في الأسبوع'}</span></div>
        <div class="t-yellow"><b><Count to={moves} /></b><span>{unit(moves, MOVES_)}</span></div>
      </div>
      <section>
        <h2>أسبوعك</h2>
        <ol class="agenda">
          {plan.map((d, i) => (
            <li key={i} style={{ '--i': i }}>
              <img src={art(scene(d))} alt="" />
              <span>
                <small>{d.weekday === undefined ? `تمرينة ${i + 1}` : `يوم ${WEEKDAYS[d.weekday]}`}</small>
                <strong>{d.name}</strong>
              </span>
              <b>{minutes(d)}<small> دقيقة</small></b>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <div class="why">
          <p class="hand">ليه عملتهولك كده؟</p>
          <ul>{reasons(profile, plan).map((r) => <li key={r}><Icon name="check" />{r}</li>)}</ul>
        </div>
      </section>
      <section>
        <h2>رحلة الـ 12 أسبوع</h2>
        <ol class="phases">
          {PHASES.map((f) => (
            <li key={f.from} style={{ '--weeks': f.to - f.from + 1 }}>
              <b class="num">{f.from === f.to ? f.from : `${f.from}–${f.to}`}</b>
              <span><strong>{f.name}</strong><small>{f.said}</small></span>
            </li>
          ))}
        </ol>
      </section>
      {profile.weekdays && (
        <section class="remind">
          <h2>أفكرك <mark>إمتى؟</mark></h2>
          <div>
            <input type="time" aria-label="ساعة التمرين" value={profile.time ?? '19:00'} onChange={(e) => e.currentTarget.value && set({ profile: { ...profile, time: e.currentTarget.value } })} />
            <button class="ghost" onClick={() => remind(profile.weekdays!, profile.time ?? '19:00').then(setNote, () => setNote('التذكير ما اتظبطش. جرب تاني من الإعدادات.'))}>فكرني</button>
          </div>
          {note && <p class="note" role="status">{note}</p>}
        </section>
      )}
      <button class="main" onClick={() => home('forward')}>
        ادخل على أول تمرينة
        <Icon name="next" />
      </button>
    </main>
  )
}
