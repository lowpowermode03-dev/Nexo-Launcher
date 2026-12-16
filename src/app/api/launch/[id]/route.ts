import { NextResponse } from "next/server";
import { games, gameRawUrl } from "@/data/games";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const game = games.find((item) => item.id === id);
  if (!game) return new NextResponse("Game not found", { status: 404 });
  return NextResponse.redirect(gameRawUrl(game), 302);
}
