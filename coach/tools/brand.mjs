/* global document, setTimeout */
// Draws the logo files, the icons and the picture for shared links. Needs `npm run coach:dev` and Chrome: node coach/tools/brand.mjs <folder with playwright-core>
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { icon, mark, wordmark } from './logo.mjs'

const { chromium } = createRequire(process.argv[2] + '/x.js')('playwright-core')
const out = new URL('../public/', import.meta.url).pathname
const brand = new URL('../brand/', import.meta.url).pathname
mkdirSync(brand, { recursive: true })
for (const lang of ['ar', 'en']) {
  writeFileSync(`${brand}heelak-${lang}-on-dark.svg`, wordmark('#fffdf8', lang))
  writeFileSync(`${brand}heelak-${lang}-on-light.svg`, wordmark('#072425', lang))
  writeFileSync(`${out}logo-${lang}.svg`, wordmark('#fffdf8', lang))
}
writeFileSync(`${brand}icon.svg`, icon())
writeFileSync(`${brand}mark-on-dark.svg`, mark('#fffdf8'))
writeFileSync(`${brand}mark-on-light.svg`, mark('#072425'))
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
for (const [name, size, scale] of [['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-maskable', 512, 0.82]]) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<body style="margin:0;display:grid">${icon(scale)}`)
  await page.screenshot({ path: `${out}${name}.png` })
}
// The icons of the Android app. The system cuts the shape, so the front layer keeps to the middle.
const res = new URL('../android/app/src/main/res/', import.meta.url).pathname
for (const [density, size] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) {
  for (const [name, width, scale, ground, round] of [['ic_launcher', size, 0.94, '#0c3a3b', 22], ['ic_launcher_round', size, 0.8, '#0c3a3b', 50], ['ic_launcher_foreground', size * 2.25, 0.58, 'none', 0]]) {
    await page.setViewportSize({ width, height: width })
    await page.setContent(`<body style="margin:0"><div style="display:grid;border-radius:${round}%;overflow:hidden">${icon(scale, ground)}</div>`)
    await page.screenshot({ path: `${res}mipmap-${density}/${name}.png`, omitBackground: true })
  }
}
// The icon and the first screen of the iPhone app. Apple cuts the corners itself and takes no see-through icon.
const ios = new URL('../ios/App/App/Assets.xcassets/', import.meta.url).pathname
await page.setViewportSize({ width: 1024, height: 1024 })
await page.setContent(`<body style="margin:0;display:grid">${icon()}`)
await page.screenshot({ path: `${ios}AppIcon.appiconset/AppIcon-512@2x.png` })
await page.setViewportSize({ width: 2732, height: 2732 })
await page.setContent(`<body style="margin:0;height:100vh;display:grid;place-items:center;background:#0c3a3b"><div style="width:900px">${wordmark('#fffdf8')}</div>`)
await page.screenshot({ path: `${ios}Splash.imageset/splash.png` })
await page.setViewportSize({ width: 1200, height: 630 })
await page.goto('http://localhost:5180/')
await page.evaluate(async (logo) => {
  document.body.innerHTML = `<div style="position:fixed;inset:0;background:#0a3334 url(art/cover.webp) left center/cover;color:#fff;direction:rtl">
    <div style="position:absolute;right:70px;top:90px;width:580px"><div style="width:320px">${logo}</div>
    <h1 style="font-size:84px;margin:30px 0 20px">شد حيلك..<br><mark style="padding-bottom:.3em">والباقي عليا</mark></h1><p style="font-size:30px">مدربك المجاني في الجيم، بالعربي وبالـ 3D</p></div></div>`
  await document.fonts.ready
  await new Promise((r) => setTimeout(r, 1200))
}, wordmark('#fffdf8'))
await page.screenshot({ path: `${out}cover.jpg`, type: 'jpeg', quality: 86 })
await browser.close()
