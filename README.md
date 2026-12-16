# Nexo Launcher

A Next.js browser launcher for community Eaglercraft builds. Browse the complete HTML archive, search clients and versions (including 26.2 and 26.3), filter Vanilla/Clients, save favorites locally, and launch builds in an in-app player.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Game sources

Nexo catalogs standalone HTML builds from these community repositories:

- [MilkdromedaStudios/all-of-eaglercraft](https://github.com/MilkdromedaStudios/all-of-eaglercraft)
- [TheScrunkliest82/eaglercraft-versions](https://github.com/TheScrunkliest82/eaglercraft-versions)

The catalog contains 293 builds, including playable standalone 26.2 and 26.3 clients. The full set is about 9.4 GB, so game binaries are intentionally not committed to this Git repository or included in a standard Vercel bundle. Play opens the source build in an isolated upstream origin. The Download action streams a single selected HTML file through the Nexo endpoint when the host permits; in restricted environments it falls back to the upstream file. This is not persistent mirroring: a truly self-hosted library needs a separate asset store/CDN and a separate origin for safe game isolation. Review source repositories and their terms before use.

## Production

```bash
npm run build
npm start
```
