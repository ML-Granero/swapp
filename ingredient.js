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
  Broccoli: ['Steamed Broccoli'],
  'Black beans': ['Black Beans (Cooked)'],
  Rice: ['White Rice (Cooked)'],
  Spaghetti: ['Spaghetti (Cooked)'],
  Oats: ['Rolled Oats', 'Oats'],
  Tofu: ['Firm Tofu'],
  Shrimp: ['Steamed or Boiled Shrimp'],
  Potato: ['Boiled Potato (without Peel)'],
  Salmon: ['Baked or Broiled Salmon'],
}
export async function ingredient(client, name) {
  if (!Object.hasOwn(names, name)) return null
  const allowed = names[name]
  const match = (await client.search(allowed[0])).find((x) =>
    allowed.includes(x.name),
  )
  if (!match) return null
  const item = await client.lookup(match.id)
  return item && allowed.includes(item.name) && item.id === match.id
    ? { id: item.id, values: item.values }
    : null
}
