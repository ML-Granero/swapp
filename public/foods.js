import catalogEs from './foods-es.js'
import { isSpanish, unitName } from './i18n.js'
import catalog from './catalog.js'
export const groups = [
  'Meat',
  'Fish & seafood',
  'Eggs & dairy',
  'Vegetables',
  'Fruit',
  'Legumes',
  'Rice & grains',
  'Bread',
  'Oils',
  'Nuts & seeds',
]
export const foods = catalog.map(
  ([
    group,
    family,
    icon,
    name,
    note,
    values,
    min,
    max,
    step,
    unit,
    basis,
    fdc,
    aliases,
  ]) => ({
    group,
    family,
    icon,
    name,
    note,
    values,
    min,
    max,
    step,
    unit,
    basis,
    fdc,
    aliases,
  }),
)
foods.push({
  group: 7,
  family: 'Dough',
  icon: 'bowl_with_spoon',
  name: 'Pie dough',
  note: 'Example only. Unfilled 480 g sheet, 60 g per eighth. Check the package',
  values: [250, 5.1, 31, 12],
  min: 1,
  max: 8,
  step: 1,
  unit: 'eighth',
  basis: 1,
  aliases: 'masa tarta',
})
const halfUnits = new Set(['egg', 'slice'])
export function portion(f, q) {
  if (q === 0.5 && halfUnits.has(f.unit)) return '½ ' + unitName(f.unit)

  if (f.unit === 'eighth')
    return (
      (['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞', '1'][q] ??
        String(q).replace('.', isSpanish() ? ',' : '.') + '/8') +
      (isSpanish() ? ' de tapa · ' : ' sheet · ') +
      String(60 * q).replace('.', isSpanish() ? ',' : '.') +
      ' g'
    )
  return (
    String(q).replace('.', isSpanish() ? ',' : '.') + ' ' + unitName(f.unit, q)
  )
}
const clean = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
const terms = foods.map((f) =>
  clean(
    [
      f.name,
      f.aliases,
      f.family,
      groups[f.group],
      f.note,
      catalogEs[f.name],
      catalogEs[f.family],
      catalogEs[groups[f.group]],
      catalogEs[f.note],
    ].join(' '),
  ),
)
export function search(group = -1, family = '', query = '') {
  const words = clean(query).split(/\s+/)
  const matches = foods.flatMap((f, i) =>
    (group < 0 || group === f.group) &&
    (!family || family === f.family) &&
    words.every((w) => terms[i].includes(w))
      ? [i]
      : [],
  )
  const term = clean(query)
  if (!term) return matches
  let exact = matches.findIndex(
    (i) =>
      clean(isSpanish() ? catalogEs[foods[i].name] : foods[i].name) === term,
  )
  if (exact < 0)
    exact = matches.findIndex(
      (i) =>
        clean(isSpanish() ? foods[i].name : catalogEs[foods[i].name]) === term,
    )
  if (exact > 0) matches.unshift(...matches.splice(exact, 1))
  return matches
}
export const catalogVersion = 3
export function migrate(p) {
  if (p.catalogVersion === catalogVersion) return
  const previous = p.catalogVersion
  p.catalogVersion = catalogVersion
  for (const { food } of [...p.rows, ...(p.original || [])]) {
    if (!halfUnits.has(food?.unit)) continue
    if (food.min === 1) food.min = 0.5
    food.step = 0.5
  }
  if (previous === 2) return
  const rows = p.rows.filter(
    (r) => r.food && foods.some((f) => f.name === r.food.name),
  )
  for (const r of rows) {
    const match = foods.find((f) => f.name === r.food.name)
    if (!match) continue
    if (r.group !== match.group) delete r.family
    r.group = match.group
    r.food = { ...r.food, group: r.group, family: match.family }
  }
  groups.forEach((_, g) => {
    if (!rows.some((r) => r.group === g))
      rows.push({ group: g, food: null, q: 0, lock: false })
  })
  p.rows = rows.sort((a, b) => a.group - b.group)
}
