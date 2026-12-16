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

The full 275-file HTML build inventory is listed from the all-of-eaglercraft archive, including playable standalone 26.2 and 26.3 builds. Files are not bundled or mirrored in this app: builds open in the in-app player from their original GitHub raw URLs. Loading speed and availability depend on upstream hosting. Review source repositories and their terms before use.

## Production

```bash
npm run build
npm start
```
