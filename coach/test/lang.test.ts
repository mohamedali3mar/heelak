import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { EN } from '../src/en'

const src = new URL('../src/', import.meta.url)
const code = readdirSync(src).filter((f) => /tsx?$/.test(f) && f !== 'en.ts' && f !== 'lang.ts').map((f) => readFileSync(new URL(f, src), 'utf8'))
const arabic = /[\u0600-\u06ff]/

describe('English', () => {
  it('has every text of the code', () => {
    const missing = new Set<string>()
    for (const text of code) {
      for (const [, , key] of text.matchAll(/\bt\((['"])(.*?)\1\)/g)) if (!(key in EN)) missing.add(key)
    }
    expect([...missing]).toEqual([])
  })
  it('has every text with values, with as many of them', () => {
    for (const [ar, en] of Object.entries(EN)) expect(en.split('{').length, ar).toBe(ar.split('{').length)
  })
  it('has no Arabic left in it', () => {
    for (const en of Object.values(EN)) expect(en).not.toMatch(arabic)
  })
  it('has the names of days and muscles that are stored in Arabic', () => {
    const terms = JSON.parse(readFileSync(new URL('../ar/terms.json', import.meta.url), 'utf8')) as { muscles: Record<string, string> }
    for (const name of [...Object.values(terms.muscles), 'جسم كامل أ', 'علوي ب', 'سفلي أ', 'دفع', 'سحب', 'رجل']) expect(EN, name).toHaveProperty([name])
  })
})
