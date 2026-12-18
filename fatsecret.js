import { relayRequest } from './relay.js'
import { createHmac, randomUUID } from 'node:crypto'
const encode = (v) =>
  encodeURIComponent(v).replace(
    /[!'()*]/g,
    (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase(),
  )

// FatSecret's two-legged OAuth 1 flow signs each API call on the server.
function signedQuery(url, params, key, secret) {
  const fields = {
    ...params,
    format: 'json',
    oauth_consumer_key: key,
    oauth_signature_method: 'HMAC-SHA1',
    oauth_version: '1.0',
    oauth_nonce: randomUUID(),
    oauth_timestamp: Math.floor(Date.now() / 1000),
  }
  const query = Object.keys(fields)
    .sort()
    .map((k) => encode(k) + '=' + encode(fields[k]))
    .join('&')
  const signature = createHmac('sha1', encode(secret) + '&')
    .update('GET&' + encode(url) + '&' + encode(query))
    .digest('base64')
  return query + '&oauth_signature=' + encode(signature)
}
export function configuredClient(env, request = relayRequest(env)) {
  const {
    FATSECRET_CONSUMER_KEY: key,
    FATSECRET_CONSUMER_SECRET: consumerSecret,
    FATSECRET_CLIENT_ID: id,
    FATSECRET_CLIENT_SECRET: secret,
  } = env
  if (key && consumerSecret)
    return createClient(key, consumerSecret, request, true)
  return id && secret ? createClient(id, secret, request) : null
}
const array = (value) => (value == null ? [] : [value].flat())
const numeric = (v) =>
  ((typeof v === 'string' && v.trim()) || typeof v === 'number') &&
  Number.isFinite(+v) &&
  +v >= 0

export function byWeight(food) {
  const serving = array(food.servings?.serving).find(
    (s) =>
      s.metric_serving_unit === 'g' &&
      numeric(s.metric_serving_amount) &&
      +s.metric_serving_amount > 0 &&
      [s.calories, s.protein, s.carbohydrate, s.fat].every(numeric),
  )
  if (!serving) return null
  const {
    calories,
    protein,
    carbohydrate,
    fat,
    metric_serving_amount: weight,
  } = serving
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

// Expose only an error category. Provider messages can include IPs and IDs.
async function providerError(response, stage) {
  const body = await response.text()
  const blocked = /(?:\bip\b|ip_address|whitelist|allowlist)/i.test(body)
  const err = Error('FatSecret request failed')
  err.code = blocked ? 'IP_RESTRICTED' : stage
  return err
}

export function createClient(id, secret, request = fetch, signed = false) {
  let session, pending
  async function getToken() {
    const response = await request(
      'https://oauth.fatsecret.com/connect/token',
      {
        method: 'POST',
        signal: AbortSignal.timeout(8000),
        headers: {
          Authorization:
            'Basic ' + Buffer.from(id + ':' + secret).toString('base64'),
        },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          scope: 'basic',
        }),
      },
    )
    if (!response.ok) throw await providerError(response, 'TOKEN_FAILED')
    const data = await response.json()
    if (!data.access_token) throw Error('Token missing')
    session = {
      key: data.access_token,
      until: Date.now() + 1000 * (data.expires_in - 60),
    }
    return session
  }
  async function call(path, params, retry = true) {
    if (!signed && (!session || !(session.until > Date.now()))) {
      pending ??= getToken().finally(() => {
        pending = undefined
      })
      await pending
    }
    const url = 'https://platform.fatsecret.com/rest/' + path
    const query = signed
      ? signedQuery(url, params, id, secret)
      : new URLSearchParams({ ...params, format: 'json' })
    const response = await request(url + '?' + query, {
      redirect: 'error',
      headers: signed ? {} : { Authorization: 'Bearer ' + session.key },
      signal: AbortSignal.timeout(8000),
    })
    if (!signed && response.status === 401 && retry) {
      session = undefined
      return call(path, params, false)
    }
    if (!response.ok) throw await providerError(response, 'REQUEST_FAILED')
    const data = await response.json()
    if (data.error) throw await providerError(Response.json(data.error), 'REQUEST_FAILED')
    return data
  }
  return {
    async search(q) {
      const data = await call('foods/search/v1', {
        search_expression: q,
        max_results: 20,
      })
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
