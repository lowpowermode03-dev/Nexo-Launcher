import { NextResponse } from "next/server";
import { games, gameAssetUrl } from "@/data/games";

export const dynamic = "force-dynamic";

function safeWssAddress(value: unknown) {
  if (typeof value !== "string" || value.length > 300) return null;
  try {
    const url = new URL(value);
    return url.protocol === "wss:" && url.hostname && !url.username && !url.password ? url.toString() : null;
  } catch { return null; }
}

function safeHttpsUrl(value: string | null) {
  if (!value || value.length > 500) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname && !url.username && !url.password ? url.toString() : null;
  } catch { return null; }
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const game = games.find((item) => item.id === id);
  if (!game) return new NextResponse("Game not found", { status: 404 });

  let destination: URL;
  try { destination = new URL(gameAssetUrl(game, new URL(request.url).origin)); }
  catch (error) { return new NextResponse(error instanceof Error ? error.message : "Invalid game asset configuration", { status: 500 }); }

  // The static game host injects these optional settings into supported clients.
  // Never pass launcher data to upstream game mirrors when self-hosting is off.
  if (process.env.NEXT_PUBLIC_GAME_ASSET_BASE_URL) {
    destination.searchParams.set("nexoGameId", game.id);
    const params = new URL(request.url).searchParams;
    const rawServers = params.get("servers");
    if (rawServers && rawServers.length <= 7000) {
      try {
        const incoming: unknown = JSON.parse(rawServers);
        if (Array.isArray(incoming)) {
          const servers = incoming.slice(0, 25).flatMap((server) => {
            if (!server || typeof server !== "object") return [];
            const candidate = server as { name?: unknown; addr?: unknown };
            const addr = safeWssAddress(candidate.addr);
            if (!addr || typeof candidate.name !== "string") return [];
            return [{ name: candidate.name.slice(0, 64), addr }];
          });
          if (servers.length) destination.searchParams.set("nexoServers", JSON.stringify(servers));
        }
      } catch { /* Ignore malformed local server settings. */ }
    }
    const wisp = safeWssAddress(params.get("wisp"));
    if (wisp) destination.searchParams.set("nexoWisp", wisp);
    const bundle = safeHttpsUrl(params.get("bundle"));
    if (bundle) destination.searchParams.set("nexoWispBundle", bundle);
  }
  return NextResponse.redirect(destination.toString(), 302);
}
