import { foods, groups, catalogVersion, migrate } from './foods.js'

export const memoryKey = 'swapp-last-plan-v1'

// Persist a single reusable plan, never the day's intake or a swap history.
export function snapshot({ day, goal, index, plates }) {
  return JSON.stringify({
    catalogVersion,
    day,
    goal,
    index,
    plates: plates.map((p) => ({
      id: p.id,
      weight: p.weight,
      rows: p.rows
        .filter((r) => r.food)
        .map((r) => ({
          name: r.food.name,
          q: r.q,
          lock: !!(p.logged || r.lock),
          min: r.food.min,
          max: r.food.max,
        })),
    })),
  })
}

// Resolve names against the local catalog. Never render stored descriptions.
export function restorePlan(raw) {
  try {
    const {
      day,
      goal,
      index,
      plates,
      catalogVersion: version,
    } = JSON.parse(raw)
    if (
      typeof day !== 'boolean' ||
      !Array.isArray(goal) ||
      goal.length !== 4 ||
      !goal.every((v) => Number.isFinite(v) && v >= 0 && v <= 100000) ||
      goal[0] <= (day ? 1200 : 0) ||
      !goal.slice(1).some(Boolean)
    )
      return null
    if (
      !Array.isArray(plates) ||
      plates.length > (day ? 4 : 1) ||
      !Number.isInteger(index) ||
      !plates[index] ||
      new Set(plates.map((p) => p.id)).size !== plates.length
    )
      return null
    const restored = plates.map(({ id, weight, rows }) => {
      if (
        !Number.isInteger(id) ||
        id < 0 ||
        id > 3 ||
        !Number.isFinite(weight) ||
        weight <= 0 ||
        weight > 100 ||
        !Array.isArray(rows)
      )
        throw Error()
      const buckets = groups.map(() => [])
      for (const { name, q, lock, min, max } of rows) {
        const f = foods.find((item) => item.name === name)
        if (
          !f ||
          ![min, q, max].every(Number.isFinite) ||
          min <= 0 ||
          min > q ||
          q > max ||
          max > 1000 ||
          buckets[f.group].length >= 6
        )
          throw Error()
        buckets[f.group].push({
          group: f.group,
          food: { ...f, min, max },
          q,
          lock: lock === true,
        })
      }
      return {
        id,
        weight,
        logged: false,
        catalogVersion: version ?? 2,
        rows: buckets.flatMap((items, group) =>
          items.length ? items : [{ group, food: null, q: 0, lock: false }],
        ),
      }
    })
    restored.forEach(migrate)
    return { day, goal, index, plates: restored, extras: [] }
  } catch {
    return null
  }
}
