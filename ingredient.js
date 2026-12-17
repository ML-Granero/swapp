// Exact provider names only. Keep portions and preparation matched to the
// starter catalog. Never present general food search results as ingredients.
const names = {
  Chicken: [
    'Chicken Breast Meat (Broilers or Fryers, Roasted, Cooked)',
    'Roasted Broiled or Baked Chicken Breast (Skin Not Eaten)',
  ],
  Tomato: ['Red Tomatoes', 'Tomatoes', 'Red Tomatoes (Raw)'],
  Lettuce: ['Lettuce', 'Green Leaf Lettuce'],
  Carrot: ['Carrots', 'Carrots (Raw)'],
  Banana: ['Bananas', 'Bananas (Raw)'],
  Apple: ['Apples', 'Apples (with Skin)'],
  Blueberries: ['Blueberries', 'Blueberries (Raw)'],
  Avocado: ['Avocados', 'Avocados (Raw)'],
  Broccoli: ['Broccoli (Without Salt, Drained, Cooked, Boiled)'],
  'Raw broccoli': ['Broccoli', 'Broccoli (Raw)'],
  'Turkey breast': ['Turkey Breast Meat (Cooked, Roasted)'],
  'Pork fillet': ['Pork Tenderloin (Lean Only, Cooked, Roasted)'],
  'Grilled chicken': ['Grilled Chicken Breast (Skin Not Eaten)'],
  Tuna: [
    'Tuna in Water (Canned)',
    'Light Tuna Fish (Drained Solids In Water, Canned)',
  ],
  Cod: ['Atlantic Cod (Cooked, Dry Heat)'],
  Eggs: ['Hard-Boiled Egg', 'Egg (Whole, Cooked, Hard-Boiled)'],
  'Egg whites': ['Egg White', 'Egg White (Raw)'],
  Cheddar: ['Cheddar Cheese'],
  Mozzarella: ['Mozzarella Cheese (Whole Milk)'],
  'Greek yogurt': ['Nonfat Plain Greek Yogurt'],
  Spinach: ['Spinach', 'Spinach (Raw)'],
  Cauliflower: ['Cauliflower', 'Cauliflower (Raw)'],
  Onion: ['Onions', 'Onions (Raw)'],
  Cucumber: ['Cucumber (with Peel)', 'Cucumber (With Peel, Raw)'],
  Celery: ['Celery', 'Celery (Raw)'],
  'Red pepper': ['Sweet Red Peppers', 'Red Sweet Peppers (Raw)'],
  Strawberries: ['Strawberries', 'Strawberries (Raw)'],
  Pear: ['Pears'],
  Orange: ['Oranges'],
  Mango: ['Mangos', 'Mango'],
  Watermelon: ['Watermelon'],
  Pineapple: ['Pineapple (Raw)', 'Pineapple'],
  Peach: ['Peaches'],
  Lentils: ['Lentils (Mature Seeds, Cooked, Boiled, Without Salt)'],
  Chickpeas: [
    'Chickpeas (Garbanzo Beans, Bengal Gram) (Mature Seeds, Cooked, Boiled, Without Salt)',
  ],
  'Brown rice': ['Brown Rice (Long-Grain, Cooked)'],
  Quinoa: ['Quinoa (Cooked)'],
  'Wheat bread': ['Whole Wheat Bread'],
  'White bread': ['White Bread'],
  'Olive oil': ['Olive Oil'],
  'Sunflower oil': ['Sunflower Oil'],
  Almonds: ['Almonds'],
  Walnuts: ['English Walnuts', 'Walnuts'],
  Cashews: ['Cashew Nuts'],
  'Chia seeds': ['Chia Seeds', 'Dried Chia Seeds'],
  'Black beans': ['Black Beans (Cooked)'],
  Rice: [
    'White Rice (Long-Grain, Cooked)',
    'White Rice (Long-Grain, Regular, Enriched, Cooked)',
  ],
  Spaghetti: ['Spaghetti (Cooked)'],
  Oats: ['Rolled Oats', 'Oats'],
  Tofu: ['Firm Tofu'],
  Shrimp: ['Steamed or Boiled Shrimp'],
  Potato: ['Boiled Potato (without Peel)'],
  Salmon: [
    'Atlantic Salmon (Farmed, Cooked, Dry Heat)',
    'Farmed Atlantic Salmon (Cooked, Dry Heat)',
  ],
}
export const supported = Object.keys(names)
export async function ingredient(client, name) {
  if (!Object.hasOwn(names, name)) return null
  const allowed = names[name]
  const match = (await client.search(allowed[0])).find(
    (x) => allowed.includes(x.name) && /^\d+$/.test(x.id),
  )
  if (!match) return null
  const item = await client.lookup(match.id)
  return item && item.name === match.name && item.id === match.id
    ? { id: item.id, values: item.values }
    : null
}

// Bound this per-instance cache to the allowlist. A page expires after 23h,
// so even a result reused at minute 15 is replaced before the 24h limit.
export function sharedLookup(client) {
  const cache = new Map()
  return async (name) => {
    if (typeof name !== 'string' || !Object.hasOwn(names, name)) return null
    const previous = cache.get(name)
    if (previous && previous.until > Date.now()) return previous.result
    const result = ingredient(client, name)
    const entry = { result, until: Date.now() + 15 * 60 * 1000 }
    cache.set(name, entry)
    const clear = () => {
      if (cache.get(name) === entry) cache.delete(name)
    }
    const timer = setTimeout(clear, 15 * 60 * 1000)
    timer.unref?.()
    try {
      return await result
    } catch (error) {
      clearTimeout(timer)
      clear()
      throw error
    }
  }
}
