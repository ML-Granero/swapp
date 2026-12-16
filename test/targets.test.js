import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  canChooseMeal,
  selectedIndex,
  exampleGoal,
  targetCheck,
  switchScope,
} from '../public/targets.js'
const check = (day, selected, goal = exampleGoal(day)) =>
  targetCheck({ day, selected, goal })
test('whole day needs two to four distinct meals and per meal needs exactly one', () => {
  for (let i = 0; i < 4; i++) {
    assert.equal(check(true, [i]).error, 'oneMeal')
    assert.equal(check(false, [i]).error, undefined)
  }
  for (const ids of [
    [0, 3],
    [0, 1, 3],
    [0, 1, 2, 3],
  ]) {
    assert.equal(check(true, ids).error, undefined)
    assert.ok(check(false, ids).error)
  }
  for (const ids of [[], [1, 1], [1, 4]]) assert.ok(check(true, ids).error)
})
test('calorie floor applies only to full days and both modes validate all inputs', () => {
  assert.equal(check(true, [1, 2], [1200, 100, 110, 40]).error, 'dailyMinimum')
  assert.equal(check(false, [1], [500, 30, 59, 16]).error, undefined)
  for (const day of [true, false]) {
    const ids = day ? [0, 1] : [1]
    for (const goal of [
      [0, 100, 120, 40],
      [1800, 0, 0, 0],
      [1800, -1, 40, 20],
      [1800, 10, NaN, 20],
      [1800, 40, 40, Infinity],
    ])
      assert.equal(check(day, ids, goal).error, 'values')
    assert.equal(check(day, ids).mismatch, false)
    assert.equal(check(day, ids).high, false)
    assert.ok(check(day, ids, [2000, 10, 20, 5]).mismatch)
  }
})
test('review prompts use the appropriate scope and also catch high macro totals', () => {
  assert.equal(check(false, [1], exampleGoal(true)).high, true)
  assert.equal(check(true, [1, 3], [4000, 200, 440, 160]).high, true)
  assert.equal(check(false, [1], [500, 100, 100, 50]).high, true)
  assert.equal(check(false, [1], [500, 60, 30, 15]).mismatch, false)
})
test('switching scope keeps the selected plate and preserves separate drafts', () => {
  const draft = {
    day: true,
    goal: [2100, 120, 270, 60],
    selected: [3],
    weights: [0, 0, 0, 100],
    goals: {},
  }
  switchScope(draft, false)
  assert.deepEqual(draft.selected, [3])
  assert.deepEqual(draft.goal, exampleGoal(false))
  draft.goal[0] = 510
  switchScope(draft, true)
  assert.equal(draft.goal[0], 2100)
  assert.equal(targetCheck(draft).error, 'oneMeal')
  switchScope(draft, false)
  assert.equal(draft.goal[0], 510)
})

test('daily selection protects the final pair and allows a replacement after adding a third', () => {
  const draft = { day: true, selected: [1, 3] }
  assert.equal(canChooseMeal(draft, 1), false)
  assert.equal(canChooseMeal(draft, 3), false)
  assert.equal(canChooseMeal(draft, 2), true)
  draft.selected.push(2)
  assert.equal(canChooseMeal(draft, 3), true)
  assert.equal(canChooseMeal({ day: false, selected: [1] }, 3), true)
  assert.equal(canChooseMeal({ ...draft, editing: true }, 0), true)
})

test('editing keeps the active meal by ID or falls back to the first remaining meal', () => {
  assert.equal(selectedIndex([1, 3], 3), 1)
  assert.equal(selectedIndex([0, 1, 2, 3], 1), 1)
  assert.equal(selectedIndex([2], 3), 0)
  assert.equal(
    canChooseMeal({ day: true, selected: [0, 2], editing: true }, 0),
    false,
  )
  assert.equal(
    canChooseMeal({ day: false, selected: [0], editing: true }, 1),
    true,
  )
})
