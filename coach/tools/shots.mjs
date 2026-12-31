/* global document, fetch, window, localStorage */
// Takes the real screens that the store pictures and the website are made of. Needs `npm run coach:dev` and Chrome: node coach/tools/shots.mjs <folder with playwright-core> [ar|en] [phone|tablet]
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'

const [, , modules, onlyLang, onlySize] = process.argv
const { chromium } = createRequire(modules + '/x.js')('playwright-core')
const url = 'http://localhost:5180/'
const out = new URL('../../store/screens/', import.meta.url).pathname
const sizes = { phone: { width: 402, height: 874, scale: 3 }, tablet: { width: 1032, height: 1376, scale: 2 } }
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })

/** Four weeks of a person who trains three days a week, made with the app's own plan. */
async function fill() {
  const { makePlan } = await import('/src/programs.ts')
  const DAY = 86_400_000
  const now = Date.now()
  const today = new Date(now).getDay()
  const weekdays = [today, (today + 2) % 7, (today + 4) % 7].sort()
  const profile = { goal: 'muscle', level: 'trained', place: 'gym', days: 3, minutes: 45, sex: 'male', weekdays, focus: 'chest', limits: [], time: '19:00' }
  const plan = makePlan(profile)
  const first = { barbell: 42.5, machine: 40, cable: 25, dumbbell: 14 }
  const all = await window.catalogReady
  const kind = new Map(all.map((e) => [e.id, e.equipment]))
  const sessions = []
  for (let back = 27, n = 0; back > 0; back--) {
    const date = new Date(now - back * DAY)
    const day = plan.findIndex((d) => d.weekday === date.getDay())
    if (day < 0) continue
    date.setHours(19, 5, 0, 0)
    const step = Math.floor(n++ / 3)
    sessions.push({ id: date.getTime(), name: plan[day].name, day, start: date.getTime(), end: date.getTime() + 46 * 60_000, entries: plan[day].items.map((i) => {
      const base = first[kind.get(i.exercise)] ?? 0
      return { ...i, logs: Array.from({ length: i.sets }, () => ({ weight: base ? base + step * 2.5 : 0, reps: Math.max(i.min ?? 8, 10) })) }
    }) })
  }
  const kg = [84.2, 83.6, 83.1, 82.5, 81.9]
  localStorage['captain-v1'] = JSON.stringify({ profile, plan, planStart: now - 27 * DAY, sessions, active: null, at: 0, restUntil: 0, restFor: 0, weights: kg.map((k, i) => ({ date: now - (26 - i * 6) * DAY, kg: k })), dares: { 'push-up': 38 } })
}

async function take(lang, size) {
  const { width, height, scale } = sizes[size]
  const dir = `${out}${lang}/${size}/`
  mkdirSync(dir, { recursive: true })
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, locale: lang === 'ar' ? 'ar-EG' : 'en-US', hasTouch: true, isMobile: size === 'phone', reducedMotion: 'reduce' })
  const page = await context.newPage()
  page.setDefaultTimeout(15_000)
  page.on('pageerror', (e) => console.log(lang, size, String(e)))
  await page.goto(url)
  await page.evaluate(async (l) => {
    localStorage['heelak-lang'] = l
    const { readCatalog } = await import('/src/catalog.ts')
    window.catalogReady = fetch('catalog.json').then((r) => r.json()).then(readCatalog)
  }, lang)
  await page.evaluate(fill)
  const go = async (hash, wait) => { await page.goto(url + hash); await page.reload(); await page.waitForSelector(wait) }
  const shot = async (name) => { await page.waitForTimeout(1500); await page.screenshot({ path: `${dir}${name}.png` }) }
  const model = '.view canvas:not(.wait)'
  await go('#/', '.home'); await shot('today')
  await page.locator('.cover .main').click(); await page.waitForSelector(model); await shot('workout')
  await page.locator('.mistakes button').first().click(); await page.waitForTimeout(600); await shot('mistake')
  await page.locator('.mistakes button').first().click()
  await page.locator('.work .main').click(); await page.waitForSelector('.rest'); await shot('rest')
  await page.evaluate(() => {
    // The rest of the sets, as if they were lifted.
    const s = JSON.parse(localStorage['captain-v1'])
    const last = s.sessions.filter((x) => x.day === s.active.day).at(-1)
    s.active.entries = s.active.entries.map((e, i) => ({ ...e, logs: (last.entries[i]?.logs ?? []).map((l) => ({ ...l, weight: l.weight ? l.weight + 2.5 : 0 })) }))
    s.active.start = Date.now() - 47 * 60_000
    s.restUntil = 0
    s.at = s.active.entries.length - 1
    localStorage['captain-v1'] = JSON.stringify(s)
  })
  await page.reload(); await page.waitForSelector('.workout')
  await page.locator('.workout .bar button').first().click(); await page.locator('.sheet .main').click()
  await page.waitForSelector('.finish'); await page.waitForTimeout(3000); await shot('receipt')
  await go('#/progress', '.journey'); await shot('progress')
  await page.evaluate(() => window.scrollTo(0, document.querySelector('.bodymap').getBoundingClientRect().top + window.scrollY - 90)); await shot('muscles')
  await go('#/library', '.doors'); await shot('library')
  await go('#/exercise/barbell-bench-press', model); await shot('exercise')
  await go('#/spin', '.wheel'); await shot('spin')
  await go('#/dare', '.moves'); await shot('dare')
  await context.close()
}
await Promise.all(['ar', 'en'].filter((l) => !onlyLang || l === onlyLang).flatMap((l) => Object.keys(sizes).filter((s) => !onlySize || s === onlySize).map((s) => take(l, s).catch((e) => console.log('FAIL', l, s, String(e).slice(0, 600))))))
await browser.close()
