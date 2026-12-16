# Nexo Launcher

A Next.js browser launcher for community Eaglercraft builds. Browse the full catalog, search clients and versions, save favorites locally, monitor Eaglercraft server pings, prepare Wisp settings, and download individual builds.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Self-hosting the game files

The catalog is about **9.4 GB** across 291 standalone HTML builds. Large binaries are intentionally not committed to Git or bundled into the Next.js deployment. Only mirror builds you have permission to host; check the upstream terms first. The mirror script puts selected files into an ignored `game-assets/` directory using the layout `<source>/<path>`:

```bash
# Mirror only one client first
npm run assets:mirror -- --id eagler26-3

# Or mirror the whole ~9.4 GB library (requires ample disk and bandwidth)
npm run assets:mirror -- --all --confirm-large
```

Serve that folder from a dedicated static host, separate from the Nexo app origin. For a simple self-hosted test server:

```bash
npm run assets:serve
```

The asset server listens on `0.0.0.0:8787`. For production, put it behind HTTPS on a separate host, copy `.env.example` to `.env.local`, and set `NEXT_PUBLIC_GAME_ASSET_BASE_URL` to the **asset host root** (for example `https://games.example.net`). The asset host must serve paths like `/all-of-eaglercraft/builds/Eaglercraft%2026.3.html` and `/eaglercraft-versions/Minecraft%201.5.2.html`.

Game HTML is executable third-party content; keeping it on a separate origin prevents it from sharing Nexo's local storage and app origin. If no asset base URL is configured, gameplay falls back to the upstream source repositories. Downloads use the configured host when present.

## Servers and Wisp

The server monitor stores WSS addresses in this browser and reports Eaglercraft MOTD/player/ping responses. The self-hosted asset server can add saved servers to compatible clients that expose `window.eaglercraftXOpts`. Wisp settings can set the `wispcraft_wispurl` value and optionally load a user-provided HTTPS injector bundle inside the isolated game origin. Client compatibility varies; only configure bundles and proxies you trust. Nexo does not operate a public Wisp proxy.

## WebGPU note

The linked archives provide built game clients, not a complete editable rendering source tree. WASM builds are not WebGPU builds. A real WebGPU renderer requires the client's source and a renderer port; Nexo does not patch WebGL binaries into WebGPU.

## Production

```bash
npm run lint
npm run build
npm start
```
