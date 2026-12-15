import test from 'node:test'
import assert from 'node:assert/strict'
import { foods } from '../public/foods.js'
import { recipePrompt, recipeReady } from '../public/recipes.js'
const row = (name, q) => ({
  food: foods.find((f) => f.name === name),
  q,
  lock: true,
})
test('only ready plates with valid quantities can request recipes', () => {
  const plate = { rows: [{ food: null }] }
  assert.equal(recipeReady(plate), false)
  plate.rows.push(row('Chicken', 250), row('Brown rice', 60))
  plate.rows[1].lock = false
  assert.equal(recipePrompt(plate, 1), '')
  assert.ok(recipeReady(plate, true))
  plate.logged = true
  assert.ok(recipeReady(plate))
  plate.rows[1].q = null
  assert.equal(recipeReady(plate, true), false)
})
test('prompt respects the current plate, units and preparation after swaps', () => {
  const plate = {
    rows: [
      row('Chicken', 250),
      row('Brown rice', 60),
      row('Raw broccoli', 150),
      row('Olive oil', 10),
    ],
    extras: [{ name: 'Alfajor' }],
    goal: [1999],
  }
  const text = recipePrompt(plate, 1)
  for (const phrase of [
    'lunch',
    '250 g Chicken',
    'Roasted',
    '60 g Brown rice',
    'cooked',
    '150 g Raw broccoli',
    '10 ml Olive oil',
  ])
    assert.ok(text.includes(phrase))
  assert.doesNotMatch(text, /Alfajor|1999/)
  plate.original = plate.rows.slice()
  plate.rows[0] = row('Eggs', 1.5)
  assert.match(recipePrompt(plate, 1), /1\.5 eggs \(Large/)
  assert.doesNotMatch(recipePrompt(plate, 1), /Chicken/)
})
