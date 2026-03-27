"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MealCombobox } from "@/components/ui/meal-combobox";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type SlotName = "breakfast" | "lunch" | "dinner";

type DayState = {
  date: string; // YYYY-MM-DD
  slots: Record<SlotName, string>;
};

type WeekResponse = {
  days: { date: string; slots: { slot: SlotName; mealName: string }[] }[];
};

async function readJsonResponse<T>(res: Response, fallbackMessage: string): Promise<T> {
  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    const text = await res.text();
    const snippet = text.slice(0, 120).replace(/\s+/g, " ").trim();
    throw new Error(`${fallbackMessage} (Unerwartete Antwort: ${snippet || "kein JSON"})`);
  }

  const data = (await res.json()) as T;
  if (!res.ok) {
    throw new Error(fallbackMessage);
  }
  return data;
}

const SLOT_ORDER: SlotName[] = ["breakfast", "lunch", "dinner"];
const SLOT_LABEL: Record<SlotName, string> = {
  breakfast: "Frühstück",
  lunch: "Mittag",
  dinner: "Abend",
};

function getIsoWeek(date: Date) {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  tmp.setUTCHours(0, 0, 0, 0);
  tmp.setUTCDate(tmp.getUTCDate() + 4 - (tmp.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { year: tmp.getUTCFullYear(), week };
}

function getIsoWeekStart(year: number, week: number) {
  const simple = new Date(Date.UTC(year, 0, 4));
  const dayOfWeek = simple.getUTCDay() || 7;
  const mondayOfWeek1 = new Date(simple);
  mondayOfWeek1.setUTCDate(simple.getUTCDate() - dayOfWeek + 1);
  const start = new Date(mondayOfWeek1);
  start.setUTCDate(mondayOfWeek1.getUTCDate() + (week - 1) * 7);
  start.setUTCHours(0, 0, 0, 0);
  return start;
}

function formatDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function formatDateDisplay(date: Date) {
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const year = date.getUTCFullYear();
  return `${day}.${month}.${year}`;
}

function formatDayLabel(iso: string) {
  return new Intl.DateTimeFormat("de-DE", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(`${iso}T00:00:00.000Z`));
}

export default function Home() {
  const today = useMemo(() => new Date(), []);
  const { year: initialYear, week: initialWeek } = getIsoWeek(today);
  const [year, setYear] = useState(initialYear);
  const [week, setWeek] = useState(initialWeek);
  const [meals, setMeals] = useState<string[]>([]);
  const [days, setDays] = useState<DayState[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    async function loadMeals() {
      try {
        const res = await fetch("/api/meals");
        const data = await readJsonResponse<{ meals?: { name: string }[] }>(res, "Fehler beim Laden der Mahlzeiten");
        setMeals(data.meals?.map((m: { name: string }) => m.name) ?? []);
      } catch (e) {
        console.error(e);
      }
    }
    loadMeals();
  }, []);

  useEffect(() => {
    async function loadWeek() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/week?year=${year}&week=${week}`);
        const data = await readJsonResponse<WeekResponse>(res, "Fehler beim Laden der Woche");
        const mapped: DayState[] = data.days.map((day) => ({
          date: day.date,
          slots: {
            breakfast: day.slots.find((s) => s.slot === "breakfast")?.mealName ?? "",
            lunch: day.slots.find((s) => s.slot === "lunch")?.mealName ?? "",
            dinner: day.slots.find((s) => s.slot === "dinner")?.mealName ?? "",
          },
        }));
        setDays(mapped);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Unbekannter Fehler");
      } finally {
        setLoading(false);
      }
    }
    loadWeek();
  }, [year, week]);

  const weekStart = getIsoWeekStart(year, week);
  useEffect(() => {
    // Initialize empty days if not loaded yet
    if (days.length === 0) {
      const fresh: DayState[] = Array.from({ length: 7 }).map((_, idx) => {
        const d = new Date(weekStart);
        d.setUTCDate(d.getUTCDate() + idx);
        return { date: formatDate(d), slots: { breakfast: "", lunch: "", dinner: "" } };
      });
      setDays(fresh);
    }
  }, [weekStart, days.length]);

  function updateSlot(date: string, slot: SlotName, value: string) {
    setDays((prev) => prev.map((day) => (day.date === date ? { ...day, slots: { ...day.slots, [slot]: value } } : day)));
  }

  function changeWeek(offset: number) {
    const start = getIsoWeekStart(year, week);
    start.setUTCDate(start.getUTCDate() + offset * 7);
    const { year: y, week: w } = getIsoWeek(start);
    setYear(y);
    setWeek(w);
    setDays([]);
  }

  async function save() {
    setSaving(true);
    setError(null);
    setInfo(null);
    try {
      const payload = {
        year,
        week,
        slots: days.flatMap((day) =>
          SLOT_ORDER.map((slot) => ({
            date: day.date,
            slot,
            mealName: day.slots[slot]?.trim() ?? "",
          })).filter((entry) => entry.mealName),
        ),
      };

      const res = await fetch("/api/week", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      await readJsonResponse<{ ok: boolean }>(res, "Speichern fehlgeschlagen");
      setInfo("Gespeichert");
      // Refresh to reflect potential normalization
      const { year: y, week: w } = getIsoWeek(getIsoWeekStart(year, week));
      setYear(y);
      setWeek(w);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unbekannter Fehler");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <div className="mx-auto max-w-5xl px-6 py-12">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-zinc-500">Menüplaner</p>
            <h1 className="text-3xl font-semibold">
              Woche {week}, {year}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="icon" className="rounded-full" onClick={() => changeWeek(-1)}>
              <ArrowLeft />
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const now = new Date();
                const { year: y, week: w } = getIsoWeek(now);
                setYear(y);
                setWeek(w);
                setDays([]);
              }}
            >
              Aktuellen Woche
            </Button>
            <Button variant="outline" size="icon" className="rounded-full" onClick={() => changeWeek(1)}>
              <ArrowRight />
            </Button>
          </div>
        </header>

        <div className="mt-2 flex items-center gap-3 text-sm text-zinc-600">
          <span>Start: {formatDateDisplay(weekStart)}</span>
          <span>·</span>
          <span>Ende: {formatDateDisplay(new Date(weekStart.getTime() + 6 * 86400000))}</span>
        </div>

        {error && <div className="mt-4 rounded-md bg-red-50 px-4 py-3 text-red-700">{error}</div>}
        {info && <div className="mt-4 rounded-md bg-green-50 px-4 py-3 text-green-700">{info}</div>}

        <div className="mt-1 space-y-1">
          {days.map((day) => (
            <Card key={day.date} className="gap-2">
              <CardHeader>
                <CardTitle>{formatDayLabel(day.date)}</CardTitle>
              </CardHeader>
              <CardContent>
                {SLOT_ORDER.map((slot) => (
                  <div key={slot} className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-zinc-600">{SLOT_LABEL[slot]}</label>
                    <MealCombobox value={day.slots[slot] || ""} onChange={(val) => updateSlot(day.date, slot, val)} />
                    {/* <input
                      list="meal-options"
                      value={day.slots[slot]}
                      onChange={(e) => updateSlot(day.date, slot, e.target.value)}
                      className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm shadow-inner focus:border-blue-500 focus:outline-none"
                      placeholder="Mahlzeit"
                    /> */}
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>

        <datalist id="meal-options">
          {meals.map((meal) => (
            <option key={meal} value={meal} />
          ))}
        </datalist>

        <div className="mt-6 flex gap-3">
          <button
            onClick={save}
            disabled={saving}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? "Speichert..." : "Speichern"}
          </button>
          {loading && <span className="text-sm text-zinc-500">Lade Woche...</span>}
        </div>
      </div>
    </div>
  );
}
