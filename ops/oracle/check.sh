#!/bin/sh
# Run an isolated TLS handshake test with disposable certificates.
set -eu
cd "$(dirname "$0")/../.."
root=$PWD
tmp=$(mktemp -d)
trap 'test -z "${pid:-}" || kill "$pid" 2>/dev/null || true; rm -rf "$tmp"' EXIT
cd "$tmp"
for item in client:client relay:swapp-relay.internal api:oauth.fatsecret.com; do
  name=${item%:*}
  host=${item#*:}
  openssl req -x509 -newkey rsa:2048 -nodes -days 1 \
    -subj "/CN=$host" -addext "subjectAltName=DNS:$host" \
    -keyout "$name.key" -out "$name.crt" 2>/dev/null
done
PYTHONPATH="$root/ops/oracle" python3 -B - <<'PY' &
import asyncio, ssl, relay
async def respond(reader, writer):
    data = await reader.readuntil(b'\r\n\r\n')
    assert b'POST /connect/token' in data and b'Authorization: Basic dummy' in data
    writer.write(b'HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nok')
    await writer.drain()
    writer.close()
async def run():
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain('api.crt','api.key')
    mock = await asyncio.start_server(respond,'127.0.0.1',0,ssl=ctx)
    connect = asyncio.open_connection
    async def local(host, port, **kw):
        assert host == 'oauth.fatsecret.com' and port == 443
        return await connect('127.0.0.1',mock.sockets[0].getsockname()[1])
    asyncio.open_connection = local
    serve = asyncio.start_server
    async def local_server(fn,host,port,**kw):
        server=await serve(fn,'127.0.0.1',port,**kw)
        open('ready','w').close()
        return server
    asyncio.start_server = local_server
    await relay.main()
asyncio.run(run())
PY
pid=$!
for i in $(seq 1 50); do test ! -f ready || break; sleep .1; done
test -f ready
NODE_EXTRA_CA_CERTS="$tmp/api.crt" ROOT="$root" node --input-type=module <<'JS'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const {relayRequest} = await import(process.env.ROOT+'/relay.js')
const read=file=>readFileSync(file).toString('base64')
const env={SWAPP_RELAY_IP:'127.0.0.1',SWAPP_RELAY_CA:read('relay.crt'),SWAPP_RELAY_CERT:read('client.crt'),SWAPP_RELAY_KEY:read('client.key')}
const send=(config,host='oauth.fatsecret.com')=>relayRequest(config)('https://'+host+'/connect/token',{method:'POST',headers:{Authorization:'Basic dummy'},body:new URLSearchParams({scope:'basic'}),signal:AbortSignal.timeout(3500)})
assert.equal(await (await send(env)).text(),'ok')
await assert.rejects(send(env,'other.example'))
await assert.rejects(send({...env,SWAPP_RELAY_CA:read('api.crt')}))
await assert.rejects(send({...env,SWAPP_RELAY_CERT:read('api.crt'),SWAPP_RELAY_KEY:read('api.key')}))
console.log('Relay TLS and rejection tests passed')
JS
