import { createClient } from '../fatsecret.js'
import { ingredient } from '../ingredient.js'
const { FATSECRET_CLIENT_ID: id, FATSECRET_CLIENT_SECRET: secret } = process.env
const client = id && secret ? createClient(id, secret) : null
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') return res.status(405).end()
  if (!client)
    return res.status(503).json({ error: 'Use the example library.' })
  try {
    const result = await ingredient(client, req.query.name)
    res
      .status(result ? 200 : 404)
      .json(result ?? { error: 'No matching ingredient.' })
  } catch {
    res.status(502).json({ error: 'Lookup unavailable.' })
  }
}
