// The build fills in the names. The app itself and the exercises are kept apart: an update of the app keeps the downloads.
const APP = 'app-__APP__'
const DATA = 'data-__DATA__'
const SHELL = ['__SHELL__']
// Some servers send "Vary: Origin". The files are the same for everyone, so a saved one always fits.
const saved = (request) => caches.match(request, { ignoreVary: true })

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(APP).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => /^(app|data)-/.test(k) && k !== APP && k !== DATA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return
  const path = url.pathname.slice(new URL(self.registration.scope).pathname.length)
  if (request.mode === 'navigate') {
    // The pages about the app are not the app.
    if (/^(about|privacy)\b/.test(path)) return
    // A new version wins, but a slow gym network must not hold the app up.
    event.respondWith(first(fetch(request), saved('./')))
  } else if (/^(data|thumbs|muscles|art|assets)\//.test(path)) {
    event.respondWith(keep(event, /^assets/.test(path) ? APP : DATA))
  } else {
    event.respondWith(saved(request).then((hit) => hit ?? fetch(request)))
  }
})

async function first(online, stored) {
  // Without a connection this fails before the saved page is found.
  online.catch(() => {})
  const hit = await stored
  if (!hit) return online
  const late = new Promise((done) => setTimeout(() => done(hit), 1500))
  return Promise.race([online.then((r) => (r.ok ? r : hit)).catch(() => hit), late])
}

async function keep(event, name) {
  const hit = await saved(event.request)
  if (hit) return hit
  const response = await fetch(event.request)
  if (response.status === 200) {
    const copy = response.clone()
    event.waitUntil(caches.open(name).then((cache) => cache.put(event.request, copy)).catch(() => {}))
  }
  return response
}
