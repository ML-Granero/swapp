import { isSpanish } from './i18n.js'
export const meals = ['Breakfast', 'Lunch', 'Snack', 'Dinner']
export const defaults = [25, 30, 10, 35]
// A display tolerance only. Keep the solver, hard constraints and totals precise.
export function inRange(value, target) {
  if (target === 0) return value === 0
  return Math.abs(value - target) <= target * 0.05 + Number.EPSILON * target
}

export function mainMealIndex(weights) {
  const max = Math.max(...weights)
  return weights.indexOf(max) === weights.lastIndexOf(max)
    ? weights.indexOf(max)
    : -1
}

// Move the largest share to the chosen meal. Break a tie by transferring
// one percentage point from another joint leader. Preserve the total.
export function prioritizeMeal(weights, index) {
  const result = weights.slice()
  const largest = result.indexOf(Math.max(...result))
  ;[result[largest], result[index]] = [result[index], result[largest]]
  const tie = result.findIndex((v, i) => i !== index && v === result[index])
  if (tie >= 0) {
    result[tie] = Math.round((result[tie] - 1) * 10) / 10
    result[index] = Math.round((result[index] + 1) * 10) / 10
  }
  return result
}

export const bands = [
  [15, 30],
  [25, 40],
  [5, 15],
  [25, 40],
]
export const zero = () => [0, 0, 0, 0]
export const sum = (arrays) =>
  arrays.reduce((a, b) => a.map((v, i) => v + b[i]), zero())
export function labelValues(entry) {
  const { name, values, quantity, basis } = entry
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    !['serving', '100g'].includes(basis) ||
    !Number.isFinite(quantity) ||
    quantity <= 0 ||
    !Array.isArray(values) ||
    values.length !== 4 ||
    !values.every((v) => Number.isFinite(v) && v >= 0)
  )
    return null
  const factor = quantity / (basis === '100g' ? 100 : 1)
  const result = values.map((v) => v * factor)
  return result.every(Number.isFinite) ? result : null
}
export const outsideTotal = (extras = []) =>
  sum(extras.map(labelValues).filter(Boolean))
export const dayTotal = ({ plates, extras }, measure = total) =>
  sum([...plates.map(measure), outsideTotal(extras)])
export const active = (p) => p.rows.filter((r) => r.food)
export const values = (r, q = r.q) =>
  r.food.values.map((x) => (x * q) / r.food.basis)
export const total = (p) => sum(active(p).map((r) => values(r)))
export const minimum = (p) =>
  sum(active(p).map((r) => values(r, p.logged || r.lock ? r.q : r.food.min)))
export function guidance(meal, kcal, daily) {
  const [lo, hi] = bands[meal]
  return kcal > (daily * hi) / 100
    ? 'larger'
    : kcal < (daily * lo) / 100
      ? 'smaller'
      : ''
}
// Reserve fixed portions. Give the rest to open plates by their original
// weights, redistributing when a minimum exceeds the provisional target.
export function allocate({ plates, goal, day, extras }) {
  if (!day) return plates.map(() => goal.slice())
  const floor = plates.map(minimum)
  const targets = plates.map((p) => (p.logged ? total(p) : zero()))
  const eaten = outsideTotal(extras)
  goal.forEach((g, n) => {
    let left = g - eaten[n] - sum(targets)[n]
    let open = plates.map((p, i) => i).filter((i) => !plates[i].logged)
    while (open.length) {
      const w = open.reduce((s, i) => s + plates[i].weight, 0)
      const share = (i) => (Math.max(0, left) * plates[i].weight) / w
      let fixed = open.filter((i) => floor[i][n] > share(i))
      // When the minimums cannot fit, keep the excess visible.
      if (!fixed.length || open.reduce((s, i) => s + floor[i][n], 0) > left) {
        for (const i of open) targets[i][n] = share(i)
        break
      }
      for (const i of fixed) {
        targets[i][n] = floor[i][n]
        left -= floor[i][n]
      }
      open = open.filter((i) => !fixed.includes(i))
    }
  })
  return targets
}
// For each combination of the smaller serving ranges, the loss along
// the final ingredient is convex (a sum of asymmetric squared errors).
// Binary search finds its best permitted step, including either endpoint.
function jointBalance(rows, score) {
  const steps = (r) => Math.floor((r.food.max - r.food.min) / r.food.step)
  const free = rows.filter((r) => !r.lock).sort((a, b) => steps(a) - steps(b))
  if (!free.length) return true
  const last = free.pop()
  if (free.reduce((n, r) => n * (steps(r) + 1), 1) > 20000) return false
  const fixed = sum(rows.filter((r) => r.lock).map((r) => values(r)))
  const portions = (r) =>
    Array.from({ length: steps(r) + 1 }, (_, i) =>
      values(r, r.food.min + i * r.food.step),
    )
  const options = free.map(portions),
    tail = portions(last)
  const path = []
  let best = Infinity,
    solution
  function visit(depth, base) {
    if (depth < free.length) {
      for (const [i, v] of options[depth].entries()) {
        path[depth] = i
        visit(
          depth + 1,
          base.map((x, k) => x + v[k]),
        )
        if (best === 0) return
      }
      return
    }
    const loss = (i) => score(base.map((x, k) => x + tail[i][k]))
    let lo = 0,
      hi = tail.length - 1
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2)
      if (loss(mid) <= loss(mid + 1)) hi = mid
      else lo = mid + 1
    }
    const cost = loss(lo)
    if (cost < best) {
      best = cost
      solution = [...path, lo]
    }
  }
  visit(0, fixed)
  for (const [i, r] of [...free, last].entries())
    r.q = r.food.min + solution[i] * r.food.step
  return true
}

const spanishFormat = new Intl.NumberFormat('es-AR', {
  maximumFractionDigits: 2,
})
const numberFormat = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
})
// Remove floating point addition noise before rounding for display only.
export function formatNutrition(n) {
  if (!Number.isFinite(n)) return '—'
  const value = Number(n.toPrecision(14))
  return value > 0 && value < 0.005
    ? isSpanish()
      ? '<0,01'
      : '<0.01'
    : (isSpanish() ? spanishFormat : numberFormat).format(value)
}

// First cover a lone food's main macro,
// then minimize relative gaps without erasing smaller ingredients.
export function balance(p, target) {
  const rows = active(p)
  if (p.logged || !rows.length) return
  const scale = target.map((v, i) => Math.max(v, [50, 5, 5, 2][i]))
  const one = rows.length === 1
  const primary = [1, 2, 3].reduce(
    (a, i) =>
      rows[0].food.values[i] * (i === 3 ? 9 : 4) >
      rows[0].food.values[a] * (a === 3 ? 9 : 4)
        ? i
        : a,
    1,
  )
  const score = (t) =>
    t.reduce((loss, v, i) => {
      const diff = (v - target[i]) / scale[i]
      return (
        loss +
        diff * diff * (one && primary === i ? 12 : diff > 0 ? 2 : one ? 0 : 1)
      )
    }, 0)
  if (!one && jointBalance(rows, score)) return
  // Large searches use a deterministic starting point so viewing the same
  // plate twice cannot keep changing the portions.
  for (const r of rows) if (!r.lock) r.q = r.food.min
  for (let pass = 0; pass < 12; pass++) {
    let changed = false
    for (const r of rows) {
      if (r.lock) continue
      const { min, max, step } = r.food
      const rest = sum(rows.filter((o) => o !== r).map((o) => values(o)))
      let best = Infinity,
        amount = r.q
      for (let q = min; q <= max; q += step) {
        const loss = score(values(r, q).map((x, i) => x + rest[i]))
        if (loss < best - 1e-10) {
          best = loss
          amount = q
        }
      }
      if (amount !== r.q) {
        r.q = amount
        changed = true
      }
    }
    if (!changed) break
  }
}
export function refresh(s) {
  const targets = allocate(s)
  s.plates.forEach((p, i) => balance(p, targets[i]))
  return targets
}

// Magnitude of an overage, independent of whether a meal can be logged.
export function grade(value, goal, index) {
  const extra = value - goal
  if (extra <= 1e-7) return 'green'
  const small = index === 0 ? 10 : 1
  if (extra <= Math.max(small, goal * 0.05)) return 'lime'
  if (extra <= Math.max(2 * small, goal * 0.1)) return 'yellow'
  return 'orange'
}

// Check against the current budget before allocate() can raise this meal's
// share. All ingredients contribute, including protein from bread and dairy.
export function proteinBudget(session) {
  const { plates, index, day, goal } = session
  const plate = plates[index]
  const floor = minimum(plate)[1]
  const others = day
    ? dayTotal(
        { ...session, plates: plates.filter((p) => p !== plate) },
        minimum,
      )[1]
    : 0
  const limit = Math.min(
    mealTarget(session, index)[1],
    Math.max(0, goal[1] - others),
  )
  function conflict(food, replace = null, quantity = food.min) {
    if (![0, 1].includes(food.group)) return null
    const removed = replace?.food
      ? values(replace, replace.lock ? replace.q : replace.food.min)[1]
      : 0
    const required = floor - removed + values({ food }, quantity)[1]
    if (required <= limit + 1e-7 || (replace?.food && required <= floor + 1e-7))
      return null
    return { limit, required, excess: required - limit }
  }
  return { floor, limit, conflict }
}

// Preview the same rebalancing that follows a deliberate over-budget lock.
export function previewLock(session, index, quantity) {
  const row = session.plates[session.index].rows[index]
  const issue = proteinBudget(session).conflict(row.food, row, quantity)
  if (!issue) return null
  const draft = structuredClone(session)
  const plate = draft.plates[draft.index]
  Object.assign(plate.rows[index], { q: quantity, lock: true })
  refresh(draft)
  return { ...issue, totals: total(plate) }
}

// A meal's own minimum is a constraint for the optimizer, never its goal.
// Reserve the other meals as usual so their locks and logs still matter.
export function mealTarget(session, index = session.index) {
  const p = session.plates[index]
  if (p.logged && p.loggedTarget) return p.loggedTarget
  const plates = session.plates.slice()
  plates[index] = { ...p, logged: false, rows: [] }
  return allocate({ ...session, plates })[index]
}

const priority = [1, 2, 3, 0]
function compare(a, b) {
  for (const k of priority) {
    const diff = a.error[k] - b.error[k]
    if (Math.abs(diff) > 1e-9) return diff
  }
  return 0
}
// Keep the original at position zero. Each row is anchored independently
// so swapping another ingredient never changes the order under the cursor.
export function rankedSwaps(original, candidates) {
  const goal = values(original)
  const alternatives = candidates
    .filter(
      (f) => f.group === original.food.group && f.name !== original.food.name,
    )
    .map((food) => {
      let best
      for (let q = food.min; q <= food.max + 1e-9; q += food.step) {
        const error = values({ food }, q).map((v, k) => Math.abs(v - goal[k]))
        const option = { food, q, error }
        if (!best || compare(option, best) < 0) best = option
      }
      return best
    })
  alternatives.sort(
    (a, b) => compare(a, b) || a.food.name.localeCompare(b.food.name),
  )
  return [original, ...alternatives]
}
