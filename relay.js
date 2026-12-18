import https from 'node:https'
import tls from 'node:tls'
import { isIPv4 } from 'node:net'

// A second, independent TLS connection authenticates FatSecret through the
// relay. Oracle sees only the route selector and encrypted application bytes.
const routes = new Map([
  ['oauth.fatsecret.com', 'O'],
  ['platform.fatsecret.com', 'F'],
])
export function relayRequest(env) {
  const ip = env.SWAPP_RELAY_IP
  if (!ip) return fetch
  const pem = (name) => Buffer.from(env[name] || '', 'base64')
  return async (url, options) => {
    const target = new URL(url)
    const selector = routes.get(target.hostname)
    if (!isIPv4(ip) || !selector || target.protocol !== 'https:' || target.port)
      throw Error('Invalid Swapp relay route')
    const agent = new https.Agent()
    agent.createConnection = (_, done) => {
      const outer = tls.connect({
        host: ip,
        port: 8443,
        servername: 'swapp-relay.internal',
        minVersion: 'TLSv1.3',
        ca: pem('SWAPP_RELAY_CA'),
        cert: pem('SWAPP_RELAY_CERT'),
        key: pem('SWAPP_RELAY_KEY'),
        signal: options.signal,
      })
      outer.once('error', done)
      outer.once('secureConnect', () => {
        outer.removeListener('error', done)
        outer.write(selector)
        const inner = tls.connect({
          socket: outer,
          servername: target.hostname,
        })
        outer.on('error', (err) => inner.destroy(err))
        inner.once('close', () => outer.destroy())
        done(null, inner)
      })
    }
    const headers = { ...options.headers }
    if (options.body)
      headers['content-type'] = 'application/x-www-form-urlencoded'
    try {
      return await new Promise((resolve, reject) => {
        const req = https.request(
          target,
          { agent, method: options.method, headers, signal: options.signal },
          (res) => {
            const chunks = []
            let size = 0
            res.on('error', reject)
            res.on('data', (chunk) => {
              size += chunk.length
              if (size > 2_000_000) res.destroy(Error('Response too large'))
              else chunks.push(chunk)
            })
            res.on('end', () =>
              resolve(
                new Response(
                  [204, 205, 304].includes(res.statusCode)
                    ? null
                    : Buffer.concat(chunks),
                  { status: res.statusCode },
                ),
              ),
            )
          },
        )
        req.on('error', reject)
        req.end(options.body?.toString())
      })
    } finally {
      agent.destroy()
    }
  }
}
