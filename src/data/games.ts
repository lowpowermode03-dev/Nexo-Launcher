import { archiveBuilds } from "@/data/archive-builds";

export type Game = {
  id: string;
  title: string;
  version: string;
  category: "Vanilla" | "Client";
  tag: string;
  description: string;
  source: "all-of-eaglercraft" | "eaglercraft-versions";
  path: string;
  featured?: boolean;
  color: string;
  icon: string;
  size?: number;
};

/**
 * Curated picks and release links, followed by the complete standalone HTML
 * build inventory from all-of-eaglercraft. Game payloads stay upstream.
 */
const curatedGames: Game[] = [
  {
    id: "wisp-craft-262u2", title: "WispCraft 26.2 u2", version: "26.2 · Wisp", category: "Client", tag: "WISP", description: "A Wisp-branded 26.2 client build from the full community archive.", source: "all-of-eaglercraft", path: "builds/WispCraft Eaglercraft 26.2 u2.html", featured: true, color: "purple", icon: "⌁"
  },
  {
    id: "eagler26-3", title: "Eaglercraft 26.3", version: "26.3 · Official", category: "Vanilla", tag: "LATEST", description: "The latest standalone 26.3 build, launched right in the player.", source: "all-of-eaglercraft", path: "builds/Eaglercraft 26.3.html", featured: true, color: "mint", icon: "✦"
  },
  {
    id: "eagler26-2", title: "Eaglercraft 26.2", version: "26.2 · Official", category: "Vanilla", tag: "VERSION", description: "The official standalone 26.2 build, launched right in the player.", source: "all-of-eaglercraft", path: "builds/Eaglercraft 26.2 Official 2026-11.html", featured: true, color: "blue", icon: "⬢"
  },
  {
    id: "eaglerx-18-official", title: "EaglercraftX 1.8", version: "1.8 · Official", category: "Vanilla", tag: "POPULAR", description: "The classic block-building experience, ready to play in your browser.", source: "all-of-eaglercraft", path: "builds/EaglercraftX 1.8 Official 2026-11.html", featured: true, color: "mint", icon: "⛏"
  },
  {
    id: "eagler-188", title: "Eaglercraft 1.8.8", version: "1.8.8", category: "Vanilla", tag: "CLASSIC", description: "A familiar, lightweight survival and creative mode build.", source: "all-of-eaglercraft", path: "builds/Eaglercraft 1.8.8.html", color: "blue", icon: "▦"
  },
  {
    id: "eagler-152", title: "Eaglercraft 1.5.2", version: "1.5.2", category: "Vanilla", tag: "RETRO", description: "An older favorite with that unmistakable early Minecraft feel.", source: "all-of-eaglercraft", path: "builds/Eaglercraft 1.5.2 sp2.01.html", color: "orange", icon: "◈"
  },
  {
    id: "eagler-112", title: "Eaglercraft 1.12", version: "1.12 · EN", category: "Vanilla", tag: "CLASSIC", description: "A feature-rich version for a fresh take on browser Minecraft.", source: "all-of-eaglercraft", path: "builds/Eaglercraft 1.12 EN.html", color: "purple", icon: "⬡"
  },
  {
    id: "eagler-710", title: "Eaglercraft 1.7.10", version: "1.7.10", category: "Vanilla", tag: "RETRO", description: "A beloved era of Minecraft, preserved as a single HTML game.", source: "all-of-eaglercraft", path: "builds/Eaglercraft 1.7.10.html", color: "green", icon: "▧"
  },
  {
    id: "eagler-132", title: "Eaglercraft 1.3.2", version: "1.3.2", category: "Vanilla", tag: "RETRO", description: "Go back to the early days and explore a simpler world.", source: "all-of-eaglercraft", path: "builds/Eaglercraft 1.3.2.html", color: "pink", icon: "◇"
  },
  {
    id: "eagler-10", title: "Eaglercraft 1.0", version: "1.0", category: "Vanilla", tag: "RETRO", description: "The beginning of the journey, running right in your browser.", source: "all-of-eaglercraft", path: "builds/Eaglercraft 1.0.html", color: "amber", icon: "✦"
  },
  {
    id: "eaglerx-u23", title: "EaglercraftX u23", version: "1.8 · u23", category: "Vanilla", tag: "STABLE", description: "A signed offline build from the versions collection.", source: "eaglercraft-versions", path: "EaglercraftX_1_8_u23_Offline_Signed.html", color: "blue", icon: "⬢"
  },
  {
    id: "eaglercraft-188-alt", title: "Eaglercraft 1.8.8", version: "1.8.8 · Community", category: "Vanilla", tag: "COMMUNITY", description: "An alternate standalone 1.8.8 build from the community archive.", source: "eaglercraft-versions", path: "eaglercraft.1.8.8.html", color: "mint", icon: "▦"
  },
  {
    id: "eaglercraft-152-alt", title: "Minecraft 1.5.2", version: "1.5.2 · Community", category: "Vanilla", tag: "RETRO", description: "A community-hosted standalone classic build.", source: "eaglercraft-versions", path: "Minecraft 1.5.2.html", color: "orange", icon: "◈"
  },
  {
    id: "eaglercraft-103", title: "Minecraft 1.0.3", version: "1.0.3", category: "Vanilla", tag: "RETRO", description: "A nostalgic version from Minecraft's early days.", source: "eaglercraft-versions", path: "Minecraft 1.0.3.html", color: "amber", icon: "✦"
  },
  {
    id: "eagler-112-wasm", title: "Eaglercraft 1.12.2 WASM", version: "1.12.2 · WASM", category: "Vanilla", tag: "WASM", description: "An experimental WebAssembly build. Browser support may vary.", source: "all-of-eaglercraft", path: "builds/Eaglercraft 1.12.2 WASM.html", color: "purple", icon: "⌘"
  },
  {
    id: "eagler-188-wasm", title: "Eaglercraft 1.8.8 WASM", version: "1.8.8 · WASM", category: "Vanilla", tag: "WASM", description: "A WebAssembly version of the classic 1.8.8 build.", source: "all-of-eaglercraft", path: "builds/Eaglercraft 1.8.8 WASM.html", color: "green", icon: "⌘"
  },
  {
    id: "reborn", title: "EaglerReborn", version: "1.8 · Client", category: "Client", tag: "CLIENT", description: "A customized client build from the community versions archive.", source: "eaglercraft-versions", path: "EaglerReborn.html", color: "purple", icon: "✧"
  },
  {
    id: "dragonx", title: "DragonX Shadow", version: "1.8 · Client", category: "Client", tag: "CLIENT", description: "A community client build with a distinctive custom look.", source: "eaglercraft-versions", path: "DragonXShadow.html", color: "orange", icon: "⟡"
  },
  {
    id: "dragonx-v4", title: "DragonX V4", version: "1.8 · Client", category: "Client", tag: "CLIENT", description: "Explore another DragonX community client build.", source: "eaglercraft-versions", path: "DragonX_V4.html", color: "pink", icon: "⟡"
  },
  {
    id: "pi-client", title: "Pi Client", version: "1.8 · Client", category: "Client", tag: "CLIENT", description: "A standalone custom client from the versions collection.", source: "eaglercraft-versions", path: "PiClient.html", color: "blue", icon: "π"
  },
  {
    id: "odd-future", title: "OddFuture Client", version: "1.8 · Client", category: "Client", tag: "CLIENT", description: "A community-created client build with its own feature set.", source: "eaglercraft-versions", path: "OddFutureClient.html", color: "green", icon: "◌"
  },
  {
    id: "precision-client", title: "Precision Client", version: "1.8 · Client", category: "Client", tag: "CLIENT", description: "A custom client build available as a standalone HTML file.", source: "eaglercraft-versions", path: "PrecisionClient (1).html", color: "mint", icon: "⌖"
  },
  {
    id: "shadow-client", title: "Shadow Client 3.0 Beta", version: "1.8 · Beta", category: "Client", tag: "BETA", description: "A beta community client; features and stability may vary.", source: "eaglercraft-versions", path: "ShadowClient30Beta.html", color: "purple", icon: "◐"
  },
  {
    id: "fuchsiax", title: "FuchsiaX", version: "1.8 · Client", category: "Client", tag: "CLIENT", description: "A custom client build hosted in the versions collection.", source: "eaglercraft-versions", path: "fuchsiax.html", color: "pink", icon: "✿"
  },
  {
    id: "kerosene", title: "Kerosene", version: "1.8 · Client", category: "Client", tag: "CLIENT", description: "A compact custom client from the community archive.", source: "eaglercraft-versions", path: "kerosene.html", color: "amber", icon: "♨"
  },
  {
    id: "nitclient", title: "Nit Client", version: "1.8 · Client", category: "Client", tag: "CLIENT", description: "A community client offered as a single-file build.", source: "eaglercraft-versions", path: "nitclient.html", color: "blue", icon: "✳"
  },
  {
    id: "minecraft-15", title: "Minecraft 1.5", version: "1.5", category: "Vanilla", tag: "RETRO", description: "An alternate classic build from the versions archive.", source: "eaglercraft-versions", path: "eagler1.5.html", color: "orange", icon: "◈"
  },
  {
    id: "minecraft-112", title: "Eaglercraft 1.12", version: "1.12 · Community", category: "Vanilla", tag: "COMMUNITY", description: "A standalone 1.12 build from the community versions archive.", source: "eaglercraft-versions", path: "eagler1.12.html", color: "green", icon: "⬡"
  },
  {
    id: "eagler-reborn-x8", title: "EaglerReborn x8rr", version: "1.8 · Client", category: "Client", tag: "CLIENT", description: "A customized EaglerReborn build from the full archive.", source: "all-of-eaglercraft", path: "builds/EaglerReborn (x8rr).html", color: "pink", icon: "✧"
  },
  {
    id: "aero-client", title: "Aero Client", version: "1.8 · Client", category: "Client", tag: "CLIENT", description: "A custom browser client in the all-of-eaglercraft archive.", source: "all-of-eaglercraft", path: "builds/Aero Client.html", color: "blue", icon: "➤"
  },
  {
    id: "astra-client", title: "Astra Client", version: "1.8 · Client", category: "Client", tag: "CLIENT", description: "A custom client build from the all-of-eaglercraft collection.", source: "all-of-eaglercraft", path: "builds/Astra Client.html", color: "purple", icon: "✦"
  },
  {
    id: "aether", title: "Eaglercraft 1.14 Aether", version: "1.14 · Client", category: "Client", tag: "CLIENT", description: "A community-modified build for players looking for something different.", source: "all-of-eaglercraft", path: "builds/Eaglercraft 1.14 Aether.html", color: "mint", icon: "⬡"
  },
];

const curatedArchivePaths = new Set(curatedGames.filter((game) => game.source === "all-of-eaglercraft").map((game) => game.path));
const palette = ["mint", "blue", "orange", "purple", "green", "pink", "amber"] as const;

const additionalArchiveGames: Game[] = archiveBuilds
  .filter((build) => !curatedArchivePaths.has(build.path))
  .map((build, index) => {
    const title = build.path.replace(/^builds\//, "").replace(/\.html$/i, "");
    const isVanilla = /^(eaglercraft(?:x)?|minecraft)\s/i.test(title);
    const versionMatch = title.match(/\b(26\.[23]|1\.\d+(?:\.\d+)?)(?:\s*(?:u|pre|rc)\s*\d+)?/i);
    const version = versionMatch?.[0]?.replace(/\s+/g, " ") ?? (isVanilla ? "Community version" : "Community client");
    const idSuffix = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return {
      id: `archive-${index}-${idSuffix}`,
      title,
      version,
      category: isVanilla ? "Vanilla" : "Client",
      tag: isVanilla ? "VERSION" : "CLIENT",
      description: isVanilla ? `Standalone ${version} build from the full community archive.` : "Community client build from the full Eaglercraft archive.",
      source: "all-of-eaglercraft",
      path: build.path,
      size: build.size,
      color: palette[index % palette.length],
      icon: isVanilla ? "⛏" : "✧",
    };
  });

// Curated entries stay at the top; every other HTML build is also discoverable and searchable.
export const games: Game[] = [...curatedGames, ...additionalArchiveGames];

export function gameRawUrl(game: Game) {
  const owner = game.source === "all-of-eaglercraft" ? "MilkdromedaStudios/all-of-eaglercraft" : "TheScrunkliest82/eaglercraft-versions";
  const path = game.path.split("/").map(encodeURIComponent).join("/");
  return `https://github.com/${owner}/raw/refs/heads/main/${path}`;
}

/**
 * Self-hosted assets must live on a dedicated origin: game HTML is untrusted
 * executable content and must not share Nexo's localStorage/security origin.
 */
export function gameAssetUrl(game: Game, appOrigin?: string) {
  const configuredBase = process.env.NEXT_PUBLIC_GAME_ASSET_BASE_URL?.trim();
  if (!configuredBase) return gameRawUrl(game);
  const base = new URL(configuredBase);
  if (appOrigin && base.origin === new URL(appOrigin).origin) {
    throw new Error("Game assets must use a separate origin from the launcher.");
  }
  const filePath = `${game.source}/${game.path}`.split("/").map(encodeURIComponent).join("/");
  return new URL(filePath, `${base.toString().replace(/\/$/, "")}/`).toString();
}
