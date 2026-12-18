import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { server } from '../server.js'
import { byWeight, createClient } from '../fatsecret.js'

const serving = {
  metric_serving_unit: 'g',
  metric_serving_amount: '50',
  calories: '150',
  protein: '3',
  fat: '2.5',
  carbohydrate: '29',
}
const product = { food_id: '12', food_name: 'Example', servings: { serving } }
test('convert grams, skipping liquid, incomplete and zero-weight servings', () => {
  const invalid = [
    { ...serving, metric_serving_unit: 'ml' },
    { ...serving, fat: '' },
    { ...serving, metric_serving_amount: 0 },
    { ...serving, protein: null },
  ]
  assert.equal(byWeight({ ...product, servings: { serving: invalid } }), null)
  assert.deepEqual(
    byWeight({ ...product, servings: { serving: [...invalid, serving] } })
      .values,
    [300, 6, 58, 5],
  )
  assert.equal(byWeight(product).grams, 50)
})
test('OAuth token shared by concurrent lookups, escaped query and single result', async () => {
  let calls = 0
  const client = createClient('id', 'fake', async (url, options) => {
    if (url.includes('oauth.fatsecret.com')) {
      calls++
      assert.equal(options.method, 'POST')
      assert.equal(options.body.get('scope'), 'basic')
      assert.equal(
        options.headers.Authorization,
        'Basic ' + Buffer.from('id:fake').toString('base64'),
      )
      return Response.json({ access_token: 'example', expires_in: 3600 })
    }
    assert.equal(options.headers.Authorization, 'Bearer example')
    if (url.includes('/foods/search/v1')) {
      assert.equal(
        new URL(url).searchParams.get('search_expression'),
        'salt & pepper',
      )
      return Response.json({ foods: { food: product } })
    }
    assert.equal(new URL(url).pathname, '/rest/food/v6')
    return Response.json({ food: product })
  })
  const [matches, food] = await Promise.all([
    client.search('salt & pepper'),
    client.lookup('12'),
  ])
  assert.equal(matches[0].id, '12')
  assert.equal(food.name, 'Example')
  assert.equal(calls, 1)
})
test('reauthorizes once after unauthorized response', async () => {
  let n = 0
  const client = createClient('id', 'fake', async (url) => {
    if (url.includes('oauth.'))
      return Response.json({ access_token: 'example', expires_in: 300 })
    return n++ === 0
      ? new Response(null, { status: 401 })
      : Response.json({ foods: {} })
  })
  assert.deepEqual(await client.search('x'), [])
  assert.equal(n, 2)
})
async function serve(t, client) {
  const app = server(client).listen(0, '127.0.0.1')
  await once(app, 'listening')
  t.after(() => app.close())
  return (path) => fetch('http://127.0.0.1:' + app.address().port + path)
}
test('offline server serves assets but no source code or secrets', async (t) => {
  const get = await serve(t, null)
  assert.equal((await get('/')).status, 200)
  for (const path of [
    '/.env',
    '/server.js',
    '/package.json',
    '/test/api.test.js',
  ])
    assert.equal((await get(path)).status, 404)
  assert.deepEqual(await (await get('/api/status')).json(), {
    configured: false,
  })
  assert.equal((await get('/api/foods?q=a')).status, 503)
})
test('invalid input, no metric data and provider errors are handled separately', async (t) => {
  const get = await serve(t, {
    lookup: async () => null,
    search: async () => {
      throw Error('private details')
    },
  })
  assert.equal((await get('/api/foods?q=')).status, 400)
  assert.equal((await get('/api/food?id=abc')).status, 400)
  assert.equal((await get('/api/food?id=1')).status, 422)
  const response = await get('/api/foods?q=test')
  assert.equal(response.status, 502)
  assert.doesNotMatch(await response.text(), /private details/)
})

test('an IP rejection is distinguishable without exposing the provider response', async () => {
  const client = createClient('demo', 'fake', async () =>
    Response.json({error: 'IP address not allowed: 192.0.2.1'}, {status: 403}),
  )
  await assert.rejects(client.search('Tomato'), (err) => {
    assert.equal(err.code, 'IP_RESTRICTED')
    assert.doesNotMatch(err.message, /192\.0\.2/)
    return true
  })
})
