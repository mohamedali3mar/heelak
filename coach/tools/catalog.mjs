// Joins data/catalog.json with the Arabic names. Run it again after the exercises change: npm run coach:catalog
import { readFileSync, writeFileSync } from 'node:fs'

const at = (path) => new URL(path, import.meta.url)
const text = (path) => readFileSync(at(path), 'utf8')
const exercises = JSON.parse(text('../../data/catalog.json'))
const terms = JSON.parse(text('../ar/terms.json'))

const names = {}
let set = ''
for (const line of text('../ar/names.txt').split('\n').map((l) => l.trim()).filter(Boolean)) {
  if (line.startsWith('# ')) names[(set = line.slice(2))] = []
  else names[set].push(line)
}

const kinds = [
  ['strap', /suspension/i],
  ['kettlebell', /kettlebell/i],
  ['band', /\bband(ed)?\b/i],
  ['cable', /cable|pulldown|pallof|face pull|pushdown|bayesian|single-arm tricep extension/i],
  ['machine', /machine|lever|selectorized|hammer strength|smith|pec deck|leg press|single-leg press|calf press|hack squat|pendulum|leg curl$|hamstring curl$|captain|roman chair|reverse hyper/i],
  ['dumbbell', /dumbbell|arnold|hammer curl|zottman|tate press|spider curl|^floor press|cuban|single legged romanian|devil press|man maker/i],
  ['barbell', /barbell|ez bar|trap bar|landmine|deadlift|rack pull|good mornings|hip thrust|zercher|front squat|pause squat|jm press|z press|bradford|behind-the-neck|clean|snatch|jerk|yates|pendlay|meadows|seal row|belt squat|underhand/i],
]
const free = new Set(['bodyweight-deadlift', 'nordic-hamstring-curl', 'towel-slide-leg-curl', 'stability-ball-leg-curl', 'single-leg-slider-leg-curl', 'single-leg-hip-thrust', 'b-stance-hip-thrust', 'romanian-deadlift-hamstring-sweeps'])

function equipment(e) {
  if (e.set === 'r_cardio') return 'cardio'
  if (e.set === 'q_mobility') return 'mobility'
  if (free.has(e.id)) return 'body'
  return kinds.find(([, match]) => match.test(e.name))?.[0] ?? 'body'
}

const muscles = Object.keys(terms.muscles)
const mistakes = Object.keys(terms.mistakes)
const index = (list, value) => {
  const i = list.indexOf(value)
  if (i < 0) throw new Error(`No Arabic for "${value}"`)
  return i
}
const seen = {}
const rows = exercises.map((e) => {
  const i = (seen[e.set] = (seen[e.set] ?? -1) + 1)
  const ar = names[e.set]?.[i]
  if (!ar) throw new Error(`No Arabic name for ${e.id}`)
  return [e.id, ar, e.name, equipment(e), e.muscles.map((m) => [index(muscles, m.name), m.share]), e.mistakes.map((m) => [m.id, m.region, index(mistakes, m.label)])]
})
for (const [key, list] of Object.entries(names)) {
  if (list.length !== seen[key] + 1) throw new Error(`${key}: ${list.length} Arabic names for ${seen[key] + 1} exercises`)
}

writeFileSync(at('../public/catalog.json'), JSON.stringify({ muscles: Object.values(terms.muscles), mistakes: Object.values(terms.mistakes), wrong: mistakes, rows }))

const packages = ['three', 'preact', '@fontsource-variable/alexandria', '@fontsource/ibm-plex-sans-arabic', '@fontsource/aref-ruqaa', '@capacitor/core', '@capacitor/android', '@capacitor/ios', '@capacitor/haptics', '@capacitor/app', '@capacitor/filesystem', '@capacitor/share', '@capacitor/local-notifications']
writeFileSync(
  at('../public/licenses.txt'),
  [
    ['TalktoFit 3D Exercises (players, exercises and body models)', '../../LICENSE'],
    ['gym3d (gym machines and benches)', '../../data/equipment/gym3d-LICENSE.txt'],
    ...packages.map((name) => [name, `../../node_modules/${name}/LICENSE`]),
  ].map(([name, path]) => `=== ${name} ===\n\n${text(path).trim()}\n`).join('\n\n'),
)
console.log(rows.length, 'exercises')
