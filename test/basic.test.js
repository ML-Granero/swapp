import test from 'node:test'
import assert from 'node:assert/strict'
import { configuredClient } from '../fatsecret.js'
import { supported, ingredient } from '../ingredient.js'
import { foods, groups, useBasicCatalog, search } from '../public/foods.js'
import { basicLookup, stripNutrition } from '../public/basic.js'
import { values } from '../public/planner.js'
test('Basic signed requests use unique nonces without exposing the signing secret', async () => {
  const calls = []
  const client = configuredClient(
    {
      FATSECRET_CONSUMER_KEY: 'demo',
      FATSECRET_CONSUMER_SECRET: 'private-key',
    },
    async (url, options) => {
      assert.ok(!url.includes('private-key'))
      assert.equal(options.headers.Authorization, undefined)
      const p = new URL(url).searchParams
      assert.equal(p.get('oauth_consumer_key'), 'demo')
      assert.equal(p.get('search_expression'), 'salt & pepper')
      assert.equal(Buffer.from(p.get('oauth_signature'), 'base64').length, 20)
      calls.push(p.get('oauth_nonce'))
      return Response.json({ foods: {} })
    },
  )
  await client.search('salt & pepper')
  await client.search('salt & pepper')
  assert.notEqual(calls[0], calls[1])
  assert.equal(configuredClient({ FATSECRET_CLIENT_SECRET: 'private' }), null)
})
test('Basic refuses a changed preparation or an unlisted item before using nutrition', async () => {
  let calls = 0
  const client = {
    search: async () => {
      calls++
      return [{ id: '5', name: 'Tomatoes' }]
    },
    lookup: async () => ({ id: '5', name: 'Red Tomatoes' }),
  }
  assert.equal(await ingredient(client, 'Pie dough'), null)
  assert.equal(calls, 0)
  assert.equal(await ingredient(client, 'Tomato'), null)
})
test('Basic has no offline macros, deduplicates requests, and validates all serving units', async () => {
  useBasicCatalog(supported)
  assert.equal(foods.length, supported.length)
  groups.forEach((_, g) => assert.ok(search(g).length))
  assert.ok(search(3, '', 'tomate').length)
  assert.ok(foods.every((f) => !f.values && !f.fdc))
  let calls = 0
  const load = basicLookup(async () => {
    calls++
    return Response.json({ id: '15', values: [100, 4, 3, 2] })
  })
  await Promise.all([load(foods), load(foods.slice(0, 2))])
  assert.equal(calls, foods.length)
  const eggs = foods.find((f) => f.name === 'Eggs')
  const oil = foods.find((f) => f.name === 'Olive oil')
  assert.equal(values({ food: eggs, q: 0.5 })[0], 25)
  assert.equal(values({ food: oil, q: 15 })[0], 13.5)
  assert.doesNotMatch(
    JSON.stringify({ food: eggs, q: 1 }, stripNutrition),
    /source|values/,
  )
})
test('Missing matches and invalid responses never populate a food', async () => {
  const f = { name: 'Tomato', unit: 'g', basis: 100 }
  assert.equal(
    await basicLookup(async () => new Response(null, { status: 404 }))([f]),
    false,
  )
  await assert.rejects(
    basicLookup(async () =>
      Response.json({ id: '1', values: [1, null, 3, 4] }),
    )([f]),
  )
  assert.equal(f.values, undefined)
})
import { sharedLookup } from '../ingredient.js'
test('reuses simultaneous Basic requests and retries transient errors', async () => {
  let searches = 0
  const lookup = sharedLookup({
    search: async () => {
      if (++searches === 1) throw Error('temporary')
      return [{ id: '1', name: 'Tomatoes' }]
    },
    lookup: async () => ({ id: '1', name: 'Tomatoes', values: [18, 1, 4, 0] }),
  })
  assert.equal(await lookup(['Tomato']), null)
  await assert.rejects(lookup('Tomato'))
  const results = await Promise.all([lookup('Tomato'), lookup('Tomato')])
  assert.equal(results[0].id, '1')
  assert.equal(searches, 2)
})
