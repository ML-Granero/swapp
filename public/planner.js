export const meals = ['Breakfast', 'Lunch', 'Snack', 'Dinner']
export const defaults = [25, 30, 10, 35]
export const bands = [
  [15, 30],
  [25, 40],
  [5, 15],
  [25, 40],
]
export const zero = () => [0, 0, 0, 0]
export const sum = (arrays) =>
  arrays.reduce((a, b) => a.map((v, i) => v + b[i]), zero())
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
export function allocate({ plates, goal, day }) {
  if (!day) return plates.map(() => goal.slice())
  const floor = plates.map(minimum)
  const targets = plates.map((p) => (p.logged ? total(p) : zero()))
  goal.forEach((g, n) => {
    let left = g - sum(targets)[n]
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
// Discrete coordinate search. First cover a lone food's main macro,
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
  for (let pass = 0; pass < 12; pass++) {
    let changed = false
    for (const r of rows) {
      if (r.lock) continue
      const { min, max, step } = r.food
      const rest = sum(rows.filter((o) => o !== r).map((o) => values(o)))
      let best = Infinity,
        amount = r.q
      for (let q = min; q <= max; q += step) {
        const loss =
          score(values(r, q).map((x, i) => x + rest[i])) +
          0.005 * ((q - min) / Math.max(max - min, 1)) ** 2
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
    ? sum(plates.filter((p) => p !== plate).map(minimum))[1]
    : 0
  const limit = Math.min(
    allocate(session)[index][1],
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
