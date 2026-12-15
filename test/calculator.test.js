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
