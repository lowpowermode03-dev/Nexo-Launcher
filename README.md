# Nexo Launcher

A mobile-friendly Next.js launcher for community Eaglercraft builds. Browse and launch games in the app, save favorites, monitor Eaglercraft servers, configure compatible Wisp clients, and prepare a small set of games for offline use without asking players to download files manually.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Service workers require HTTPS in production (localhost is permitted for development).

## Offline and iPhone support

Nexo caches its launcher shell, catalog page, and loaded app assets as you use it. On iPhone, open the site in Safari while online, use **Share → Add to Home Screen**, then open games online once to let the dedicated game host cache them automatically. There is no per-game download control and Nexo does not cache the entire catalog on a phone.

Offline game copies require a dedicated, HTTPS **game asset origin** configured with `NEXT_PUBLIC_GAME_ASSET_BASE_URL`. The launcher and game files must stay on separate origins because community game HTML is executable third-party content. Launching a game from the configured Nexo asset server injects a small service-worker bootstrap; that origin keeps up to three recently launched HTML game pages in Cache Storage. Only cache builds you have permission to host.

The archive is about **9.4 GB** across 291 standalone HTML builds. Do not mirror the whole archive unless you have the rights, storage, and bandwidth. Mirror selected builds to the ignored `game-assets/` folder:

```bash
npm run assets:mirror -- --list
npm run assets:mirror -- --id eagler26-3
```

Set `NEXT_PUBLIC_GAME_ASSET_BASE_URL` in `.env.local` to the HTTPS root of the dedicated asset host (for example `https://games.example.net`). The supplied asset server serves the selected files, adds compatible server/Wisp settings, and serves the offline service worker:

```bash
npm run assets:serve
```

It listens on `0.0.0.0:8787` by default. Put it behind HTTPS on its own hostname for production; a generic static host must implement the same HTML bootstrap and `/nexo-offline-sw.js` endpoint for game caching to work. The asset host serves paths like `/all-of-eaglercraft/builds/Eaglercraft%2026.3.html`.

**iOS storage is best-effort, not a permanent install guarantee.** Safari/PWA storage can be cleared or evicted under device storage pressure; Private Browsing is unsuitable for persistent caching. The Offline panel records recently confirmed game cache events, but cannot guarantee iOS still retains those bytes. Test by opening Nexo and the game once online, then try Airplane Mode. Multiplayer, server monitoring, and Wisp connections still need internet. Local single-player availability depends on the client itself.

## Servers and Wisp

The server monitor stores WSS addresses in this browser and reports Eaglercraft MOTD/player/ping responses. The asset server can inject saved servers into compatible clients exposing `window.eaglercraftXOpts`. Wisp settings can set `wispcraft_wispurl` and optionally load a user-provided HTTPS injector bundle inside the isolated game origin. Compatibility varies; only configure bundles and proxies you trust. Nexo does not operate a public Wisp proxy.

## WebGPU note

The linked archives provide built game clients, not a complete editable rendering source tree. WASM builds are not WebGPU builds. A real WebGPU renderer requires the client's source and a renderer port; Nexo does not patch WebGL binaries into WebGPU.

## Production

```bash
npm run lint
npm run build
npm start
```
