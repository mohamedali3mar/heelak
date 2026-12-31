import type { ComponentChildren } from 'preact'
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks'
import type { Exercise } from './catalog'
import { useLayer } from './nav'
import type { Day, Item } from './programs'
import { english, lang, t } from './lang'

export const base = import.meta.env.BASE_URL
export const thumb = (id: string, sex: string) => `${base}thumbs/${id}-${sex}.webp`
export const art = (name: string) => `${base}art/${name}.webp`
/** True when the person asked their device for less movement. */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const number = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 })
export const date = (t: number) => new Date(t).toLocaleDateString(english ? 'en-GB' : 'ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' })
/** Phones with an Arabic keyboard send Arabic digits. */
export const digits = (text: string) => text.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[٫,]/, '.')

type Forms = [one: string, two: string, few: string, many: string]
/** Arabic counts: one, two, 3 to 10, and the rest. */
export function count(n: number, [one, two, few, many]: Forms) {
  if (n === 1) return one
  if (n === 2) return two
  return `${number(n)} ${unit(n, [one, two, few, many])}`
}
/** Only the word, for a number that is shown on its own. */
export function unit(n: number, [one, , few, many]: Forms) {
  if (english && n === 1 && one) return one.replace('1 ', '')
  const end = n % 100
  return end >= 3 && end <= 10 ? few : many
}
export const SETS: Forms = [t('مجموعة واحدة'), t('مجموعتين'), t('مجموعات'), t('مجموعة')]
export const REPS: Forms = [t('عدة واحدة'), t('عدتين'), t('عدات'), t('عدة')]
export const MOVES_: Forms = [t('تمرين واحد'), t('تمرينين'), t('تمارين'), t('تمرين')]
export const KILOS: Forms = [t('كيلو واحد'), t('2 كيلو'), t('كيلو'), t('كيلو')]
export const WEEKS_: Forms = [t('أسبوع واحد'), t('أسبوعين'), t('أسابيع'), t('أسبوع')]

export const range = (i: Item) => `${i.min}–${i.max}`
export const doseText = (i: Item) => `${count(i.sets, SETS)} × ${range(i)} ${i.timed ? t('ثانية') : t('عدة')}`

/** Every day of a plan has its own scene. */
const SCENES: [RegExp, string][] = [
  [/كامل أ/, 'full'],
  [/كامل ب|دفع/, 'push'],
  [/سحب|علوي ب/, 'pull'],
  [/علوي/, 'upper'],
  [/./, 'legs'],
]
export const scene = (day: Pick<Day, 'name'>) => SCENES.find(([match]) => match.test(day.name))![1]

const paths: Record<string, string> = {
  today: 'M4 11.5 12 4l8 7.5V20h-5.5v-5h-5v5H4z',
  list: 'M4 9.5v5M7 7v10M17 7v10M20 9.5v5M7 12h10',
  chart: 'M4 17l5-6 4 3.5L20 6M20 6h-5M20 6v5',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8v4.4M9 14.8v4.4',
  back: 'M9 5l7 7-7 7',
  next: 'M15 5l-7 7 7 7',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  swap: 'M4 8h14l-3.5-3.5M20 16H6l3.5 3.5',
  play: 'M8 5.5v13l10.5-6.5z',
  pause: 'M8.5 6v12M15.5 6v12',
  close: 'M6 6l12 12M18 6L6 18',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20',
  share: 'M12 15V4M8 7.5 12 4l4 3.5M5 13v7h14v-7',
  down: 'M12 4v11M8 11.5l4 3.5 4-3.5M5 20h14',
  slow: 'M12 7v5l3 2M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16z',
  shrink: 'M5 9l7 7 7-7',
}
export const Icon = ({ name }: { name: string }) => (
  <svg class="svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d={paths[english && name === 'back' ? 'next' : english && name === 'next' ? 'back' : name]} />
  </svg>
)

export const Logo = () => (
  <img class="logo" src={`${base}logo-${lang}.svg`} alt={t('حيلك')} width="136" height="44" />
)

/** A number that counts up to its value. */
export function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    if (!to || calm() || document.hidden) return
    let frame = 0
    const start = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 700))
      node.textContent = number(Math.round(to * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(step)
      else node.textContent = number(to)
    }
    node.textContent = '0'
    frame = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(frame)
      node.textContent = number(to)
    }
  }, [to])
  return <span ref={ref}>{number(to)}</span>
}

/** The red plate: how much is done, and how much of the rest is left. */
export function Plate({ share, label, children, class: name = '' }: { share: number; label: string; children?: ComponentChildren; class?: string }) {
  const round = 2 * Math.PI * 45
  return (
    <div class={`plate ${name}`} role="img" aria-label={label}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle class="disc" cx="50" cy="50" r="39" />
        <circle class="groove" cx="50" cy="50" r="32" />
        <circle class="track" cx="50" cy="50" r="45" />
        <circle class="done" cx="50" cy="50" r="45" stroke-dasharray={`${round * Math.max(0, Math.min(1, share))} ${round}`} />
      </svg>
      <div>{children}</div>
    </div>
  )
}

export function Thumb({ id, sex }: { id: string; sex: string }) {
  return (
    <span class="thumb">
      <img src={thumb(id, sex)} alt="" width="192" height="192" loading="lazy" decoding="async" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
    </span>
  )
}

export function Row({ exercise, sex, note, href, onClick, order }: { exercise: Exercise; sex: string; note: ComponentChildren; href?: string; onClick?: () => void; order?: number }) {
  const inner = (
    <>
      <Thumb id={exercise.id} sex={sex} />
      <span class="text">
        <strong>{exercise.name}</strong>
        <small>{note}</small>
      </span>
      {order !== undefined && <span class="order">{order}</span>}
    </>
  )
  return href ? (
    <a class="row" href={href}>
      {inner}
    </a>
  ) : (
    <button class="row" onClick={onClick}>
      {inner}
    </button>
  )
}

export function Said({ children }: { children: ComponentChildren }) {
  return (
    <div class="said">
      <img src={art('face')} alt="" width="112" height="112" />
      <p>{children}</p>
    </div>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ComponentChildren }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => ref.current?.showModal(), [])
  useLayer(true, () => ref.current?.close())
  return (
    <dialog ref={ref} class="sheet" aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <div>
        <header>
          <h2>{title}</h2>
          <button class="icon" aria-label={t('قفل')} onClick={() => ref.current?.close()}>
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
