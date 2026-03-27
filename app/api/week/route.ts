import prisma from "@/lib/prisma";
import { SlotType } from "@prisma/client";
import { NextResponse } from "next/server";

type SlotName = "breakfast" | "lunch" | "dinner";

function getIsoWeekStart(year: number, week: number) {
  // ISO week 1 is the week with January 4th; week starts Monday
  const simple = new Date(Date.UTC(year, 0, 4));
  const dayOfWeek = simple.getUTCDay() || 7; // Sunday=7
  const mondayOfWeek1 = new Date(simple);
  mondayOfWeek1.setUTCDate(simple.getUTCDate() - dayOfWeek + 1);
  const start = new Date(mondayOfWeek1);
  start.setUTCDate(mondayOfWeek1.getUTCDate() + (week - 1) * 7);
  start.setUTCHours(0, 0, 0, 0);
  return start;
}

function getIsoWeek(date: Date) {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  tmp.setUTCHours(0, 0, 0, 0);
  // Thursday in current week decides the year
  tmp.setUTCDate(tmp.getUTCDate() + 4 - (tmp.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { year: tmp.getUTCFullYear(), week };
}

function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const yearParam = searchParams.get("year");
  const weekParam = searchParams.get("week");

  if (!yearParam || !weekParam) {
    return NextResponse.json({ error: "year and week are required" }, { status: 400 });
  }

  const year = Number(yearParam);
  const week = Number(weekParam);
  if (!Number.isInteger(year) || !Number.isInteger(week) || week < 1 || week > 53) {
    return NextResponse.json({ error: "Invalid year or week" }, { status: 400 });
  }

  try {
    const start = getIsoWeekStart(year, week);
    const end = addDays(start, 6);

    const plans = await prisma.dayPlan.findMany({
      where: {
        date: {
          gte: start,
          lte: end,
        },
      },
      include: {
        slots: {
          include: { meal: true },
        },
      },
      orderBy: { date: "asc" },
    });

    const result = Array.from({ length: 7 }).map((_, idx) => {
      const dayDate = addDays(start, idx);
      const dayISO = dayDate.toISOString().slice(0, 10);
      const plan = plans.find((p) => p.date.toISOString().slice(0, 10) === dayISO);
      return {
        date: dayISO,
        slots: plan
          ? plan.slots.map((slot) => ({ slot: slot.slot, mealName: slot.meal.name }))
          : [],
      };
    });

    return NextResponse.json({ days: result, startDate: start.toISOString().slice(0, 10) });
  } catch (error) {
    console.error("Failed to fetch week", error);
    return NextResponse.json({ error: "Failed to load week" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { slots, year, week } = body as {
      slots: { date: string; slot: SlotName; mealName: string }[];
      year: number;
      week: number;
    };

    if (!Array.isArray(slots) || !Number.isInteger(year) || !Number.isInteger(week)) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const validSlots: SlotName[] = ["breakfast", "lunch", "dinner"];
    const normalized = slots
      .map((s) => ({ ...s, mealName: s.mealName?.trim() }))
      .filter((s) => s.mealName && validSlots.includes(s.slot));

    if (normalized.length === 0) {
      return NextResponse.json({ error: "No slots to save" }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      for (const entry of normalized) {
        const date = new Date(entry.date + "T00:00:00.000Z");
        const { year: y, week: w } = getIsoWeek(date);
        const meal = await tx.meal.upsert({
          where: { name: entry.mealName },
          update: {},
          create: { name: entry.mealName },
        });

        const dayPlan = await tx.dayPlan.upsert({
          where: { date },
          update: {},
          create: {
            date,
            year: y,
            weekNumber: w,
          },
        });

        await tx.mealSlot.upsert({
          where: {
            dayPlanId_slot: {
              dayPlanId: dayPlan.id,
              slot: entry.slot as SlotType,
            },
          },
          update: { mealId: meal.id },
          create: {
            slot: entry.slot as SlotType,
            dayPlanId: dayPlan.id,
            mealId: meal.id,
          },
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to save week", error);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
}
