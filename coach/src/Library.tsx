import { useLayoutEffect, useMemo, useState } from 'preact/hooks'
import { EQUIPMENT, find, type Exercise } from './catalog'
import { best, history } from './coach'
import { back, useLayer } from './nav'
import { Stage } from './Stage'
import { useStore } from './store'
import { base, count, date, Icon, MOVES_, number, Row } from './ui'
import { english, t } from './lang'

/** The doors to the library. A door filters by a muscle or by the equipment. */
export const DOORS: { name: string; picture: string; muscle?: string; equipment?: string }[] = [
  { name: t('صدر'), picture: 'chest', muscle: 'الصدر' },
  { name: t('ضهر'), picture: 'back', muscle: 'المجنص' },
  { name: t('رجل'), picture: 'quads', muscle: 'الفخذ الأمامي' },
  { name: t('كتف'), picture: 'shoulders', muscle: 'الكتف الجانبي' },
  { name: t('بايسبس'), picture: 'biceps', muscle: 'البايسبس' },
  { name: t('ترايسبس'), picture: 'triceps', muscle: 'الترايسبس' },
  { name: t('مؤخرة'), picture: 'glutes', muscle: 'المؤخرة' },
  { name: t('بطن وجذع'), picture: 'core', muscle: 'عضلات الجذع' },
  { name: t('كارديو'), picture: 'cardio', equipment: 'cardio' },
  { name: t('إطالة'), picture: 'stretch', equipment: 'mobility' },
]

const memory = { query: '', muscle: '', equipment: '', scroll: 0 }
export function Library({ all }: { all: Exercise[] }) {
  const { profile } = useStore()
  const [{ query, muscle, equipment }, setFilter] = useState({ query: memory.query, muscle: memory.muscle, equipment: memory.equipment })
  const [limit, setLimit] = useState(() => 30 + Math.ceil(memory.scroll / 60))
  const muscles = useMemo(() => [...new Set(all.flatMap((e) => e.muscles.map((m) => m.name)))], [all])
  const found = useMemo(() => find(all, query, muscle, equipment), [all, query, muscle, equipment])
  const door = DOORS.find((d) => (d.muscle ?? '') === muscle && (d.equipment ?? '') === equipment)
  const filtered = Boolean(query || muscle || equipment)
  useLayoutEffect(() => {
    scrollTo(0, memory.scroll)
    const keep = () => (memory.scroll = scrollY)
    addEventListener('scroll', keep, { passive: true })
    return () => removeEventListener('scroll', keep)
  }, [])
  Object.assign(memory, { query, muscle, equipment })
  const put = (change: Partial<{ query: string; muscle: string; equipment: string }>) => {
    setFilter({ query, muscle, equipment, ...change })
    setLimit(30)
  }
  const clear = () => {
    put({ query: '', muscle: '', equipment: '' })
    scrollTo(0, 0)
  }
  useLayer(filtered, clear)
  const more = (node: HTMLElement | null) => {
    if (!node) return
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      seen.disconnect()
      setLimit((n) => n + 60)
    }, { rootMargin: '900px' })
    seen.observe(node)
  }
  return (
    <main class="library">
      <header class="top">
        {filtered && <button class="icon" aria-label={t('رجوع لكل التمارين')} onClick={clear}><Icon name="back" /></button>}
        <h1>{door ? <>{t('تمارين|title')}{' '}<mark>{door.name}</mark></> : <>{t('684 تمرين..')}{' '}<mark>{t('بيتشرحوا قدامك')}</mark></>}</h1>
        <label class="search">
          <Icon name="search" />
          <input type="search" placeholder={t('دور على تمرين أو عضلة')} aria-label={t('دور على تمرين أو عضلة')} value={query} onInput={(e) => put({ query: e.currentTarget.value })} />
        </label>
      </header>
      <div class="page">
        {!filtered && (
          <section>
            <h2>{t('عاوز تشتغل على إيه؟')}</h2>
            <div class="doors">
              {DOORS.map((d) => (
                <button key={d.name} onClick={() => { put({ muscle: d.muscle ?? '', equipment: d.equipment ?? '' }); scrollTo(0, 0) }}>
                  <strong>{d.name}</strong>
                  <img src={`${base}muscles/${d.picture}.webp`} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          </section>
        )}
        <div class="filters">
          <select aria-label={t('العضلة')} value={muscle} onChange={(e) => put({ muscle: e.currentTarget.value })}>
            <option value="">{t('كل العضلات')}</option>
            {muscles.map((m) => <option key={m} value={m}>{t(m)}</option>)}
          </select>
          <select aria-label={t('الأدوات')} value={equipment} onChange={(e) => put({ equipment: e.currentTarget.value })}>
            <option value="">{t('كل الأدوات')}</option>
            {Object.entries(EQUIPMENT).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
          {filtered && <button class="icon" aria-label={t('امسح الاختيارات')} onClick={clear}><Icon name="close" /></button>}
        </div>
        <p class="dim" role="status">{found.length ? count(found.length, MOVES_) : t('مفيش تمرين بالاسم ده. جرب اسم العضلة، أو الاسم بالإنجليزي.')}</p>
        <div class="cards">
          {found.slice(0, limit).map((e) => (
            <Row key={e.id} exercise={e} sex={profile?.sex ?? 'male'} note={`${EQUIPMENT[e.equipment]} · ${t(e.muscles[0].name)}`} href={`#/exercise/${e.id}`} />
          ))}
        </div>
        {found.length > limit && <div key={limit} ref={more} />}
      </div>
    </main>
  )
}

export function ExercisePage({ byId, id }: { byId: Map<string, Exercise>; id: string }) {
  const { profile, sessions } = useStore()
  const [sex, setSex] = useState(profile?.sex ?? 'male')
  const e = byId.get(id)
  if (!e) return <main class="page plain"><h1>{t('التمرين ده مش موجود')}</h1><a class="main" href="#/library">{t('كل التمارين')}</a></main>
  const past = history(sessions, id)
  const top = best(past.flatMap((h) => h.entry.logs))
  return (
    <main class="exercise">
      <header class="bar">
        <button class="icon" aria-label={t('رجوع')} onClick={() => back('/library')}><Icon name="back" /></button>
        <div class="seg" role="group" aria-label={t('المجسم')}>
          <button aria-pressed={sex === 'male'} onClick={() => setSex('male')}>{t('راجل')}</button>
          <button aria-pressed={sex === 'female'} onClick={() => setSex('female')}>{t('ست')}</button>
        </div>
      </header>
      <Stage exercise={e} sex={sex}>
        <div class="title">
          <h1>{e.name}</h1>
          <p>{!english && <><bdi>{e.en}</bdi> · </>}{EQUIPMENT[e.equipment]}</p>
        </div>
      </Stage>
      {past.length > 0 && (
        <div class="page">
          <section>
            <h2>{t('سجلك هنا')}</h2>
            {top > 0 && <p class="bignum"><b>{number(top)}</b>{' '}{t('كجم أقصى وزن متوقع لعدة واحدة')}</p>}
            <ul class="log-list">
              {past.slice(-6).reverse().map((h) => (
                <li key={h.date}><span>{date(h.date)}</span><bdi>{h.entry.logs.map((l) => (l.weight ? `${number(l.weight)}×${l.reps}` : l.reps)).join('  ')}</bdi></li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </main>
  )
}
