/* global document */
// Writes the pages about the app (about/, about/en/, privacy/) and their pictures. Needs `npm run coach:dev`, the screens of shots.mjs and Chrome: node coach/tools/site.mjs <folder with playwright-core>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const { chromium } = createRequire(process.argv[2] + '/x.js')('playwright-core')
const root = new URL('../', import.meta.url).pathname
const store = new URL('../../store/', import.meta.url).pathname
const LIVE = 'https://mohamedali3mar.github.io/heelak/'
const SOURCE = 'https://github.com/mohamedali3mar/heelak'

const TEXT = {
  ar: {
    dir: 'rtl', code: 'ar-EG', up: '../', other: 'en/', otherName: 'English', otherCode: 'en', home: './', brand: 'حيلك',
    title: 'حيلك: مدرب جيم مجاني بالعربي والـ 3D',
    about: 'برنامج تمرين على مقاسك، و684 تمرين مشروحين 3D، ومتابعة لأوزانك. من غير حساب ومن غير نت.',
    hero: ['شد حيلك..', 'والباقي عليا'], lead: 'مدربك المجاني في الجيم. يعملك برنامج على أيامك إنت، يوريك كل حركة 3D، ويقولك تزود الوزن إمتى.',
    open: 'افتح حيلك', soon: 'بيشتغل على أي موبايل من المتصفح. وقريبًا على جوجل بلاي وآب ستور.',
    tape: ['684 تمرين 3D', 'من غير نت', 'من غير حساب', 'من غير إعلانات', 'عربي وإنجليزي'],
    stepsTitle: ['من الباب', 'لأول عدة'], steps: [['8 أسئلة', 'هدفك، وأيامك الفاضية، والأدوات اللي عندك، وأي حاجة بتوجعك.'], ['برنامج 12 أسبوع', 'متقسم على أيامك بحيث كل عضلة ترتاح قبل ما تشتغل تاني.'], ['ابدأ وسجل', 'الوزن والعدات وعداد الراحة في شاشة واحدة، بصباع واحد.']],
    features: [
      ['exercise', 'لف الجسم', 'بصباعك', 'كل تمرين مجسم 3D بتلفه وتبطأه، والعضلة اللي بتشتغل منورة. ودوس على أي خطأ شائع تشوف الغلط جنب الصح.'],
      ['workout', 'الوزن الجاي', 'محسوبلك', 'قفلت العدات؟ يزودلك. تعبت مرتين؟ ينزلك. رجعت بعد غياب؟ يرجعك بالراحة.'],
      ['muscles', 'نوّر', 'عضلاتك', 'خريطة لجسمك بتنور مع كل تمرينة، فتعرف إيه اللي ناسيه قبل ما الأسبوع يخلص.'],
      ['receipt', 'فاتورة', 'بالعرق', 'كل تمرينة بتطلعلك فاتورة بأوزانك وأرقامك الجديدة، تشاركها مع صحابك.'],
      ['dare', 'تحدى صاحبك', 'في دقيقة', 'اعمل أكبر عدد في 60 ثانية، وابعتله اللينك يكسره.'],
    ],
    askTitle: ['قبل', 'ما تسأل'], asks: [
      ['بكام؟', 'مجاني. مفيش اشتراك ولا إعلانات ولا نسخة مدفوعة.'],
      ['محتاج نت؟', 'مرة واحدة بس، تحمل فيها تمارين برنامجك. وبعدها كله شغال جوه الجيم من غير نت.'],
      ['بياناتي بتروح فين؟', 'مش بتروح في حتة. كله محفوظ على جهازك، وتقدر تاخد نسخة منه أو تمسحه في أي وقت.'],
      ['أنزله على الموبايل إزاي؟', 'افتحه من المتصفح واختار "إضافة إلى الشاشة الرئيسية"، وهيفتح زي أي تطبيق.'],
      ['ينفع لو عندي إصابة؟', 'بيشيل التمارين اللي بتحمل على المكان اللي بيوجعك، بس ده إرشاد عام مش نصيحة طبية. اسأل دكتور الأول.'],
    ],
    end: ['يلا؟', 'أول تمرينة مستنياك'], privacy: 'الخصوصية', help: 'مساعدة وبلاغات', source: 'الكود مفتوح المصدر', credit: 'حيلك من تطوير MAO Soft. التمارين والمجسمات من مشروع TalktoFit 3D Exercises المفتوح المصدر.',
  },
  en: {
    dir: 'ltr', code: 'en', up: '../../', other: '../', otherName: 'العربية', otherCode: 'ar', home: './', brand: 'Heelak',
    title: 'Heelak: a free gym coach in 3D',
    about: 'A training plan made for you, 684 exercises in 3D, and your weights tracked. No account, works offline.',
    hero: ['You lift.', "I've got the rest."], lead: 'Your free gym coach. It builds a plan around your days, shows every move in 3D, and tells you when to add weight.',
    open: 'Open Heelak', soon: 'Runs in the browser of any phone. Coming to Google Play and the App Store.',
    tape: ['684 exercises in 3D', 'Works offline', 'No account', 'No ads', 'Arabic and English'],
    stepsTitle: ['From the door', 'to the first rep'], steps: [['8 questions', 'Your goal, your free days, the equipment you have, and anything that hurts.'], ['A 12-week plan', 'Spread over your days, so every muscle rests before it works again.'], ['Start and log', 'Weight, reps and the rest timer on one screen, with one thumb.']],
    features: [
      ['exercise', 'Turn the body', 'with your finger', 'Every exercise is a 3D model you can turn and slow down, with the working muscle lit. Tap a common mistake to see wrong next to right.'],
      ['workout', 'Your next weight', 'worked out', 'Hit all your reps? It goes up. Struggled twice? It comes down. Back after a break? It eases you in.'],
      ['muscles', 'Light up', 'every muscle', 'A map of your body lights up with every workout, so you see what you forgot before the week ends.'],
      ['receipt', 'A receipt', 'paid in sweat', 'Every workout prints a receipt with your weights and new records, ready to share.'],
      ['dare', 'Dare a friend', 'for one minute', 'Do as many as you can in 60 seconds, then send the link and let them beat it.'],
    ],
    askTitle: ['Before', 'you ask'], asks: [
      ['What does it cost?', 'Nothing. No subscription, no ads and no paid version.'],
      ['Does it need a connection?', 'Once, to download the exercises of your plan. After that all of it works offline in the gym.'],
      ['Where does my data go?', 'Nowhere. It stays on your device, and you can back it up or delete it at any time.'],
      ['How do I put it on my phone?', 'Open it in the browser and choose "Add to Home Screen". It then opens like any other app.'],
      ['Can I use it with an injury?', 'It leaves out exercises that load the part that hurts, but this is general guidance, not medical advice. Ask a doctor first.'],
    ],
    end: ['Ready?', 'Your first workout is waiting'], privacy: 'Privacy', help: 'Help and reports', source: 'Open source', credit: 'Heelak is made by MAO Soft. The exercises and 3D models come from the open-source project TalktoFit 3D Exercises.',
  },
}
const PRIVACY = {
  ar: ['سياسة الخصوصية', 'آخر تحديث: 31 ديسمبر 2026', [
    ['المختصر', 'حيلك من تطوير MAO Soft، ومش بيجمع أي بيانات عنك. مفيش حساب، ومفيش إعلانات، ومفيش أدوات تتبع أو تحليلات.'],
    ['إيه اللي بيتحفظ وفين', 'إجاباتك وبرنامجك وتمارينك وأوزانك ووزن جسمك بيتحفظوا على جهازك بس. إحنا مش بنستلمهم ومش بنقدر نشوفهم. لو النسخ الاحتياطي بتاع موبايلك شغال، ممكن بيانات التطبيق تدخل في نسختك الاحتياطية إنت عند جوجل أو آبل.'],
    ['الإشعارات', 'لو وافقت، التطبيق بيفكرك بميعاد التمرين وبنهاية الراحة. الإشعارات بتتعمل على جهازك ومش بتعدي على أي سيرفر.'],
    ['المشاركة', 'فاتورة التمرينة ولينك التحدي ونسخة البيانات بيخرجوا من جهازك بس لما إنت تختار تبعتهم، وللي إنت تختاره.'],
    ['الموقع', 'نسخة الويب مستضافة على GitHub Pages، وGitHub ممكن يسجل عنوان الـ IP للزوار لأسباب أمنية حسب سياسته.'],
    ['مسح بياناتك', 'من "ظبط" اختار "امسح كل بياناتي"، أو امسح التطبيق.'],
    ['الأطفال', 'التطبيق مش موجه للأطفال، ومش بيجمع بيانات من أي حد في أي سن.'],
    ['تواصل', 'أي سؤال عن الخصوصية ابعته من صفحة البلاغات على GitHub.'],
  ]],
  en: ['Privacy policy', 'Last updated: 31 December 2026', [
    ['In short', 'Heelak is made by MAO Soft and collects no data about you. There is no account, there are no ads, and there are no tracking or analytics tools.'],
    ['What is stored, and where', 'Your answers, plan, workouts, weights and body weight are stored on your device only. We do not receive them and cannot see them. If the backup of your phone is on, the data of the app may be part of your own backup at Google or Apple.'],
    ['Notifications', 'If you agree, the app reminds you of your workouts and of the end of a rest. The notifications are made on your device and pass through no server.'],
    ['Sharing', 'The workout receipt, the challenge link and the backup file leave your device only when you choose to send them, and only to whom you choose.'],
    ['The website', 'The web version is hosted on GitHub Pages. GitHub may log the IP addresses of visitors for security, under its own policy.'],
    ['Deleting your data', 'In Settings choose "Delete all my data", or delete the app.'],
    ['Children', 'The app is not aimed at children, and collects no data from anyone of any age.'],
    ['Contact', 'Send any question about privacy through the reports page on GitHub.'],
  ]],
}
const two = ([a, b]) => `${a} <mark>${b}</mark>`
const head = (t, path, title, about, css) => `<!doctype html>
<html lang="${t.code}" dir="${t.dir}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${title}</title>
    <meta name="description" content="${about}" />
    <meta name="theme-color" content="#01343c" />
    <link rel="canonical" href="${LIVE}${path}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${about}" />
    <meta property="og:url" content="${LIVE}${path}" />
    <meta property="og:image" content="${LIVE}about/hero-${t.dir === 'rtl' ? 'ar' : 'en'}.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" href="/icon-192.png" />
    <link rel="stylesheet" href="${css}" />`
const foot = (t, privacy, about) => `
    <footer>
      <nav><a href="${about}">${t.brand}</a><a href="${privacy}">${t.privacy}</a><a href="${SOURCE}/issues">${t.help}</a><a href="${SOURCE}">${t.source}</a></nav>
      <p>${t.credit}</p>
    </footer>
  </body>
</html>
`
function landing(lang) {
  const t = TEXT[lang]
  const tape = t.tape.map((w) => `<b>${w}</b>`).join('')
  return `${head(t, lang === 'ar' ? 'about/' : 'about/en/', t.title, t.about, lang === 'ar' ? './site.css' : '../site.css')}
    <link rel="alternate" hreflang="ar" href="${LIVE}about/" />
    <link rel="alternate" hreflang="en" href="${LIVE}about/en/" />
    <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'MobileApplication', name: t.brand, description: t.about, url: LIVE, applicationCategory: 'HealthApplication', operatingSystem: 'Web, Android, iOS', inLanguage: ['ar', 'en'], offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } })}</script>
  </head>
  <body>
    <header class="hero">
      <img class="scene" src="/about/hero-${lang}.jpg" alt="" width="1536" height="1024" fetchpriority="high" />
      <div class="top"><img src="/logo-${lang}.svg" alt="${t.brand}" width="170" height="55" /><a class="tongue" href="${t.other}" lang="${t.otherCode}">${t.otherName}</a></div>
      <div class="say">
        <h1>${two(t.hero)}</h1>
        <p>${t.lead}</p>
        <a class="go" href="${t.up}">${t.open}</a>
        <small>${t.soon}</small>
      </div>
    </header>
    <div class="tape" aria-hidden="true"><div><span>${tape}${tape}</span><span>${tape}${tape}</span></div></div>
    <main>
      <section class="steps">
        <h2>${two(t.stepsTitle)}</h2>
        <ol>${t.steps.map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join('')}</ol>
      </section>
      <section class="show">
        ${t.features.map(([screen, a, b, text]) => `<article class="${screen}"><div><h2>${two([a, b])}</h2><p>${text}</p></div><img src="/about/${screen}-${lang}.webp" alt="" width="480" height="1044" loading="lazy" /></article>`).join('\n        ')}
      </section>
      <section class="asks">
        <h2>${two(t.askTitle)}</h2>
        <div>${t.asks.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>
      </section>
      <section class="end">
        <img src="/about/lifting.webp" alt="" width="800" height="1200" loading="lazy" />
        <div><h2>${two(t.end)}</h2><a class="go" href="${t.up}">${t.open}</a></div>
      </section>
    </main>${foot(t, `${t.up}privacy/${lang === 'en' ? '#en' : ''}`, t.home)}`
}
const policy = (lang) => {
  const [title, date, parts] = PRIVACY[lang]
  return `<article id="${lang}" lang="${TEXT[lang].code}" dir="${TEXT[lang].dir}"><h1>${title}</h1><p class="date">${date}</p>${parts.map(([h, p]) => `<h2>${h}</h2><p>${p}</p>`).join('')}</article>`
}
writeFileSync(`${root}about/index.html`, landing('ar'))
writeFileSync(`${root}about/en/index.html`, landing('en'))
writeFileSync(`${root}privacy/index.html`, `${head(TEXT.ar, 'privacy/', 'حيلك: سياسة الخصوصية | Heelak privacy policy', PRIVACY.en[2][0][1], '../about/site.css')}
  </head>
  <body class="policy">
    <div class="top"><a href="../about/"><img src="/logo-ar.svg" alt="حيلك" width="170" height="55" /></a><a class="tongue" href="#en" lang="en">English</a></div>
    <main>${policy('ar')}${policy('en')}</main>${foot(TEXT.ar, './', '../about/')}`)

// The pictures: small copies of the screens, and the coach with the app on his phone.
const out = `${root}public/about/`
mkdirSync(out, { recursive: true })
const data = (path) => `data:image/${path.endsWith('png') ? 'png' : 'jpeg'};base64,${readFileSync(store + path).toString('base64')}`
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
const save = async (path, type, width, height, parts) => {
  const url = await page.evaluate(async ([type, width, height, parts]) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const g = canvas.getContext('2d')
    g.imageSmoothingQuality = 'high'
    for (const [src, x, y, w, h, r] of parts) {
      const image = new globalThis.Image()
      image.src = src
      await image.decode()
      g.save()
      if (r) { g.beginPath(); g.roundRect(x, y, w, h, r); g.clip() }
      const s = Math.max(w / image.width, h / image.height)
      g.drawImage(image, 0, 0, w / s, h / s, x, y, w, h)
      g.restore()
    }
    return canvas.toDataURL(type, 0.82)
  }, [type, width, height, parts])
  writeFileSync(out + path, Buffer.from(url.split(',')[1], 'base64'))
}
for (const lang of ['ar', 'en']) {
  await save(`hero-${lang}.jpg`, 'image/jpeg', 1536, 1024, [[data('art/coach-with-phone.jpg'), 0, 0, 1536, 1024, 0], [data(`screens/${lang}/phone/today.png`), 812, 169, 121, 256, 13]])
  for (const [screen] of TEXT[lang].features) await save(`${screen}-${lang}.webp`, 'image/webp', 480, 1044, [[data(`screens/${lang}/phone/${screen}.png`), 0, 0, 480, 1044, 0]])
}
await save('lifting.webp', 'image/webp', 800, 1200, [[data('art/coach-lifting.jpg'), 0, 0, 800, 1200, 0]])
await browser.close()
