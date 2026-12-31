import { EN } from './en'

export type Lang = 'ar' | 'en'
export const SPOKEN: Record<Lang, string> = { ar: 'العربية', en: 'English' }
const KEY = 'heelak-lang'

/** What the person chose. Before that Arabic, unless nothing about the device speaks for it. */
function choose(): Lang {
  try {
    const chosen = localStorage.getItem(KEY)
    if (chosen === 'ar' || chosen === 'en') return chosen
    const arab = /Cairo|Riyadh|Dubai|Kuwait|Qatar|Bahrain|Muscat|Aden|Baghdad|Amman|Beirut|Damascus|Gaza|Hebron|Tripoli|Tunis|Algiers|Casablanca|Khartoum|Nouakchott/
    return navigator.languages.some((l) => l.startsWith('ar')) || arab.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? 'ar' : 'en'
  } catch {
    return 'ar'
  }
}

export const lang: Lang = choose()
export const english = lang === 'en'

/** Many texts are made once at the start, so another language needs the page anew. The place in the app stays. */
export function speak(next: Lang) {
  localStorage.setItem(KEY, next)
  location.reload()
}

/**
 * The texts stand in the code in Arabic, and `en.ts` has the English for each of them.
 * Use it as t('…') or as t`… ${value} …`, where the key has {} for every value.
 * A word that English says differently from place to place has a note after a bar: t('ظبط|tab').
 */
export function t(text: string | TemplateStringsArray, ...values: unknown[]): string {
  const key = typeof text === 'string' ? text : text.join('{}')
  let n = 0
  return (english ? EN[key] ?? key : key.replace(/\|\w+$/, '')).replace(/\{(\d?)\}/g, (_, i: string) => String(values[i ? Number(i) : n++]))
}
