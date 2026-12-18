import { supported } from '../ingredient.js'
import { configuredClient } from '../fatsecret.js'
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  res.json(
    process.env.FATSECRET_ENABLED === 'true' && configuredClient(process.env)
      ? { configured: true, supported }
      : { configured: false },
  )
}
