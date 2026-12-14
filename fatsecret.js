const array = (value) => (value == null ? [] : [value].flat())
const numeric = (v) =>
  ((typeof v === 'string' && v.trim()) || typeof v === 'number') && Number.isFinite(+v) && +v >= 0

export function byWeight(food) {
  const serving = array(food.servings?.serving).find(
    (s) =>
      s.metric_serving_unit === 'g' &&
      numeric(s.metric_serving_amount) &&
      +s.metric_serving_amount > 0 &&
      [s.calories, s.protein, s.carbohydrate, s.fat].every(numeric),
  )
  if (!serving) return null
  const { calories, protein, carbohydrate, fat, metric_serving_amount: weight } = serving
  const values = [calories, protein, carbohydrate, fat].map(
    (x) => (100 * Number(x)) / Number(weight),
  )
  if (!values.every(Number.isFinite)) return null
  return {
    id: String(food.food_id),
    name: [food.food_name, food.brand_name].filter(Boolean).join(' · '),
    group: 'FatSecret',
    icon: 'green_salad',
    values,
    grams: Math.min(500, Math.max(1, Math.round(weight))),
    min: 5,
    max: 500,
    locked: false,
  }
}

export function createClient(id, secret, request = fetch) {
  let session, pending
  async function getToken() {
    const response = await request('https://oauth.fatsecret.com/connect/token', {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Basic ' + Buffer.from(id + ':' + secret).toString('base64') },
      body: new URLSearchParams({ grant_type: 'client_credentials', scope: 'basic' }),
    })
    if (!response.ok) throw Error('Authorization failed')
    const data = await response.json()
    if (!data.access_token) throw Error('Token missing')
    session = { key: data.access_token, until: Date.now() + 1000 * (data.expires_in - 60) }
    return session
  }
  async function call(path, params, retry = true) {
    if (!session || !(session.until > Date.now())) {
      pending ??= getToken().finally(() => {
        pending = undefined
      })
      await pending
    }
    const query = new URLSearchParams({ ...params, format: 'json' })
    const response = await request('https://platform.fatsecret.com/rest/' + path + '?' + query, {
      headers: { Authorization: 'Bearer ' + session.key },
      signal: AbortSignal.timeout(8000),
    })
    if (response.status === 401 && retry) {
      session = undefined
      return call(path, params, false)
    }
    if (!response.ok) throw Error('Request failed')
    const data = await response.json()
    if (data.error) throw Error('Provider error')
    return data
  }
  return {
    async search(q) {
      const data = await call('foods/search/v1', { search_expression: q, max_results: 20 })
      return array(data.foods?.food).map((f) => ({
        id: String(f.food_id),
        name: [f.food_name, f.brand_name].filter(Boolean).join(' · '),
        description: f.food_description,
      }))
    },
    async lookup(id) {
      const { food } = await call('food/v6', { food_id: id })
      return food ? byWeight(food) : null
    },
  }
}
