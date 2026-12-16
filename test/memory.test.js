import { test } from 'node:test'
import assert from 'node:assert/strict'
import { snapshot, restorePlan } from '../public/memory.js'
import { foods, groups } from '../public/foods.js'
const plan = {
  day: true,
  goal: [1800, 100, 200, 60],
  index: 0,
  plates: [
    {
      id: 1,
      weight: 100,
      logged: true,
      original: ['old swap'],
      rows: [
        { food: null },
        { food: foods.find((f) => f.name === 'Chicken'), q: 175, lock: false },
      ],
    },
  ],
  extras: [{ name: 'Outside food' }],
}
test('only the latest reusable plate is retained, with no intake or swap history', () => {
  const raw = snapshot(plan)
  assert.doesNotMatch(raw, /logged|original|Outside food|old swap|extras/)
  const p = restorePlan(raw)
  assert.deepEqual(p.goal, plan.goal)
  assert.deepEqual(p.extras, [])
  assert.equal(p.plates[0].logged, false)
  assert.equal(p.plates[0].rows.length, groups.length)
  assert.equal(p.plates[0].rows[0].q, 175)
  assert.equal(p.plates[0].rows[0].lock, true)
  assert.equal(snapshot(p), raw)
})
test('unrecognized foods, invalid portions and malformed storage are ignored', () => {
  const raw = snapshot(plan)
  for (const input of [
    null,
    '{',
    raw.replace('Chicken', 'missing'),
    raw.replace('175', '-1'),
    raw.replace('1800', '0'),
  ])
    assert.equal(restorePlan(input), null)
})

test('legacy egg and bread portions gain half steps without changing locks or new custom limits', () => {
  const saved = JSON.parse(snapshot(plan))
  delete saved.catalogVersion
  saved.plates[0].rows = ['Eggs', 'Wheat bread'].map((name) => ({
    name,
    q: 2,
    lock: true,
    min: 1,
    max: 3,
  }))
  const restored = restorePlan(JSON.stringify(saved))
  const rows = restored.plates[0].rows.filter((r) => r.food)
  for (const row of rows) {
    assert.deepEqual(
      [row.q, row.lock, row.food.min, row.food.step, row.food.max],
      [2, true, 0.5, 0.5, 3],
    )
    row.food.min = 1
  }
  assert.deepEqual(restorePlan(snapshot(restored)), restored)
})
