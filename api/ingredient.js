import { configuredClient } from '../fatsecret.js'
import { sharedLookup } from '../ingredient.js'
const client = configuredClient(process.env)
const lookup = client && sharedLookup(client)
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') return res.status(405).end()
  if (!client)
    return res.status(503).json({ error: 'FatSecret is not configured.' })
  try {
    const result = await lookup(req.query.name)
    res
      .status(result ? 200 : 404)
      .json(result ?? { error: 'No matching ingredient.' })
  } catch {
    res.status(502).json({ error: 'Lookup unavailable.' })
  }
}
