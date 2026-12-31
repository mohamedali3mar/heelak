import '@fontsource-variable/alexandria/index.css'
import '@fontsource/ibm-plex-sans-arabic/400.css'
import '@fontsource/ibm-plex-sans-arabic/600.css'
import '@fontsource/aref-ruqaa/700.css'
import './style.css'
import { render } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { readCatalog, type Exercise } from './catalog'
import { Dare } from './Dare'
import { nextDay, startSession } from './coach'
import { Home } from './Home'
import { ExercisePage, Library } from './Library'
import { Progress } from './Progress'
import { Settings } from './Settings'
import { Ready, Setup, Welcome } from './Setup'
import { backButton, native } from './native'
import { PlateButton } from './shapes'
import { path as address, atStart, go, startNav, tab, type Way } from './nav'
import { Spin } from './Spin'
import { get, keepCopy, saved, set, useStore } from './store'
import { art, base, calm, Icon } from './ui'
import { Workout } from './Workout'
import { english, t } from './lang'

document.documentElement.lang = english ? 'en' : 'ar-EG'
document.documentElement.dir = english ? 'ltr' : 'rtl'
if (english) document.title = 'Heelak: your free gym coach'

const TABS = [['', 'today', t('النهارده|tab')], ['library', 'list', t('التمارين')], ['progress', 'chart', t('تقدمك')], ['settings', 'gear', t('ظبط|tab')]]

let row: Element | null = null
addEventListener('click', (e) => (row = (e.target as Element).closest?.('a.row')), true)

function App() {
  const state = useStore()
  const [path, setPath] = useState(address)
  const [books, setBooks] = useState<{ all: Exercise[]; byId: Map<string, Exercise> } | null>(null)
  const [failed, setFailed] = useState(false)
  const load = () => {
    setFailed(false)
    fetch(`${base}catalog.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((file) => {
        const all = readCatalog(file)
        setBooks({ all, byId: new Map(all.map((e) => [e.id, e])) })
      })
      .catch(() => setFailed(true))
  }
  useEffect(() => {
    load()
    startNav((way: Way, drawn: boolean) => {
      const next = address()
      const show = () => {
        if (next !== 'library') scrollTo(0, 0)
        setPath(next)
      }
      if (drawn || !document.startViewTransition || calm() || document.hidden) return show()
      document.documentElement.dataset.way = way
      // The pressed picture grows into the 3D body.
      const pressed = way === 'forward' ? row?.querySelector<HTMLElement>('.thumb') : null
      row = null
      if (pressed) pressed.style.viewTransitionName = 'body'
      const move = document.startViewTransition(async () => {
        show()
        if (pressed) pressed.style.viewTransitionName = ''
        await new Promise((r) => setTimeout(r, 16))
      })
      // A newer move ends this one early. That is fine.
      move.ready.catch(() => {})
      move.finished.catch(() => {})
    })
  }, [])
  const [page, id, extra] = path.split('/')
  const tabAt = Math.max(0, TABS.findIndex(([to]) => to === page || (page === 'exercise' && to === 'library')))
  // The plate stands in the middle of the menu.
  const at = tabAt + (state.plan.length && tabAt > 1 ? 1 : 0)
  const train = () => {
    if (!state.active) set({ active: startSession(state, nextDay(state), Date.now()), at: 0, restUntil: 0 })
    go('/workout')
  }
  if (page === 'setup') return <Setup at={Number(id)} />
  if (page === 'ready') return <Ready />
  if (!state.profile && !['library', 'exercise', 'settings', 'dare'].includes(page)) return <Welcome />
  if (failed) return <main class="page plain"><h1>{t('التطبيق ما اتحملش')}</h1><p>{t('اتأكد من النت.')}</p><button class="main" onClick={load}>{t('جرب تاني')}</button></main>
  if (!books) return <main class="page plain" aria-busy="true" />
  if (page === 'workout') return <Workout {...books} />
  if (page === 'dare') return <Dare key={path} {...books} id={id} reps={extra} />
  if (page === 'spin') return <Spin {...books} />
  return (
    <>
      {page === 'library' ? <Library {...books} />
        : page === 'exercise' ? <ExercisePage key={id} {...books} id={id} />
        : page === 'progress' ? <Progress {...books} />
        : page === 'settings' ? <Settings />
        : <Home key={state.planStart} {...books} />}
      {!saved && <p class="warn" role="alert">{t('المتصفح مش بيحفظ بياناتك. افتح التطبيق من نافذة عادية مش خاصة.')}</p>}
      <nav class={`tabs ${state.plan.length ? 'with-plate' : ''}`} aria-label={t('القايمة')} style={{ '--at': at }}>
        {state.plan.length > 0 && <PlateButton busy={Boolean(state.active)} onClick={train} />}
        {TABS.map(([to, icon, name]) => (
          <a key={to} href={`#/${to}`} onClick={(e) => { e.preventDefault(); if (page !== to) tab(`/${to}`) }} aria-current={page === to || (page === 'exercise' && to === 'library') ? 'page' : undefined}>
            <Icon name={icon} />
            <span>{name}</span>
          </a>
        ))}
      </nav>
    </>
  )
}

// Setting everything first in a font of the system and then again takes a slow phone seconds, so the page waits a moment for its own.
// Meanwhile the picture of the first visit is on its way.
if (!get().plan.length && innerWidth < 960) new Image().src = art('hero')
const fonts = Promise.all(['800 1em "Alexandria Variable"', '400 1em "IBM Plex Sans Arabic"', '600 1em "IBM Plex Sans Arabic"'].map((f) => document.fonts.load(f, english ? 'Heelak' : 'حيلك')))
const copy = native() ? keepCopy().catch(() => {}) : null
void Promise.race([fonts, new Promise((r) => setTimeout(r, 1500))]).catch(() => {}).then(() => copy).then(() => render(<App />, document.getElementById('app')!))
// The app carries all its files, so it needs no service worker.
if (native()) void backButton(atStart)
else if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register(`${base}sw.js`)
