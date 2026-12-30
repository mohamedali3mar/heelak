import type { Mistake } from '../../web/src/player'

export type Equipment = 'body' | 'dumbbell' | 'barbell' | 'machine' | 'cable' | 'kettlebell' | 'band' | 'strap' | 'cardio' | 'mobility'

export interface Exercise {
  id: string
  ar: string
  en: string
  equipment: Equipment
  muscles: { name: string; share: number }[]
  mistakes: (Mistake & { label: string })[]
  /** Text to search in. */
  key: string
}

type Row = [string, string, string, Equipment, [number, number][], [string, string, number][]]
export interface CatalogFile {
  muscles: string[]
  mistakes: string[]
  rows: Row[]
}

export const EQUIPMENT: Record<Equipment, string> = {
  body: 'وزن الجسم',
  dumbbell: 'دمبل',
  barbell: 'بار',
  machine: 'أجهزة',
  cable: 'كابل',
  kettlebell: 'كيتل بل',
  band: 'أستك',
  strap: 'حبال التعليق',
  cardio: 'كارديو',
  mobility: 'إطالة ومرونة',
}

/** People type Arabic with and without hamza, dots and marks. */
export function plain(text: string) {
  return text
    .toLowerCase()
    .replace(/[\u064b-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ض(?=هر)/g, 'ظ')
    .replace(/-/g, ' ')
}

export function readCatalog(file: CatalogFile) {
  return file.rows.map(([id, ar, en, equipment, muscles, mistakes]): Exercise => {
    const worked = muscles.map(([i, share]) => ({ name: file.muscles[i], share }))
    return {
      id,
      ar,
      en,
      equipment,
      muscles: worked,
      mistakes: mistakes.map(([mistake, region, i]) => ({ id: mistake, region, label: file.mistakes[i] })),
      key: plain(`${ar} ${en} ${worked.map((m) => m.name).join(' ')} ${EQUIPMENT[equipment]}`),
    }
  })
}

export function find(all: Exercise[], query: string, muscle = '', equipment = '') {
  const words = plain(query).split(/\s+/).filter(Boolean)
  const found = all.filter(
    (e) => words.every((w) => e.key.includes(w)) && (!muscle || e.muscles.some((m) => m.name === muscle)) && (!equipment || e.equipment === equipment),
  )
  if (!muscle) return found
  const share = (e: Exercise) => Math.max(...e.muscles.filter((m) => m.name === muscle).map((m) => m.share))
  return found.sort((a, b) => share(b) - share(a))
}
