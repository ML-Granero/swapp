export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  res.json({
    configured: Boolean(
      process.env.FATSECRET_CLIENT_ID && process.env.FATSECRET_CLIENT_SECRET,
    ),
  })
}
