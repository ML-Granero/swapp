import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { createClient } from './fatsecret.js'

import { ingredient } from './ingredient.js'

const assets = {
  html: 'text/html',
  css: 'text/css',
  js: 'text/javascript',
  woff2: 'font/woff2',
  png: 'image/png',
  svg: 'image/svg+xml',
  txt: 'text/plain',
  xml: 'application/xml',
}
export function server(client) {
  return createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    )
    function send(code, data) {
      res.writeHead(code, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(data))
    }
    if (req.method !== 'GET')
      return send(405, { error: 'Only GET is supported.' })
    try {
      const { pathname, searchParams } = new URL(req.url, 'http://localhost')
      if (pathname === '/api/status') return send(200, { configured: !!client })
      if (pathname === '/api/ingredient') {
        if (!client) return send(503, {})
        const result = await ingredient(client, searchParams.get('name'))
        return send(result ? 200 : 404, result ?? {})
      }
      if (pathname === '/api/foods' || pathname === '/api/food') {
        if (!client)
          return send(503, {
            error:
              'FatSecret credentials are missing. Use the starter library.',
          })
        if (pathname === '/api/foods') {
          const q = searchParams.get('q')?.trim()
          if (!q || q.length > 80)
            return send(400, { error: 'Search with 1–80 characters.' })
          return send(200, await client.search(q))
        }
        const id = searchParams.get('id')
        if (!/^\d{1,20}$/.test(id))
          return send(400, { error: 'Invalid food ID.' })
        const row = await client.lookup(id)
        return row
          ? send(200, row)
          : send(422, {
              error: 'No complete serving in grams. Try another result.',
            })
      }
      const file =
        pathname === '/'
          ? '/index.html'
          : /^\/[a-z-]+$/.test(pathname)
            ? pathname + '.html'
            : pathname
      const type = assets[file.split('.').pop()]
      if (!type || !/^\/(foods\/)?[\w-]+\.[a-z0-9]+$/.test(file))
        return send(404, {})
      const data = await readFile(new URL('./public' + file, import.meta.url))
      res.writeHead(200, { 'Content-Type': type })
      res.end(data)
    } catch (error) {
      if (error.code === 'ENOENT') return send(404, {})
      send(502, {
        error: 'FatSecret is unavailable. Check API access or try again later.',
      })
    }
  })
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const {
    FATSECRET_CLIENT_ID: id,
    FATSECRET_CLIENT_SECRET: secret,
    PORT = 3000,
    HOST = '127.0.0.1',
  } = process.env
  server(id && secret ? createClient(id, secret) : null).listen(
    Number(PORT),
    HOST,
    () => console.log('Swapp running at http://' + HOST + ':' + PORT),
  )
}
