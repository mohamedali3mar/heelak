/* global document */
// Puts the store pictures together from the screens of shots.mjs. Needs `npm run coach:dev` for the fonts: node coach/tools/store.mjs <folder with playwright-core> [ar|en]
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { icon, wordmark } from './logo.mjs'

const { chromium } = createRequire(process.argv[2] + '/x.js')('playwright-core')
const store = new URL('../../store/', import.meta.url).pathname
const file = (path) => `data:image/${path.endsWith('png') ? 'png' : 'jpeg'};base64,${readFileSync(store + path).toString('base64')}`

const DARK = { back: 'radial-gradient(90% 60% at 50% 30%, #1f6664, #0c3a3b 70%)', ink: '#fffdf8', mark: '#ffc933', marked: '#072425' }
const RED = { back: 'radial-gradient(90% 60% at 50% 30%, #ff6a50, #ff4b33 70%)', ink: '#fffdf8', mark: '#072425', marked: '#fffdf8' }
const YELLOW = { back: '#ffc51f', ink: '#072425', mark: '#0c3a3b', marked: '#ffc933' }
const CREAM = { back: '#f6f0e4', ink: '#072425', mark: '#ff4b33', marked: '#fffdf8' }
const SLIDES = [
  { screen: null, look: YELLOW, ar: ['شد حيلك..', 'والباقي عليا'], en: ['You lift.', "I've got the rest."] },
  { screen: 'today', look: DARK, ar: ['برنامج', 'على مقاسك'], en: ['A plan', 'made for you'] },
  { screen: 'exercise', look: RED, ar: ['684 تمرين', 'بيتشرحوا 3D'], en: ['684 exercises', 'shown in 3D'] },
  { screen: 'mistake', look: CREAM, ar: ['شوف الغلط', 'قبل ما تعمله'], en: ['Spot mistakes', 'before you lift'] },
  { screen: 'workout', look: YELLOW, ar: ['وزنك الجاي', 'محسوبلك'], en: ['Your next weight', 'worked out'] },
  { screen: 'muscles', look: DARK, ar: ['نوّر عضلاتك', 'كل أسبوع'], en: ['Light up', 'every muscle'] },
  { screen: 'receipt', look: RED, ar: ['فاتورتك', 'خالصة بالعرق'], en: ['Your receipt,', 'paid in sweat'] },
  { screen: 'dare', look: CREAM, ar: ['تحدى صاحبك', 'في دقيقة'], en: ['Dare a friend', 'for one minute'] },
]
/** Tablets show fewer: the screens that fill the wide space. */
const TABLET = [null, 'today', 'exercise', 'muscles', 'library']
const OUT = [
  { dir: 'google-play', name: 'phone', width: 1080, height: 1920, device: 'phone' },
  { dir: 'google-play', name: 'tablet', width: 1440, height: 2560, device: 'tablet' },
  { dir: 'app-store', name: 'iphone-6.9', width: 1320, height: 2868, device: 'phone' },
  { dir: 'app-store', name: 'ipad-13', width: 2064, height: 2752, device: 'tablet' },
]
const browser = await chromium.launch({ channel: 'chrome' })

function slide(s, lang, { width: w, height: h, device }) {
  const wide = device === 'tablet'
  const title = Math.min(w * (wide ? 0.088 : 0.112), h * 0.066) * (lang === 'en' && !wide ? 0.88 : 1)
  const { look } = s
  const head = `<div style="position:absolute;z-index:2;inset:${h * 0.05}px 0 auto;text-align:center;font:850 ${title}px/1.42 'Alexandria Variable'">${s[lang][0]}<br><span style="display:inline-block;background:${look.mark};color:${look.marked};border-radius:${title * 0.2}px;padding:0 ${title * 0.26}px ${title * 0.1}px">${s[lang][1]}</span></div>`
  if (!s.screen) {
    return `${head}<div style="position:absolute;inset:auto 0 0;height:${h * 0.72}px;background:url(${file('art/coach-lifting.jpg')}) center bottom/${wide ? 'auto 100%' : 'cover'} no-repeat"></div>
      <div style="position:absolute;z-index:2;inset:auto 0 ${h * 0.045}px;display:grid;place-items:center"><div style="background:#0c3a3b;border-radius:${w * 0.05}px;padding:${w * 0.032}px ${w * 0.05}px;width:${w * (wide ? 0.32 : 0.42)}px">${wordmark('#fffdf8', lang)}</div></div>`
  }
  const width = wide ? w * (h > w * 1.7 ? 0.9 : 0.8) : Math.min(w * 0.8, h * 0.44)
  const rim = width * (wide ? 0.022 : 0.03)
  return `${head}<div style="position:absolute;left:${(w - width) / 2}px;top:${h * 0.05 + title * 2.84 + h * 0.035}px;width:${width}px;box-sizing:border-box;padding:${rim}px;background:#04191a;border-radius:${width * (wide ? 0.055 : 0.13)}px;box-shadow:0 ${w * 0.03}px ${w * 0.08}px #0008, inset 0 0 0 ${rim * 0.15}px #3f6665">
    <img src="${file(`screens/${lang}/${device}/${s.screen}.png`)}" style="display:block;width:100%;border-radius:${width * (wide ? 0.036 : 0.102)}px"></div>`
}

async function draw(page, body, width, height, path) {
  await page.setViewportSize({ width, height })
  await page.evaluate(async (html) => {
    document.body.innerHTML = html
    await Promise.all([...document.images].map((i) => i.decode()))
    await document.fonts.ready
  }, body)
  await page.screenshot({ path, ...(path.endsWith('jpg') ? { type: 'jpeg', quality: 92 } : {}) })
}

async function language(lang) {
  const page = await browser.newPage()
  await page.goto('http://localhost:5180/')
  await page.waitForSelector('#app main')
  const frame = (back, ink, inner) => `<div dir="${lang === 'ar' ? 'rtl' : 'ltr'}" style="position:fixed;inset:0;overflow:hidden;background:${back};color:${ink}">${inner}</div>`
  for (const size of OUT) {
    const dir = `${store}${size.dir}/${lang}/${size.name}/`
    mkdirSync(dir, { recursive: true })
    const slides = size.device === 'tablet' ? TABLET.map((n) => SLIDES.find((s) => s.screen === n) ?? { screen: 'library', look: RED, ar: ['دور على', 'أي عضلة'], en: ['Look up', 'any muscle'] }) : SLIDES
    for (const [i, s] of slides.entries()) await draw(page, frame(s.look.back, s.look.ink, slide(s, lang, size)), size.width, size.height, `${dir}${i + 1}-${s.screen ?? 'coach'}.jpg`)
  }
  // The wide picture at the top of the Google Play page. The coach's phone shows the app.
  const text = lang === 'ar' ? ['شد حيلك..', 'والباقي عليا'] : ['You lift.', "I've got the rest."]
  
  await draw(page, frame('#01343c', '#fffdf8', `<div dir="ltr" style="position:absolute;right:0;top:-14px;width:1024px;height:683px;background:url(${file('art/coach-with-phone.jpg')}) center/cover">
      <img src="${file(`screens/${lang}/phone/today.png`)}" style="position:absolute;left:541.5px;top:113px;width:80.5px;height:170px;object-fit:cover;object-position:top;border-radius:9px"></div>
    <div style="position:absolute;left:54px;top:0;bottom:0;width:440px;display:grid;align-content:center;gap:26px"><div style="width:210px">${wordmark('#fffdf8', lang)}</div>
    <div style="font:850 ${lang === 'ar' ? 62 : 45}px/1.45 'Alexandria Variable'">${text[0]}<br><span style="display:inline-block;background:#ffc933;color:#072425;border-radius:12px;padding:0 16px 14px">${text[1]}</span></div></div>`), 1024, 500, `${store}google-play/${lang}/feature-graphic.jpg`)
  await page.close()
}
await Promise.all(['ar', 'en'].filter((l) => !process.argv[3] || l === process.argv[3]).map(language))
const page = await browser.newPage()
await draw(page, `<body style="margin:0"><div style="position:fixed;inset:0;display:grid">${icon()}</div>`, 512, 512, `${store}google-play/icon-512.png`)
copyFileSync(new URL('../ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', import.meta.url), `${store}app-store/icon-1024.png`)
await browser.close()
