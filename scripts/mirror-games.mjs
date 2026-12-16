import { createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const root = process.cwd();
const catalogSource = readFileSync(join(root, "src/data/games.ts"), "utf8");
const archiveSource = readFileSync(join(root, "src/data/archive-builds.ts"), "utf8");
const curatedBlock = catalogSource.split("const curatedGames: Game[] = [")[1]?.split("];", 1)[0];
if (!curatedBlock) throw new Error("Could not read the curated catalog.");

const curated = [...curatedBlock.matchAll(/\{\s*id: "([^"]+)"[\s\S]*?source: "(all-of-eaglercraft|eaglercraft-versions)"[\s\S]*?path: "([^"]+)"[\s\S]*?\n  \}/g)]
  .map((match) => ({ id: match[1], source: match[2], path: match[3] }));
const knownPaths = new Set(curated.filter((game) => game.source === "all-of-eaglercraft").map((game) => game.path));
const archiveBuilds = [...archiveSource.matchAll(/\{ path: ("(?:[^"\\]|\\.)*"), size: (\d+) \}/g)]
  .map((match) => ({ path: JSON.parse(match[1]), size: Number(match[2]) }));
const additional = archiveBuilds.filter((build) => !knownPaths.has(build.path)).map((build, index) => {
  const title = build.path.replace(/^builds\//, "").replace(/\.html$/i, "");
  const suffix = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return { id: `archive-${index}-${suffix}`, source: "all-of-eaglercraft", path: build.path, size: build.size };
});
const games = [...curated, ...additional];

const args = process.argv.slice(2);
const all = args.includes("--all");
const confirmLarge = args.includes("--confirm-large");
const idIndex = args.indexOf("--id");
const selectedId = idIndex >= 0 ? args[idIndex + 1] : null;
if (args.includes("--list")) {
  console.log(`${games.length} catalog files:`);
  for (const game of games) console.log(`${game.id}\t${game.source}/${game.path}`);
  process.exit(0);
}
const destIndex = args.indexOf("--dest");
const destination = resolve(destIndex >= 0 ? args[destIndex + 1] : process.env.GAME_ASSET_DIR || join(root, "game-assets"));

if ((!all && !selectedId) || (all && !confirmLarge)) {
  console.log(`Usage:\n  node scripts/mirror-games.mjs --list\n  node scripts/mirror-games.mjs --id <game-id> [--dest <directory>]\n  node scripts/mirror-games.mjs --all --confirm-large [--dest <directory>]\n\nThe full library is about 9.4 GB. --all requires the explicit --confirm-large flag.\nKnown IDs include: ${games.slice(0, 10).map((game) => game.id).join(", ")}, ...`);
  process.exit(1);
}

const selected = all ? games : games.filter((game) => game.id === selectedId);
if (!selected.length) { console.error(`Unknown game id: ${selectedId}. Run with --list to see available IDs.`); process.exit(1); }
if (!all && selected.length !== 1) { console.error(`Game id is not unique: ${selectedId}.`); process.exit(1); }
if (all) console.log(`Mirroring ${selected.length} clients into ${destination}. Expect approximately 9.4 GB of disk and bandwidth.`);
else console.log(`Mirroring ${selected[0].id} (${selected[0].source}/${selected[0].path}) into ${destination}.`);

const repoBySource = {
  "all-of-eaglercraft": "MilkdromedaStudios/all-of-eaglercraft",
  "eaglercraft-versions": "TheScrunkliest82/eaglercraft-versions",
};

for (let index = 0; index < selected.length; index += 1) {
  const game = selected[index];
  const encodedPath = game.path.split("/").map(encodeURIComponent).join("/");
  const url = `https://github.com/${repoBySource[game.source]}/raw/refs/heads/main/${encodedPath}`;
  const output = join(destination, game.source, game.path);
  const temporary = `${output}.partial`;
  mkdirSync(dirname(output), { recursive: true });
  if (existsSync(output) && (!game.size || statSync(output).size === game.size)) {
    console.log(`[${index + 1}/${selected.length}] cached ${game.id}`);
    continue;
  }
  rmSync(temporary, { force: true });
  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok || !response.body) throw new Error(`Fetch failed for ${game.id}: HTTP ${response.status}`);
  await pipeline(Readable.fromWeb(response.body), createWriteStream(temporary));
  const downloadedSize = statSync(temporary).size;
  if (game.size && downloadedSize !== game.size) {
    rmSync(temporary, { force: true });
    throw new Error(`${game.id} size mismatch: expected ${game.size}, got ${downloadedSize}`);
  }
  renameSync(temporary, output);
  console.log(`[${index + 1}/${selected.length}] saved ${game.id} (${(downloadedSize / 1024 / 1024).toFixed(1)} MB)`);
}

console.log(`\nFinished. Files are in ${destination}. Host that directory on a dedicated asset origin (not the launcher origin).`);
