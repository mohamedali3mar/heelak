import { useEffect, useRef } from 'preact/hooks'

/**
 * The phone's own back button has to do what people expect: close the open layer, go to the question before,
 * and leave the app only from the first screen. Every entry of the history knows how deep it is.
 */
interface Entry {
  depth: number
  layer?: boolean
}
export type Way = 'forward' | 'back' | 'tab'

const entry = () => history.state as Entry | null
let depth = entry()?.depth ?? 0
/** True while several steps back are made at once: the screens in between are not shown. */
let jumping = false
/** `drawn`: the swipe of the phone has already moved the screen. */
type Show = (way: Way, drawn: boolean) => void
let show: Show = () => {}
let drawn = false

/** True on the first screen, where the phone's back button leaves the app. */
export const atStart = () => depth === 0

export const path = () => location.hash.slice(2)
const url = (to: string) => `${location.pathname}${location.search}#${to}`

export function startNav(onShow: Show) {
  show = onShow
  // A layer that was open before a reload is closed now. The first screen gets a hash too: without one Safari sends no hashchange on the way back to it.
  history.replaceState({ depth }, '', location.hash ? undefined : url('/'))
  addEventListener('popstate', (e) => {
    drawn = Boolean(e.hasUAVisualTransition)
    const at = entry()
    // A followed link has no entry yet: the event for the new address gives it one.
    if (at) depth = at.depth
  })
  addEventListener('hashchange', () => {
    if (jumping) return
    const at = entry()
    const way = at ? 'back' : 'forward'
    if (!at) history.replaceState({ depth: ++depth }, '')
    show(way, drawn)
    drawn = false
  })
}

function replace(to: string, way: Way) {
  history.replaceState({ depth }, '', url(to))
  show(way, false)
}

export function go(to: string, way: Way = 'forward') {
  // What opens from a layer takes its place.
  if (entry()?.layer) return replace(to, way)
  history.pushState({ depth: ++depth }, '', url(to))
  show(way, false)
}

export const back = (fallback = '/') => (depth > 0 ? history.back() : replace(fallback, 'back'))

/** Goes some steps back and puts another screen there. */
export function rewind(steps: number, to: string, way: Way = 'back') {
  const n = Math.min(steps, depth)
  if (n <= 0) return replace(to, way)
  jumping = true
  addEventListener('popstate', () => {
    // The event for the new address still follows.
    setTimeout(() => {
      jumping = false
      replace(to, way)
    })
  }, { once: true })
  history.go(-n)
}

/** To the first screen, with nothing left behind it. */
export const home = (way: Way = 'back') => rewind(depth, '/', way)

/** The other tabs stand one step above the first screen. */
export function tab(to: string) {
  if (to === '/') return home('tab')
  if (depth === 0) return go(to, 'tab')
  rewind(depth - 1, to, 'tab')
}

/** While `open`, the back button calls `close` in place of leaving the screen. */
export function useLayer(open: boolean, close: () => void) {
  const latest = useRef(close)
  latest.current = close
  useEffect(() => {
    if (!open) return
    if (!entry()?.layer) history.pushState({ depth: ++depth, layer: true }, '')
    const pop = () => {
      if (!jumping && entry() && !entry()!.layer) latest.current()
    }
    addEventListener('popstate', pop)
    return () => {
      removeEventListener('popstate', pop)
      if (entry()?.layer && !jumping) history.back()
    }
  }, [open])
}
