import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import es from '../public/es-AR.js'
import catalog from '../public/foods-es.js'
import { tr, preferredLanguage, setLanguage } from '../public/i18n.js'
import { foods, groups, search, portion } from '../public/foods.js'
import { formatNutrition, total, meals } from '../public/planner.js'
import { recipePrompt } from '../public/recipes.js'

test('explicit choice overrides the browser language', () => {
  assert.equal(preferredLanguage(null, 'es-MX'), 'es-AR')
  assert.equal(preferredLanguage('en', 'es-AR'), 'en')
  assert.equal(preferredLanguage('es-AR', 'en'), 'es-AR')
  assert.equal(preferredLanguage('bad', 'fr'), 'en')
})
test('Spanish covers the UI, meals, catalog and preparation notes', () => {
  for (const key of [
    ...groups,
    ...foods.flatMap((f) => [f.name, f.family, f.note]),
  ])
    assert.ok(catalog[key], key)
  for (const meal of meals) assert.ok(es[meal], meal)
  for (const file of ['app', 'calculator', 'recipes', 'meal-guide']) {
    const code = readFileSync(
      new URL('../public/' + file + '.js', import.meta.url),
      'utf8',
    )
    const keys = [...code.matchAll(/\btr\(\s*(['"])(.*?)\1\s*,?\s*\)/g)]
    assert.ok(keys.length)
    for (const [, , key] of keys) assert.ok(Object.hasOwn(es, key), key)
  }
})
test('switching keeps portions and nutrition identical while translating search and recipes', () => {
  const plate = {
    rows: [
      { food: foods.find((f) => f.name === 'Chicken'), q: 95.5, lock: true },
    ],
  }
  const before = total(plate)
  for (const language of ['es-AR', 'en']) {
    setLanguage(language)
    for (const query of ['palta', 'avocado'])
      assert.equal(foods[search(-1, '', query)[0]].name, 'Avocado')
    const spanish = language === 'es-AR'
    assert.equal(
      foods[search(-1, '', 'pomelo')[0]].name,
      spanish ? 'Grapefruit' : 'Pomelo',
    )
    assert.equal(tr(' Lock meal').trim(), spanish ? 'Fijar plato' : 'Lock meal')
    assert.equal(formatNutrition(83.42), spanish ? '83,42' : '83.42')
    assert.equal(
      portion(plate.rows[0].food, 95.5),
      spanish ? '95,5 g' : '95.5 g',
    )
    assert.match(
      recipePrompt(plate, 1),
      spanish ? /Pollo · 95,5 g/ : /95.5 g Chicken/,
    )
    assert.deepEqual(total(plate), before)
  }
})
