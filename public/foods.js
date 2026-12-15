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
export function portion(f, q) {
  if (f.unit === 'eighth')
    return (
      (['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞', '1'][q] ?? q + '/8') +
      ' sheet · ' +
      60 * q +
      ' g'
    )
  return (
    q + ' ' + f.unit + (!['g', 'ml'].includes(f.unit) && q !== 1 ? 's' : '')
  )
}
const clean = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
const terms = foods.map((f) =>
  clean([f.name, f.aliases, f.family, groups[f.group], f.note].join(' ')),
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
  const exact = matches.findIndex((i) => clean(foods[i].name) === clean(query))
  if (exact > 0) matches.unshift(...matches.splice(exact, 1))
  return matches
}
export function migrate(p) {
  if (p.catalogVersion === 2) return
  p.catalogVersion = 2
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
