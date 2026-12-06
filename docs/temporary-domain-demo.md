# Temporary domain demo

This setup publishes the app from your laptop at `https://loans.batchumserver.world` through Cloudflare Tunnel. The laptop and Docker Desktop must remain running and online. It does not create a rented server or install a Windows background service.

The domain remains registered with Namecheap. Its Cloudflare zone must be active before the custom hostname can work. Keep the imported DNS records; the tunnel uses a separate `loans` hostname.

## Cloudflare setup

1. Finish the domain nameserver activation in Cloudflare.
2. Create a remotely managed Cloudflare Tunnel named `loan-demo`. In the connector setup, choose Docker.
3. Copy only the tunnel token (the value after `--token` in the displayed command). Save it as plain text in `.cloudflare/tunnel-token` inside the project. Create the `.cloudflare` folder if needed. Do not run the dashboard's separate Docker command: the project starts its own connector.
4. Configure a published application route with hostname `loans.batchumserver.world`, service type **HTTP**, and URL **`frontend:80`**. This is the frontend's name inside the Docker network, not `localhost:5175` inside the connector.
5. Use the start/connect commands below. The connector should become Healthy, and the hostname should receive a tunnel DNS record.

Never put the token in chat, a screenshot, Git, or a command-line argument. The project mounts the git-ignored token file as a Compose secret. `DEMO_ORIGIN` in `.env` can override the public HTTPS origin if the hostname changes.

Reference: [Cloudflare Tunnel setup](https://developers.cloudflare.com/tunnel/get-started/) and [token-file support](https://developers.cloudflare.com/tunnel/reference/run-parameters/).

## Start and stop

From the project root in PowerShell:

```powershell
# Start the isolated app locally; no public connector is started yet.
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/demo.ps1 start

# After the route and local token file are ready, publish through the tunnel.
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/demo.ps1 connect

# Inspect the containers.
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/demo.ps1 status

# Finish the demonstration and stop this connector and the app.
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/demo.ps1 stop
```

The local preview uses `http://localhost:5175`. Sign in with `ADMIN_USERNAME` and `ADMIN_PASSWORD` from the local `.env` file. Use synthetic customer/loan data for the exercise.

The Compose project is named `loan-demo`, with its own MySQL volume. Backend and database ports are not published to the host. Containers do not automatically restart when Docker restarts. Stopping the project retains its database; no existing project database is changed by this configuration.

While connected, people who know the public URL can reach the login/registration pages. When the exercise is finished, stop the connector and remove the published route/tunnel in Cloudflare if it is no longer needed. Removing the route does not require changing the domain's nameservers back.

## Verification

The Compose overlay and PowerShell helper have been validated locally. The private demo accepts the planned public HTTPS Origin while rejecting an untrusted Origin, and the official connector image supports the token-file option. A public connection still requires domain activation, the route, and the local token file; it has not been enabled by this configuration alone.

Check login at the public HTTPS hostname, customer signup, a loan application, administrator approval, and a test payment. The overlay supplies the public HTTPS origin to the backend so requests forwarded over the tunnel's internal HTTP connection can pass CORS checks.

When troubleshooting, check the container status and Cloudflare connector status first. Keep token-bearing installation screens private.
