import { useEffect, useState } from 'preact/hooks'
import { THINGS, scene } from './extras'
import { allowExact, native, restIsLate, save, SITE } from './native'
import { remind } from './remind'
import { home } from './nav'
import { WEEKDAYS } from './coach'
import type { Profile } from './programs'
import { loadPlayer } from './Stage'
import { empty, get, parse, set, useStore } from './store'
import { art, base, Icon, Sheet, thumb } from './ui'
import { lang, SPOKEN, speak, t, type Lang } from './lang'

/** Fetches everything the plan shows. The service worker keeps it. */
async function download(sex: Profile['sex'], onStep: (share: number) => void) {
  const { Library } = await loadPlayer()
  const library = new Library(`${base}data`)
  const { plan } = get()
  const ids = [...new Set(plan.flatMap((d) => d.items.map((i) => i.exercise)))]
  const pictures = [...new Set([...plan.map((d) => scene(d, sex)), 'rest', 'finish', 'face', 'notes', ...THINGS.map((t) => `thing-${t.picture}`)])].map(art)
  const map = ['front', 'back'].flatMap((v) => ['', '-chest', '-back', '-shoulders', '-arms', '-core', '-legs', '-glutes'].filter((p) => v === 'front' || p !== '-chest').map((p) => `${base}muscles/body-${sex}-${v}${p}.webp`))
  await Promise.all([library.skin(sex), ...pictures, ...map].map((url) => fetch(url).then((r) => { if (!r.ok) throw new Error(url) })))
  let done = 0
  for (const id of ids) {
    const { header } = await library.clip(id, sex)
    const gear = [header.prop, header.stationary, ...(header.pieces ?? []).map(([name]) => name), ...(header.rigid ?? [])]
    await Promise.all([library.rig(header.rig), fetch(thumb(id, sex)), ...gear.map((g) => g && library.equipment(g))])
    onStep(++done / ids.length)
  }
}

interface InstallEvent extends Event {
  prompt(): Promise<void>
}
let install: InstallEvent | null = null
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  install = e as InstallEvent
  dispatchEvent(new Event('installable'))
})
const installed = () => matchMedia('(display-mode: standalone)').matches
const apple = /iPhone|iPad/.test(navigator.userAgent)

export function Settings() {
  const state = useStore()
  const { profile, plan } = state
  const [share, setShare] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [privacy, setPrivacy] = useState(false)
  const [late, setLate] = useState(false)
  useEffect(() => void restIsLate().then(setLate, () => {}), [])
  const [asking, setAsking] = useState(false)
  const [, render] = useState(0)
  useEffect(() => {
    const l = () => render((n) => n + 1)
    addEventListener('installable', l)
    return () => removeEventListener('installable', l)
  }, [])
  const backup = () => {
    const file = new File([JSON.stringify(state)], `heelak-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' })
    save(file).catch(() => setNote(t('النسخة ما اتحفظتش. جرب تاني.')))
  }
  const restore = async (file?: File) => {
    if (!file) return
    const next = parse(await file.text())
    if (next) set(next)
    setNote(next ? t('رجعنا بياناتك.') : t('الملف ده مش نسخة من حيلك، فما غيرناش حاجة.'))
  }
  const fetchAll = async () => {
    setNote('')
    setShare(0)
    try {
      await download(profile!.sex, setShare)
      setNote(navigator.serviceWorker?.controller ? t('برنامجك جاهز من غير نت.') : t('اتحمل، بس المتصفح ده مش بيحفظه للاستخدام من غير نت.'))
    } catch {
      setNote(t('التحميل وقف. اتأكد من النت وجرب تاني، وهيكمل من مكانه.'))
    }
    setShare(null)
  }
  return (
    <main class="settings">
      <header class="top"><h1>{t('ظبطها')}{' '}<mark>{t('على مزاجك')}</mark></h1></header>
      <div class="page">
        <section class="group">
          <div class="line">
            <span><strong>{t('اللغة')}</strong></span>
            <div class="seg" role="group" aria-label={t('اللغة')}>
              {(Object.keys(SPOKEN) as Lang[]).map((l) => <button key={l} lang={l} aria-pressed={l === lang} onClick={() => l !== lang && speak(l)}>{SPOKEN[l]}</button>)}
            </div>
          </div>
        </section>
        {profile && (
          <section class="group">
            <div class="line">
              <span><strong>{t('المجسم اللي بيشرح')}</strong></span>
              <div class="seg" role="group" aria-label={t('المجسم')}>
                <button aria-pressed={profile.sex === 'male'} onClick={() => set({ profile: { ...profile, sex: 'male' } })}>{t('راجل')}</button>
                <button aria-pressed={profile.sex === 'female'} onClick={() => set({ profile: { ...profile, sex: 'female' } })}>{t('ست')}</button>
              </div>
            </div>
            {profile.weekdays && (
              <div class="line">
                <span><strong>{t('فكرني بالتمرين')}</strong><small>{profile.weekdays.map((d) => WEEKDAYS[d]).join(t('، '))}</small></span>
                <span class="when">
                  <input type="time" aria-label={t('ساعة التمرين')} value={profile.time ?? '19:00'} onChange={(e) => e.currentTarget.value && set({ profile: { ...profile, time: e.currentTarget.value } })} />
                  <button class="second" onClick={() => remind(profile.weekdays!, profile.time ?? '19:00').then(setNote, () => setNote(t('التذكير ما اتظبطش. جرب تاني.')))}>{t('ظبط')}</button>
                </span>
              </div>
            )}
            <a class="line" href="#/setup"><span><strong>{t('برنامج جديد')}</strong><small>{t('سجل تمارينك بيفضل زي ما هو')}</small></span><Icon name="next" /></a>
          </section>
        )}
        {!native() && <section class="group">
          {plan.length > 0 && (
            <button class="line" disabled={share !== null} onClick={fetchAll}>
              <span><strong>{share === null ? t('اشتغل من غير نت') : t`بيتحمل ${Math.round(share * 100)}%`}</strong><small>{t('حمل شرح تمارين برنامجك مرة واحدة')}</small></span>
              <Icon name="down" />
            </button>
          )}
          {!installed() && install && (
            <button class="line" onClick={() => void install!.prompt()}><span><strong>{t('حط حيلك على موبايلك')}</strong><small>{t('هيفتح زي أي تطبيق')}</small></span><Icon name="down" /></button>
          )}
          {!installed() && !install && apple && (
            <div class="line"><span><strong>{t('حط حيلك على موبايلك')}</strong><small>{t('من سفاري: دوس زرار المشاركة، وبعدها "إضافة إلى الشاشة الرئيسية"')}</small></span></div>
          )}
        </section>}
        <section class="group">
          <p class="line dim">{t('بياناتك محفوظة على جهازك بس. لو مسحت')}{' '}{native() ? t('التطبيق') : t('بيانات المتصفح')}{' '}{t('أو غيرت الموبايل هتضيع، فاحفظ نسخة كل فترة.')}</p>
          <button class="line" onClick={backup}><span><strong>{t('احفظ نسخة من بياناتك')}</strong></span><Icon name="share" /></button>
          <label class="line"><span><strong>{t('رجع نسخة')}</strong></span><Icon name="down" /><input type="file" accept="application/json,.json" onChange={(e) => { void restore(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} /></label>
          <button class="line danger" onClick={() => setAsking(true)}><span><strong>{t('امسح كل بياناتي')}</strong></span></button>
        </section>
        {late && (
          <section class="group">
            <button class="line" onClick={() => allowExact().then(setLate, () => {})}><span><strong>{t('تنبيه الراحة في ثانيته')}</strong><small>{t('اسمح للتطبيق بالمنبهات، ومن غيرها ممكن يتأخر دقيقة')}</small></span><Icon name="next" /></button>
          </section>
        )}
        <section class="group">
          <button class="line" onClick={() => setPrivacy(true)}><span><strong>{t('الخصوصية')}</strong><small>{t('مفيش حاجة بتتبعت لحد')}</small></span><Icon name="next" /></button>
        </section>
        <p role="status" class="note" hidden={!note}>{note}</p>
        <small class="legal">{t('الكلام هنا إرشاد عام مش نصيحة طبية. التمارين والمجسمات من مشروع TalktoFit 3D Exercises المفتوح المصدر.')}{' '}<a href={`${base}licenses.txt`}>{t('التراخيص')}</a></small>
      </div>
      {privacy && (
        <Sheet title={t('الخصوصية')} onClose={() => setPrivacy(false)}>
          <p>{t('برنامجك وتمارينك ووزنك محفوظين على جهازك بس. مفيش حساب، ومفيش إعلانات، ومفيش أي تتبع.')}</p>
          <p>{t('لو عملت مشاركة لفاتورة أو تحدي، إنت اللي بتختار تبعتها لمين.')}</p>
          <p>{t('تقدر تمسح كل بياناتك في أي وقت من الصفحة دي.')}</p>
          <p><a href={`${SITE}privacy/${lang === 'en' ? '#en' : ''}`}>{t('سياسة الخصوصية كاملة')}</a></p>
        </Sheet>
      )}
      {asking && (
        <Sheet title={t('تمسح كل بياناتك؟')} onClose={() => setAsking(false)}>
          <p>{t('البرنامج وسجل التمارين والأوزان هيتمسحوا ومش هيرجعوا.')}</p>
          <button class="main danger" onClick={() => { set(empty()); home() }}>{t('امسح')}</button>
        </Sheet>
      )}
    </main>
  )
}
