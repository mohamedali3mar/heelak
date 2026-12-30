import { useEffect, useState } from 'preact/hooks'
import { THINGS } from './extras'
import { native, save } from './native'
import { remind } from './remind'
import { home } from './nav'
import { WEEKDAYS } from './coach'
import type { Profile } from './programs'
import { loadPlayer } from './Stage'
import { empty, get, parse, set, useStore } from './store'
import { art, base, Icon, scene, Sheet, thumb } from './ui'

/** Fetches everything the plan shows. The service worker keeps it. */
async function download(sex: Profile['sex'], onStep: (share: number) => void) {
  const { Library } = await loadPlayer()
  const library = new Library(`${base}data`)
  const { plan } = get()
  const ids = [...new Set(plan.flatMap((d) => d.items.map((i) => i.exercise)))]
  const pictures = [...new Set([...plan.map(scene), 'rest', 'finish', 'face', 'notes', ...THINGS.map((t) => `thing-${t.picture}`)])].map(art)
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
  const [asking, setAsking] = useState(false)
  const [, render] = useState(0)
  useEffect(() => {
    const l = () => render((n) => n + 1)
    addEventListener('installable', l)
    return () => removeEventListener('installable', l)
  }, [])
  const backup = () => {
    const file = new File([JSON.stringify(state)], `heelak-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' })
    save(file).catch(() => setNote('النسخة ما اتحفظتش. جرب تاني.'))
  }
  const restore = async (file?: File) => {
    if (!file) return
    const next = parse(await file.text())
    if (next) set(next)
    setNote(next ? 'رجعنا بياناتك.' : 'الملف ده مش نسخة من حيلك، فما غيرناش حاجة.')
  }
  const fetchAll = async () => {
    setNote('')
    setShare(0)
    try {
      await download(profile!.sex, setShare)
      setNote(navigator.serviceWorker?.controller ? 'برنامجك جاهز من غير نت.' : 'اتحمل، بس المتصفح ده مش بيحفظه للاستخدام من غير نت.')
    } catch {
      setNote('التحميل وقف. اتأكد من النت وجرب تاني، وهيكمل من مكانه.')
    }
    setShare(null)
  }
  return (
    <main class="settings">
      <header class="top"><h1>ظبطها <mark>على مزاجك</mark></h1></header>
      <div class="page">
        {profile && (
          <section class="group">
            <div class="line">
              <span><strong>المجسم اللي بيشرح</strong></span>
              <div class="seg" role="group" aria-label="المجسم">
                <button aria-pressed={profile.sex === 'male'} onClick={() => set({ profile: { ...profile, sex: 'male' } })}>راجل</button>
                <button aria-pressed={profile.sex === 'female'} onClick={() => set({ profile: { ...profile, sex: 'female' } })}>ست</button>
              </div>
            </div>
            {profile.weekdays && (
              <div class="line">
                <span><strong>فكرني بالتمرين</strong><small>{profile.weekdays.map((d) => WEEKDAYS[d]).join('، ')}</small></span>
                <span class="when">
                  <input type="time" aria-label="ساعة التمرين" value={profile.time ?? '19:00'} onChange={(e) => e.currentTarget.value && set({ profile: { ...profile, time: e.currentTarget.value } })} />
                  <button class="second" onClick={() => remind(profile.weekdays!, profile.time ?? '19:00').then(setNote, () => setNote('التذكير ما اتظبطش. جرب تاني.'))}>ظبط</button>
                </span>
              </div>
            )}
            <a class="line" href="#/setup"><span><strong>برنامج جديد</strong><small>سجل تمارينك بيفضل زي ما هو</small></span><Icon name="next" /></a>
          </section>
        )}
        {!native() && <section class="group">
          {plan.length > 0 && (
            <button class="line" disabled={share !== null} onClick={fetchAll}>
              <span><strong>{share === null ? 'اشتغل من غير نت' : `بيتحمل ${Math.round(share * 100)}%`}</strong><small>حمل شرح تمارين برنامجك مرة واحدة</small></span>
              <Icon name="down" />
            </button>
          )}
          {!installed() && install && (
            <button class="line" onClick={() => void install!.prompt()}><span><strong>حط حيلك على موبايلك</strong><small>هيفتح زي أي تطبيق</small></span><Icon name="down" /></button>
          )}
          {!installed() && !install && apple && (
            <div class="line"><span><strong>حط حيلك على موبايلك</strong><small>من سفاري: دوس زرار المشاركة، وبعدها "إضافة إلى الشاشة الرئيسية"</small></span></div>
          )}
        </section>}
        <section class="group">
          <p class="line dim">بياناتك محفوظة على جهازك بس. لو مسحت {native() ? 'التطبيق' : 'بيانات المتصفح'} أو غيرت الموبايل هتضيع، فاحفظ نسخة كل فترة.</p>
          <button class="line" onClick={backup}><span><strong>احفظ نسخة من بياناتك</strong></span><Icon name="share" /></button>
          <label class="line"><span><strong>رجع نسخة</strong></span><Icon name="down" /><input type="file" accept="application/json,.json" onChange={(e) => { void restore(e.currentTarget.files?.[0]); e.currentTarget.value = '' }} /></label>
          <button class="line danger" onClick={() => setAsking(true)}><span><strong>امسح كل بياناتي</strong></span></button>
        </section>
        <p role="status" class="note" hidden={!note}>{note}</p>
        <small class="legal">الكلام هنا إرشاد عام مش نصيحة طبية. التمارين والمجسمات من مشروع TalktoFit 3D Exercises المفتوح المصدر. <a href={`${base}licenses.txt`}>التراخيص</a></small>
      </div>
      {asking && (
        <Sheet title="تمسح كل بياناتك؟" onClose={() => setAsking(false)}>
          <p>البرنامج وسجل التمارين والأوزان هيتمسحوا ومش هيرجعوا.</p>
          <button class="main danger" onClick={() => { set(empty()); home() }}>امسح</button>
        </Sheet>
      )}
    </main>
  )
}
