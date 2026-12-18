"""TLS passthrough for Swapp. Only accept clients holding the Swapp certificate."""
import asyncio
import socket
import ssl

DESTINATIONS = {b'O': 'oauth.fatsecret.com', b'F': 'platform.fatsecret.com'}


async def copy(reader, writer):
    while data := await reader.read(32768):
        writer.write(data)
        await writer.drain()


async def relay(reader, client):
    upstream = None
    tasks = []
    try:
        # The selector precedes an end-to-end TLS stream for FatSecret.
        async with asyncio.timeout(30):
            host = DESTINATIONS.get(await reader.readexactly(1))
            if not host:
                return
            remote, upstream = await asyncio.open_connection(host, 443, family=socket.AF_INET)
            tasks = [asyncio.create_task(copy(reader, upstream)),
                     asyncio.create_task(copy(remote, client))]
            await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
    except (OSError, asyncio.IncompleteReadError, TimeoutError):
        pass
    finally:
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        client.close()
        if upstream:
            upstream.close()


async def main():
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.minimum_version = ssl.TLSVersion.TLSv1_3
    context.load_cert_chain('relay.crt', 'relay.key')
    context.load_verify_locations('client.crt')
    context.verify_mode = ssl.CERT_REQUIRED
    server = await asyncio.start_server(relay, '0.0.0.0', 8443, ssl=context,
                                        ssl_handshake_timeout=5)
    async with server:
        await server.serve_forever()


if __name__ == '__main__':
    asyncio.run(main())
