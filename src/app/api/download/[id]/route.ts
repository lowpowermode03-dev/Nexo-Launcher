import { NextResponse } from "next/server";
import { games, gameAssetUrl, gameRawUrl } from "@/data/games";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const game = games.find((item) => item.id === id);
  if (!game) return new NextResponse("Game not found", { status: 404 });

  const selfHosted = Boolean(process.env.NEXT_PUBLIC_GAME_ASSET_BASE_URL);
  let assetUrl: string;
  try { assetUrl = gameAssetUrl(game, new URL(request.url).origin); }
  catch (error) { return new NextResponse(error instanceof Error ? error.message : "Invalid game asset configuration", { status: 500 }); }

  try {
    // Stream one selected file; never buffer 10–90 MB clients in memory.
    const upstream = await fetch(assetUrl, { cache: "no-store", redirect: "follow", signal: request.signal });
    if (!upstream.ok || !upstream.body) {
      return selfHosted
        ? new NextResponse("This client is not present in the configured asset store yet.", { status: 404 })
        : NextResponse.redirect(gameRawUrl(game), 302);
    }
    const filename = (game.path.split("/").pop() || `${game.id}.html`).replace(/[\r\n"\\]/g, "_");
    const headers = new Headers({
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });
    const contentLength = upstream.headers.get("content-length");
    if (contentLength && /^\d+$/.test(contentLength)) headers.set("Content-Length", contentLength);
    return new Response(upstream.body, { status: 200, headers });
  } catch {
    if (selfHosted) return new NextResponse("Could not reach the configured game asset host.", { status: 502 });
    // Some sandboxes block GitHub's large-file CDN; retain the original source fallback.
    return NextResponse.redirect(gameRawUrl(game), 302);
  }
}
