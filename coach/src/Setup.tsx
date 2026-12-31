import { useEffect, useRef, useState } from 'preact/hooks'
import { shortDay, WEEKDAYS, WEEKS } from './coach'
import { back, go, home, rewind } from './nav'
import { crowded, makePlan, minutes, PHASES, reasons, type Profile } from './programs'
import { remind } from './remind'
import { Loading, Tape } from './shapes'
import { set, useStore } from './store'
import { scene } from './extras'
import { art, base, Count, Icon, Logo, MOVES_, thumb, unit } from './ui'
import { english, SPOKEN, speak, t } from './lang'

export function Welcome() {
  const other = english ? 'ar' : 'en'
  return (
    <main class="welcome">
      <picture>
        <source media="(min-width: 60rem)" srcset={art('cover')} />
        <img class="back" src={art('hero')} alt={t('الكابتن واقف قدام طارة حمرا كبيرة')} />
      </picture>
      <Logo />
      <button class="tongue" lang={other} onClick={() => speak(other)}>{SPOKEN[other]}</button>
      <Tape words={[t('684 تمرين 3D'), t('من غير نت'), t('من غير حساب'), t('مجاني للآخر')]} />
      <div class="words">
        <h1>
          {t('شد حيلك..')}
          <br />
          <mark>{t('والباقي عليا')}</mark>
        </h1>
        <p>{t('برنامج على مقاسك، وشرح 3D لكل حركة، ومتابعة لأوزانك تمرينة بتمرينة.')}</p>
        <a class="main" href="#/setup">
          {t('يلا نبدأ')}
          <Icon name="next" />
        </a>
        <a class="quiet" href="#/library">
          {t('اتفرج على الـ 684 تمرين الأول')}
        </a>
      </div>
      <span class="sticker" aria-hidden="true">
        <b>{t('مجاني')}</b>
        {t('ومن غير حساب')}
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
    key: 'goal', title: t('عاوز توصل'), mark: t('لإيه؟'), said: t('مفيش إجابة غلط.. قول اللي في نفسك'), look: 'lines',
    options: [
      { value: 'muscle', title: t('أبني عضل'), note: t('أوزان متوسطة وعدات أكتر'), image: art('ask-muscle') },
      { value: 'strength', title: t('أبقى أقوى'), note: t('أوزان أتقل وراحة أطول'), image: art('ask-strength') },
      { value: 'fitness', title: t('أخس وأبقى لايق'), note: t('راحة أقل. ونزول الوزن معظمه من الأكل'), image: art('ask-fitness') },
    ],
  }),
  ask({
    key: 'level', title: t('بتتمرن'), mark: t('من إمتى؟'), said: t('كلنا بدأنا من الصفر'), look: 'lines',
    options: [
      { value: 'new', title: t('لسه بادئ'), note: t('هنبدأ بأجهزة وحركات سهلة'), image: art('ask-new') },
      { value: 'trained', title: t('من 6 شهور وأكتر'), note: t('هندخل على البار والمجموعات الأكتر'), image: art('ask-trained') },
    ],
  }),
  ask({
    key: 'place', title: t('هتتمرن'), mark: t('بإيه؟'), said: t('حتى من غير أدوات.. هنشتغل'), look: 'tiles',
    options: [
      { value: 'gym', title: t('جيم كامل'), note: t('بار وأجهزة وكابلات'), image: art('gym') },
      { value: 'dumbbell', title: t('دمبل في البيت'), note: t('دمبل وبس'), image: art('home') },
      { value: 'body', title: t('وزن جسمك'), note: t('من غير أدوات خالص'), image: art('body') },
    ],
  }),
  ask({
    key: 'weekdays', title: t('فاضي'), mark: t('أنهي أيام؟'), said: t('اختار اللي هتلتزم بيه.. وأنا هرتب الباقي'), look: 'week', many: true,
    options: [6, 0, 1, 2, 3, 4, 5].map((d) => ({ value: d, title: shortDay(d) })),
  }),
  ask({
    key: 'minutes', title: t('معاك وقت'), mark: t('قد إيه؟'), said: t('نص ساعة مظبوطة تكفي'), look: 'numbers',
    options: [
      { value: 30, title: t('دقيقة'), big: '30' },
      { value: 45, title: t('دقيقة'), big: '45' },
      { value: 60, title: t('دقيقة'), big: '60' },
    ],
  }),
  ask({
    key: 'focus', title: t('عاوز'), mark: t('تركز على إيه؟'), said: t('هزودلك شغلها.. من غير ما ننسى الباقي'), look: 'parts',
    options: [
      { value: 'none', title: t('متوازن'), image: `${base}muscles/quads.webp` },
      { value: 'chest', title: t('صدر'), image: `${base}muscles/chest.webp` },
      { value: 'back', title: t('ضهر'), image: `${base}muscles/back.webp` },
      { value: 'shoulders', title: t('كتف'), image: `${base}muscles/shoulders.webp` },
      { value: 'arms', title: t('دراع'), image: `${base}muscles/biceps.webp` },
      { value: 'legs', title: t('رجل'), image: `${base}muscles/cardio.webp` },
      { value: 'glutes', title: t('مؤخرة'), image: `${base}muscles/glutes.webp` },
    ],
  }),
  ask({
    key: 'limits', title: t('في حاجة'), mark: t('بتوجعك؟'), said: t('هبعدك عن اللي يحمل عليها'), look: 'lines', many: true,
    options: [
      { value: 'knee', title: t('الركبة'), note: t('هنقلل السكوات العميق والنط'), image: art('ask-knee') },
      { value: 'back', title: t('أسفل الضهر'), note: t('هنبعد عن الديدليفت والميل'), image: art('ask-back') },
      { value: 'shoulder', title: t('الكتف'), note: t('هنبعد عن الضغط فوق الراس'), image: art('ask-shoulder') },
    ],
  }),
  ask({
    key: 'sex', title: t('مين'), mark: t('يشرحلك؟'), said: t('المجسم ده هيوريك كل حركة'), look: 'tiles',
    options: [
      { value: 'male', title: t('مجسم راجل'), image: thumb('double-kettlebell-clean-and-press', 'male') },
      { value: 'female', title: t('مجسم ست'), image: thumb('double-kettlebell-clean-and-press', 'female') },
    ],
  }),
]

function hint(days: number[]) {
  if (days.length < 2) return t('اختار يومين على الأقل. 3 أيام بداية ممتازة.')
  if (days.length === 5) return t('5 أيام آخرك. جسمك بيكبر في الراحة.')
  if (days.length <= 3 && crowded(days)) return t('في أيام ورا بعض. لو تقدر تسيب يوم بينهم يبقى أحسن، ولو لأ هقسمهالك.')
  return days.length === 4 ? t('تمام. هقسمهم علوي وسفلي.') : t('توزيع ممتاز، بين كل تمرينة والتانية راحة.')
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
        <button class="icon" aria-label={t('رجوع')} onClick={() => back()}>
          <Icon name="back" />
        </button>
        <Loading now={step} parts={QUESTIONS.map((_, i) => (i < step ? 1 : 0))} label={t`سؤال ${step + 1} من ${QUESTIONS.length}`} />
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
            {chosen.length ? t('تمام، كمل') : week ? t('اختار أيامك') : t('لأ، كله تمام')}
            <Icon name="next" />
          </button>
        )}
        {step === 0 && active && <p class="note">{t('عندك تمرينة شغالة دلوقتي. لو كملت لآخر سؤال هتتمسح.')}</p>}
        {step === 0 && <small class="legal">{t('لو عندك إصابة أو مرض مزمن أو حمل، اسأل دكتور قبل ما تبدأ. الكلام هنا إرشاد عام مش نصيحة طبية.')}</small>}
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
        {t('برنامجك')}{' '}<mark>{t('جاهز')}</mark>
      </h1>
      <div class="bento">
        <div class="t-red"><b><Count to={WEEKS} /></b><span>{t('أسبوع')}</span></div>
        <div class="t-white"><b><Count to={profile.days} /></b><span>{unit(profile.days, ['', '', t('أيام'), t('يوم')])}{' '}{t('في الأسبوع')}</span></div>
        <div class="t-yellow"><b><Count to={moves} /></b><span>{unit(moves, MOVES_)}</span></div>
      </div>
      <section>
        <h2>{t('أسبوعك')}</h2>
        <ol class="agenda">
          {plan.map((d, i) => (
            <li key={i} style={{ '--i': i }}>
              <img src={art(scene(d, profile.sex))} alt="" />
              <span>
                <small>{d.weekday === undefined ? t`تمرينة ${i + 1}` : t`يوم ${WEEKDAYS[d.weekday]}`}</small>
                <strong>{t(d.name)}</strong>
              </span>
              <b>{minutes(d)}<small>{' '}{t('دقيقة')}</small></b>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <div class="why">
          <p class="hand">{t('ليه عملتهولك كده؟')}</p>
          <ul>{reasons(profile, plan).map((r) => <li key={r}><Icon name="check" />{r}</li>)}</ul>
        </div>
      </section>
      <section>
        <h2>{t('رحلة الـ 12 أسبوع')}</h2>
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
          <h2>{t('أفكرك')}{' '}<mark>{t('إمتى؟')}</mark></h2>
          <div>
            <input type="time" aria-label={t('ساعة التمرين')} value={profile.time ?? '19:00'} onChange={(e) => e.currentTarget.value && set({ profile: { ...profile, time: e.currentTarget.value } })} />
            <button class="ghost" onClick={() => remind(profile.weekdays!, profile.time ?? '19:00').then(setNote, () => setNote(t('التذكير ما اتظبطش. جرب تاني من الإعدادات.')))}>{t('فكرني')}</button>
          </div>
          {note && <p class="note" role="status">{note}</p>}
        </section>
      )}
      <button class="main" onClick={() => home('forward')}>
        {t('ادخل على أول تمرينة')}
        <Icon name="next" />
      </button>
    </main>
  )
}
