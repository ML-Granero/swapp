// Grams per Swapp basis for count and volume entries, including 15 ml oils.
const weights = new Map([
  ['Eggs', 50],
  ['Egg whites', 33],
  ['Wheat bread', 32],
  ['White bread', 29],
  ['Olive oil', 13.5],
  ['Sunflower oil', 13.6],
])

export function basicLookup(request = fetch) {
  const pending = new Map()
  const misses = new Set()
  async function load(food) {
    const res = await request(
      '/api/ingredient?name=' + encodeURIComponent(food.name),
      { cache: 'no-store', signal: AbortSignal.timeout(25000) },
    )
    if (res.status === 404) {
      misses.add(food.name)
      return false
    }
    if (!res.ok) throw Error('Unavailable')
    const { id, values } = await res.json()
    const grams = food.unit === 'g' ? food.basis : weights.get(food.name)
    if (
      !grams ||
      !/^\d+$/.test(id) ||
      !Array.isArray(values) ||
      values.length !== 4 ||
      !values.every((x) => Number.isFinite(x) && x >= 0)
    )
      throw Error('Invalid nutrition')
    food.values = values.map((n) => (n * grams) / 100)
    food.source = String(id)
    return true
  }
  async function resolve(food) {
    if (food.source) return true
    if (misses.has(food.name)) return false
    if (!pending.has(food))
      pending.set(
        food,
        load(food).finally(() => pending.delete(food)),
      )
    return pending.get(food)
  }
  // Only hydrate selected ingredients and requested swap candidates.
  return async function ensure(items) {
    const queue = [...new Set(items)]
    let complete = true
    async function worker() {
      while (queue.length) {
        const food = queue.shift()
        try {
          if (!(await resolve(food))) complete = false
        } catch (error) {
          queue.length = 0
          throw error
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(queue.length, 3) }, worker))
    return complete
  }
}

export function stripNutrition(key, value) {
  if (key === 'food' && value) {
    const { name, min, max } = value
    return { name, min, max }
  }
  return value
}
