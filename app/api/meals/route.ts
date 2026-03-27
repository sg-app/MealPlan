import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search")?.trim() || "";
  const limitParam = searchParams.get("limit");
  const offsetParam = searchParams.get("offset");

  const hasPaging = limitParam !== null || offsetParam !== null || search.length > 0;

  const limitRaw = limitParam ? Number(limitParam) : DEFAULT_LIMIT;
  const limit = Math.min(Math.max(Number.isFinite(limitRaw) ? limitRaw : DEFAULT_LIMIT, 1), MAX_LIMIT);
  const offsetRaw = offsetParam ? Number(offsetParam) : 0;
  const offset = Math.max(Number.isFinite(offsetRaw) ? offsetRaw : 0, 0);

  try {
    // Backward-compatible response if no paging/search params provided
    if (!hasPaging) {
      const meals = await prisma.meal.findMany({
        select: { name: true },
        orderBy: { name: "asc" },
      });
      return NextResponse.json({ meals });
    }

    const take = limit + 1; // fetch one extra to detect hasMore
    const items = await prisma.meal.findMany({
      where: search
        ? {
            name: {
              contains: search,
            },
          }
        : undefined,
      select: { name: true },
      orderBy: { name: "asc" },
      skip: offset,
      take,
    });

    const hasMore = items.length > limit;
    const trimmed = hasMore ? items.slice(0, limit) : items;
    const nextOffset = hasMore ? offset + limit : null;

    return NextResponse.json({ items: trimmed, hasMore, nextOffset });
  } catch (error) {
    console.error("Failed to fetch meals", error);
    return NextResponse.json({ error: "Failed to load meals" }, { status: 500 });
  }
}
