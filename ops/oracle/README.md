# Optional Oracle Cloud relay

Use this only for a Swapp deployment that needs an approved IPv4 address for FatSecret OAuth 2. Oracle sees a one-byte destination selector followed by encrypted TLS traffic. Swapp still authenticates the provider certificate, requests tokens and keeps the FatSecret secret in the server environment.

## Provisioning

1. In the tenancy's home region, verify [Always Free](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) capacity and remaining boot storage. Use a dedicated Ubuntu 24.04 VM on an eligible shape such as VM.Standard.E2.1.Micro with a public IPv4 address. Check the cost estimate and avoid paid resources. Idle instances may be reclaimed.
2. Restrict administration to a trusted network or Oracle console access. Allow TCP 8443 for the authenticated relay in both the OCI subnet and the guest firewall. The relay requires DNS resolution and outbound HTTPS. No public web server is required.
3. Generate separate client and relay certificates on their respective machines. Use a private directory with umask 077. For the client use name=client and host=swapp-client.internal. On Oracle use name=relay and host=swapp-relay.internal. Run the following after setting those two shell variables.

```sh
openssl req -x509 -newkey rsa:2048 -nodes -days 365 \
  -subj "/CN=$host" -addext "subjectAltName=DNS:$host" \
  -keyout "$name.key" -out "$name.crt"
```

4. Exchange only the public certificates via a trusted channel. Install Python 3.11 or later. Create a dedicated unprivileged system user and group named swapp-relay. Install relay.py under /opt/swapp-relay, owned by root. Place relay.key, relay.crt and client.crt in /etc/swapp-relay, owned by root and group-readable only by swapp-relay. Install swapp-relay.service under /etc/systemd/system, reload systemd and enable the service. Keep the relay private key on Oracle. Rotate certificates before expiration.
5. Set SWAPP_RELAY_IP to the VM's public IPv4 on Vercel. Set SWAPP_RELAY_CA, SWAPP_RELAY_CERT and SWAPP_RELAY_KEY to the single-line base64 encodings of relay.crt, client.crt and client.key respectively. Treat the client key as a sensitive secret. Keep all four server-side. Redeploy with FATSECRET_ENABLED unset.
6. Register the actual outbound IPv4 with FatSecret. Allow up to 24 hours for propagation. Test /api/ingredient?name=Tomato from the deployment and confirm a real match before enabling Basic. Recheck the IP after any instance replacement. To revert, unset FATSECRET_ENABLED and the four relay variables and redeploy.

## Local checks

Run `sh ops/oracle/check.sh` with Node 22+, Python 3.11+ and OpenSSL. It binds localhost port 8443 and uses a mock provider and disposable keys. It does not contact Oracle or FatSecret.
