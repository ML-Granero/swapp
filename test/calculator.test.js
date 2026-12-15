import test from 'node:test'
import assert from 'node:assert/strict'
import {
  manualRow,
  restore,
  serialize,
  validQuantity,
} from '../public/calculator.js'
import { foods } from '../public/foods.js'
import { total, sum } from '../public/planner.js'
const item = (name) => manualRow(foods.find((f) => f.name === name))
test('manual quantities stay fixed, independent of suggested ranges and steps', () => {
  const state = restore(null)
  state.plates[1].rows = [
    { ...item('Chicken'), q: 17.5 },
    { ...item('Eggs'), q: 1.5 },
  ]
  state.plates[3].rows = [{ ...item('Olive oil'), q: 2 }]
  const restored = restore(serialize(state))
  assert.deepEqual(restored, state)
  const day = sum(restored.plates.map(total))
  assert.ok(Math.abs(day[0] - (165 * 0.175 + 77.5 * 1.5 + 15.912)) < 0.0001)
  assert.deepEqual(restored, state)
})
test('invalid quantities are rejected', () => {
  for (const x of [null, 0, -1, Infinity, NaN, 1e10])
    assert.equal(validQuantity(x), false)
  assert.equal(validQuantity(0.25), true)
})
import { balance, formatNutrition } from '../public/planner.js'
import { search } from '../public/foods.js'
test('calculator totals recover chicken, cooked broccoli and rice across serving ranges', () => {
  for (const quantities of [
    [100, 100, 100],
    [150, 100, 200],
    [120, 150, 180],
    [50, 40, 50],
    [250, 250, 350],
  ]) {
    const original = ['Chicken', 'Broccoli', 'Rice'].map((name, i) => ({
      ...item(name),
      q: quantities[i],
    }))
    const goal = total({ rows: original })
    for (const order of [
      [0, 1, 2],
      [2, 0, 1],
      [1, 2, 0],
    ]) {
      const rows = order.map((i) => ({
        ...original[i],
        q: original[i].food.min,
      }))
      balance({ rows }, goal)
      assert.deepEqual(
        rows.map((r) => r.q),
        order.map((i) => quantities[i]),
      )
      assert.deepEqual(
        total({ rows }).map(formatNutrition),
        goal.map(formatNutrition),
      )
    }
  }
})
test('exact ingredient names precede variants, and locks remain fixed', () => {
  assert.equal(foods[search(-1, '', 'broccoli')[0]].name, 'Broccoli')
  const rows = ['Chicken', 'Broccoli', 'Rice'].map(item)
  rows[0].lock = true
  const goal = [330, 36.09, 35.35, 4.26]
  balance({ rows }, goal)
  assert.deepEqual(
    rows.map((r) => r.q),
    [100, 100, 100],
  )
  assert.deepEqual(
    total({ rows }).map(formatNutrition),
    goal.map(formatNutrition),
  )
})
test('calculator keeps outside foods across reloads separately from meal rows', () => {
  const state = restore(null)
  state.extras.push({
    name: 'Protein bar',
    basis: 'serving',
    quantity: 1,
    values: [200, 20, 15, 5],
  })
  assert.deepEqual(restore(serialize(state)), state)
  assert.ok(state.plates.every((p) => p.rows.length === 0))
})
