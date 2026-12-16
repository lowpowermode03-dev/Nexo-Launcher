import { NextResponse } from "next/server";
import { games, gameRawUrl } from "@/data/games";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const game = games.find((item) => item.id === id);
  if (!game) return new NextResponse("Game not found", { status: 404 });

  const sourceUrl = gameRawUrl(game);
  try {
    // Stream rather than buffering these 10–90 MB HTML builds in memory.
    const upstream = await fetch(sourceUrl, { cache: "no-store", redirect: "follow", signal: request.signal });
    if (!upstream.ok || !upstream.body) return NextResponse.redirect(sourceUrl, 302);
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
    // Some sandboxes block GitHub's large-file CDN. Keep the download usable
    // from the user's browser rather than failing the action completely.
    return NextResponse.redirect(sourceUrl, 302);
  }
}
