import { useEffect, useState } from 'preact/hooks'
import type { State } from './coach'
import { readCopy, writeCopy } from './native'

const KEY = 'captain-v1'
export const empty = (): State => ({ profile: null, plan: [], planStart: 0, sessions: [], active: null, at: 0, restUntil: 0, restFor: 0, weights: [], dares: {} })

function isState(value: unknown): value is State {
  const s = value as State | null
  return Boolean(
    s && typeof s === 'object' && Array.isArray(s.plan) && Array.isArray(s.weights) && Array.isArray(s.sessions) &&
      s.sessions.every((x) => typeof x.start === 'number' && Array.isArray(x.entries) && x.entries.every((e) => typeof e.exercise === 'string' && Array.isArray(e.logs))) &&
      s.plan.every((d) => typeof d.name === 'string' && Array.isArray(d.items)) &&
      (s.profile === null || (typeof s.profile === 'object' && typeof s.profile.days === 'number')),
  )
}

export function parse(text: string | null): State | null {
  try {
    const value = JSON.parse(text ?? '')
    return isState(value) ? { ...empty(), ...value } : null
  } catch {
    return null
  }
}

let state = parse(localStorage.getItem(KEY)) ?? empty()
const listeners = new Set<() => void>()
/** False when the browser does not keep what is written, for example without space. */
export let saved = true

export const get = () => state

export function set(change: Partial<State>) {
  state = { ...state, ...change }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    saved = true
  } catch {
    saved = false
  }
  for (const l of listeners) l()
}

export function useStore() {
  const [, render] = useState(0)
  useEffect(() => {
    const l = () => render((n) => n + 1)
    listeners.add(l)
    return () => void listeners.delete(l)
  }, [])
  return state
}

/** In the apps: brings the data back if the web view lost it, and writes every change to a file as well. */
export async function keepCopy() {
  if (localStorage.getItem(KEY) === null) {
    const copy = parse(await readCopy())
    if (copy) set(copy)
  }
  let timer = 0
  const write = () => {
    clearTimeout(timer)
    timer = 0
    writeCopy(JSON.stringify(state))
  }
  if (state.profile) write()
  listeners.add(() => (timer ||= window.setTimeout(write, 400)))
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) write() })
}

// Two open tabs must not overwrite each other.
addEventListener('storage', (e) => {
  if (e.key !== KEY) return
  state = parse(e.newValue) ?? empty()
  for (const l of listeners) l()
})
