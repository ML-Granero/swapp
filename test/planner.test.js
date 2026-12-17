import test from 'node:test'
import assert from 'node:assert/strict'
import { foods } from '../public/foods.js'
import {
  values,
  allocate,
  refresh,
  defaults,
  total,
  minimum,
  guidance,
  zero,
} from '../public/planner.js'
import { ingredient } from '../ingredient.js'
const plan = () => ({
  goal: [2000, 120, 245, 60],
  day: true,
  plates: defaults.map((weight) => ({ weight, rows: [], logged: false })),
})
const add = (p, name, q, lock = false) => {
  const food = foods.find((f) => f.name === name)
  const r = { food, q: q ?? food.min, lock }
  p.rows.push(r)
  return r
}
test('four flexible targets, independent single plate and larger snack', () => {
  const s = plan()
  assert.deepEqual(
    allocate(s).map((t) => t[0]),
    [500, 600, 200, 700],
  )
  assert.equal(guidance(2, 500, 2000), 'larger')
  assert.equal(guidance(2, 200, 2000), '')
  assert.equal(guidance(2, 300, 2000), '')
  s.day = false
  assert.deepEqual(allocate(s)[0], s.goal)
})
test('chicken on its own covers protein and leaves carbs open, bread reduces the portion', () => {
  const s = plan(),
    p = s.plates[1],
    chicken = add(p, 'Chicken')
  refresh(s)
  assert.equal(chicken.q, 115)
  assert.equal(total(p)[2], 0)
  add(p, 'Wheat bread')
  refresh(s)
  assert.ok(chicken.q < 115)
  assert.ok(total(p)[2] > 0)
})
test('minimums and locks reserve enough of the day and logged amounts stay fixed', () => {
  const s = plan(),
    snack = s.plates[2],
    dough = add(snack, 'Pie dough', 2, true)
  const t = refresh(s)
  assert.equal(t[2][0], 500)
  assert.equal(
    t.reduce((n, a) => n + a[0], 0),
    2000,
  )
  assert.equal(dough.q, 2)
  snack.logged = true
  dough.lock = false
  add(s.plates[1], 'Eggs')
  refresh(s)
  assert.equal(dough.q, 2)
  assert.deepEqual(minimum(snack), total(snack))
})
test('last plate gets the balance and no negative targets', () => {
  const s = plan()
  s.plates.slice(0, 3).forEach((p) => {
    p.logged = true
    add(p, 'Eggs', 2)
  })
  assert.equal(allocate(s)[3][0], 1535)
  s.goal = [100, 1, 1, 1]
  assert.deepEqual(allocate(s)[3], zero())
})
test('practical steps hold for the entire catalog with unmet or excessive targets', () => {
  for (const f of foods) {
    const s = plan(),
      p = s.plates[0],
      r = add(p, f.name)
    for (const goal of [[1, 1, 0, 0], [10000, 300, 400, 300], s.goal]) {
      s.goal = goal
      refresh(s)
      assert.ok(r.q >= f.min && r.q <= f.max)
      assert.equal((r.q - f.min) % f.step, 0)
    }
  }
})
test('recipe matches and lookups changing the preparation are rejected', async () => {
  const api = {
    search: async () => [{ name: 'Chicken salad', id: '17' }],
    lookup: async () => ({ name: 'Tomato soup', id: '10' }),
  }
  assert.equal(await ingredient(api, 'Sandwich'), null)
  assert.equal(await ingredient(api, 'Chicken'), null)
  api.search = async () => [{ name: 'Tomatoes', id: '10' }]
  assert.equal(await ingredient(api, 'Tomato'), null)
  api.lookup = async () => ({
    name: 'Tomatoes',
    id: '10',
    values: [18, 0.9, 3.9, 0.2],
  })
  assert.deepEqual(
    (await ingredient(api, 'Tomato')).values,
    [18, 0.9, 3.9, 0.2],
  )
})
import { grade } from '../public/planner.js'
test('small excesses stay lime, larger ones turn yellow then orange, never error red', () => {
  assert.equal(grade(30, 30, 1), 'green')
  assert.equal(grade(5.5, 5, 3), 'lime')
  assert.equal(grade(31.5, 30, 2), 'lime')
  assert.equal(grade(32, 30, 2), 'yellow')
  assert.equal(grade(221, 200, 0), 'orange')
  assert.equal(grade(0.5, 0, 1), 'lime')
  assert.equal(grade(200, 0, 2), 'orange')
})
import { search, groups, migrate } from '../public/foods.js'
import { existsSync } from 'node:fs'
test('each family is searchable, with unique names, complete macros and illustrations', () => {
  assert.equal(groups.length, 10)
  assert.equal(new Set(foods.map((f) => f.name)).size, foods.length)
  for (const [i, f] of foods.entries()) {
    assert.ok(search(f.group, f.family, f.name).includes(i))
    assert.ok(
      f.values.length === 4 &&
        f.values.every((x) => x >= 0 && Number.isFinite(x)),
    )
    assert.ok(f.min > 0 && f.min <= f.max && f.step > 0 && f.basis > 0)
    assert.ok(
      existsSync(
        new URL('../public/foods/' + f.icon + '.png', import.meta.url),
      ),
    )
    assert.ok(f.fdc || f.taco || f.name === 'Pie dough')
  }
  assert.ok(search(5, '', 'garbanzos').length)
  assert.ok(search(3, '', 'jalapeno').length)
  assert.ok(search(0, 'Beef').every((i) => foods[i].family === 'Beef'))
})
test('Argentine hake is searchable in both languages and uses preparation-specific TACO weights', () => {
  for (const term of ['filet de merluza', 'hake', 'merluza comun']) {
    const fish = search(1, 'Fish', term).map((i) => foods[i])
    assert.deepEqual(
      fish.map((f) => f.taco),
      [302, 301],
    )
    assert.deepEqual(
      fish.map((food) => values({ food, q: 100 })),
      [
        [89, 16.6, 0, 2],
        [122, 26.6, 0, 0.9],
      ],
    )
  }
})
test('old sessions retain fixed quantities and split the former protein group', () => {
  const p = {
    rows: ['Chicken', 'Eggs', 'Salmon', 'Black beans'].map((name) => ({
      food: { name },
      group: 0,
      q: 100,
      lock: true,
    })),
  }
  migrate(p)
  migrate(p)
  assert.equal(p.rows.length, groups.length)
  assert.deepEqual(
    p.rows.filter((r) => r.lock).map((r) => r.food.name),
    ['Chicken', 'Salmon', 'Eggs', 'Black beans'],
  )
})
import { proteinBudget } from '../public/planner.js'
test('third meat cannot borrow protein from other meals, but a swap can fit', () => {
  const s = plan()
  s.index = 1
  const p = s.plates[1],
    chicken = add(p, 'Chicken', 115),
    thigh = add(p, 'Chicken thigh')
  const drum = foods.find((f) => f.name === 'Drumstick')
  const b = proteinBudget(s)
  assert.equal(b.limit, 36)
  assert.ok(Math.abs(b.conflict(drum).required - 40.01) < 1e-6)
  assert.equal(b.conflict(drum, thigh), null)
  assert.equal(p.rows.length, 2)
  assert.equal(chicken.q, 115)
  assert.equal(b.conflict(foods.find((f) => f.name === 'Tomato')), null)
})
test('locks and other foods count, exact fit and recovery from excess are allowed', () => {
  const s = plan()
  s.day = false
  s.index = 0
  const p = s.plates[0],
    chicken = add(p, 'Chicken', 100, true)
  add(p, 'Wheat bread')
  const fish = foods.find((f) => f.name === 'Salmon')
  s.goal[1] = minimum(p)[1] + (fish.values[1] * fish.min) / 100
  assert.equal(proteinBudget(s).conflict(fish), null)
  s.goal[1] -= 1
  assert.ok(proteinBudget(s).conflict(fish))
  chicken.lock = false
  assert.equal(proteinBudget(s).conflict(fish), null)
  s.goal[1] = 5
  assert.equal(proteinBudget(s).conflict(fish, chicken), null)
})
import { previewLock, formatNutrition } from '../public/planner.js'
test('manual chicken lock previews the balanced lunch and preserves calculator quantities when all are fixed', () => {
  const s = plan()
  s.day = false
  s.index = 1
  s.goal = [500, 60, 30, 15]
  const p = s.plates[1]
  const chicken = add(p, 'Chicken', 165)
  add(p, 'Raw broccoli', 150, true)
  add(p, 'Brown rice', 60, true)
  const oil = add(p, 'Olive oil', 10)
  assert.equal(previewLock(s, 0, 165), null)
  const preview = previewLock(s, 0, 250)
  assert.equal(formatNutrition(preview.excess), '23.42')
  assert.equal(chicken.q, 165)
  assert.equal(oil.q, 10)
  Object.assign(chicken, { q: 250, lock: true })
  refresh(s)
  assert.equal(chicken.q, 250)
  assert.deepEqual(total(p), preview.totals)
  assert.ok(proteinBudget(s).conflict(chicken.food))
  Object.assign(oil, { q: 10, lock: true })
  refresh(s)
  assert.deepEqual(
    total(p).map((v) => formatNutrition(v)),
    ['616.86', '83.42', '25.31', '19.06'],
  )
})
test('saved dairy moves out of drinks without changing portions or locks', () => {
  const milk = foods.find((f) => f.name === 'Milk')
  const p = {
    rows: Array.from({ length: 10 }, (_, group) => ({ group, food: null })),
  }
  p.rows[9] = {
    group: 9,
    family: 'Dairy',
    food: { ...milk, group: 9, family: 'Dairy' },
    q: 225,
    lock: true,
  }
  const before = total(p)
  migrate(p)
  migrate(p)
  assert.deepEqual(total(p), before)
  assert.equal(p.rows.length, groups.length)
  assert.equal(p.rows[2].food.name, 'Milk')
  assert.equal(p.rows[2].lock, true)
  assert.equal(p.rows[2].q, 225)
  assert.equal(p.rows[9].food, null)
  assert.equal(groups[9], 'Nuts & seeds')
  assert.equal(search(-1, '', 'Orange juice').length, 0)
})
test('new foods have USDA data and appear in their intended categories', () => {
  for (const [group, query, name] of [
    [2, 'whey protein powder', 'Whey protein powder'],
    [5, 'soy protein powder', 'Soy protein powder'],
    [6, 'granola', 'Granola'],
    [9, 'almendras', 'Almonds'],
    [9, 'nueces', 'Walnuts'],
    [9, 'chia', 'Chia seeds'],
  ]) {
    const food = foods[search(group, '', query)[0]]
    assert.equal(food.name, name)
    assert.ok(food.fdc)
  }
})
test('old drinks disappear while a locked nut portion survives the row change', () => {
  const p = {
    rows: [
      { group: 9, food: { name: 'Orange juice' }, q: 200 },
      { group: 10, food: { name: 'Walnuts' }, q: 25, lock: true },
    ],
  }
  migrate(p)
  assert.equal(p.rows.length, 10)
  assert.equal(p.rows[9].food.name, 'Walnuts')
  assert.equal(p.rows[9].q, 25)
  assert.equal(p.rows[9].lock, true)
  assert.ok(!groups.includes('Drinks'))
})

import { mealTarget, rankedSwaps } from '../public/planner.js'
test('a locked lunch reserves the actual macros but cannot redefine its own goals', () => {
  const s = plan()
  s.index = 1
  s.goal = [1650, 120, 80, 50]
  const p = s.plates[1]
  for (const [name, q] of [
    ['Chicken', 250],
    ['Raw broccoli', 150],
    ['Brown rice', 60],
    ['Olive oil', 10],
  ])
    add(p, name, q, true)
  const reserved = refresh(s)
  assert.deepEqual(reserved[1], total(p))
  assert.deepEqual(mealTarget(s), [495, 36, 24, 15])
  assert.equal(proteinBudget(s).limit, 36)
  assert.ok(mealTarget(s, 3)[1] < 42)
  p.loggedTarget = mealTarget(s)
  p.logged = true
  assert.deepEqual(mealTarget(s), [495, 36, 24, 15])
  assert.ok(mealTarget(s, 0)[1] < 30)
})
test('compatible swaps use feasible amounts and protein, carbohydrate, fat, calorie priority', () => {
  const food = (name, values) => ({
    name,
    values,
    group: 0,
    min: 50,
    max: 150,
    step: 25,
    basis: 100,
  })
  const original = { food: food('base', [120, 10, 20, 5]), q: 100 }
  const choices = rankedSwaps(original, [
    food('protein off', [120, 13, 20, 5]),
    food('carbs off', [120, 10, 21, 5]),
    food('fat off', [120, 10, 20, 8]),
    food('energy off', [140, 10, 20, 5]),
    food('exact', [240, 20, 40, 10]),
    { ...original.food, group: 1, name: 'other' },
    original.food,
  ])
  assert.deepEqual(
    choices.map((r) => r.food.name),
    ['base', 'exact', 'energy off', 'fat off', 'carbs off', 'protein off'],
  )
  assert.equal(choices[1].q, 50)
  assert.equal(choices[5].q, 75)
  assert.equal(original.q, 100)
})

import { labelValues, dayTotal, outsideTotal } from '../public/planner.js'
test('outside foods scale by label servings or grams, never by meal count', () => {
  const half = {
    name: 'Alfajor',
    basis: 'serving',
    quantity: 0.5,
    values: [200, 4, 30, 8],
  }
  const chips = {
    name: 'Chips',
    basis: '100g',
    quantity: 40,
    values: [500, 5, 60, 30],
  }
  assert.deepEqual(outsideTotal([half, chips]), [300, 4, 39, 16])
  for (const patch of [
    { name: ' ' },
    { basis: 'g' },
    { quantity: 0 },
    { quantity: Infinity },
    { values: [1, 2, 3] },
    { values: [200, -1, 20, 5] },
    { values: [200, NaN, 20, 5] },
  ])
    assert.equal(labelValues({ ...half, ...patch }), null)
  const s = plan()
  s.index = 1
  s.extras = [half, chips]
  assert.deepEqual(dayTotal(s), [300, 4, 39, 16])
  assert.equal(mealTarget(s)[0], 510)
  assert.equal(proteinBudget(s).limit, 34.8)
  const breakfast = s.plates[0]
  add(breakfast, 'Eggs', 2)
  breakfast.logged = true
  const chicken = add(s.plates[1], 'Chicken', 120, true)
  const dinner = add(s.plates[3], 'Chicken')
  refresh(s)
  const before = dinner.q
  s.extras.push({
    name: 'Bar',
    basis: 'serving',
    quantity: 1,
    values: [220, 25, 20, 5],
  })
  refresh(s)
  assert.ok(dinner.q < before)
  assert.equal(chicken.q, 120)
  assert.equal(breakfast.rows[0].q, 2)
  assert.deepEqual(total(s.plates[2]), zero())
  s.extras = [{ ...half, quantity: 20 }]
  assert.equal(mealTarget(s)[0], 0)
  assert.ok(mealTarget(s)[1] > 0) // Protein remains even after calories run out.
  assert.ok(dayTotal(s)[0] > s.goal[0])
})

test('eggs and every sliced bread balance in half units starting at one half', () => {
  const choices = foods.filter((f) => ['egg', 'slice'].includes(f.unit))
  assert.ok(
    choices.some((f) => f.unit === 'egg') &&
      choices.some((f) => f.unit === 'slice'),
  )
  for (const food of choices) {
    assert.equal(food.min, 0.5)
    assert.equal(food.step, 0.5)
    for (const q of [0.5, 1, 1.5]) {
      const p = { rows: [{ food, q: 1 }] }
      const goal = food.values.map((n) => n * q)
      refresh({ day: false, goal, plates: [p] })
      assert.equal(p.rows[0].q, q, food.name)
      assert.deepEqual(total(p), goal)
    }
  }
})

import { inRange, mainMealIndex, prioritizeMeal } from '../public/planner.js'
test('the display margin is symmetric, inclusive and relative to each target', () => {
  for (const goal of [500, 30, 59, 16, 0.1]) {
    for (const factor of [0.95, 1, 1.05])
      assert.ok(inRange(goal * factor, goal))
    for (const factor of [0.949, 1.051])
      assert.equal(inRange(goal * factor, goal), false)
  }
  assert.ok(inRange(0, 0))
  assert.equal(inRange(0.001, 0), false)
})
test('main meal takes the largest share without changing the sum, including ties', () => {
  for (const weights of [
    defaults,
    [50, 50],
    [33.3, 33.3, 33.4],
    [25, 25, 25, 25],
    [30, 30, 10, 30],
    [20, 40, 15, 25],
  ]) {
    for (const i of weights.keys()) {
      const next = prioritizeMeal(weights, i)
      assert.equal(mainMealIndex(next), i)
      assert.ok(Math.abs(next.reduce((a, b) => a + b) - 100) < 1e-7)
      assert.ok(next.every((x) => x >= 1))
    }
  }
  assert.deepEqual(prioritizeMeal(defaults, 1), [25, 35, 10, 30])
  assert.deepEqual(defaults, [25, 30, 10, 35])
  assert.equal(mainMealIndex([50, 50]), -1)
})
