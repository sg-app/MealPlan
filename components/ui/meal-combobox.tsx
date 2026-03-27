"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type MealOption = { name: string };

type MealsResponse = {
  items: MealOption[];
  nextOffset: number | null;
  hasMore: boolean;
};

const PAGE_SIZE = 20;
const DEBOUNCE_MS = 220;

export function MealCombobox({
  value,
  onChange,
  placeholder = "Mahlzeit wählen...",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<MealOption[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);

  // Debounce search
  useEffect(() => {
    if (!open) return;
    const handle = setTimeout(() => {
      loadMeals({ reset: true, query });
    }, DEBOUNCE_MS);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, open]);

  // Initial load when opened
  useEffect(() => {
    if (open && options.length === 0) {
      loadMeals({ reset: true, query: "" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const currentLabel = useMemo(() => {
    return options.find((opt) => opt.name === value)?.name || value || "";
  }, [options, value]);

  async function loadMeals({ reset, query }: { reset: boolean; query: string }) {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("limit", String(PAGE_SIZE));
      if (query) params.set("search", query);
      if (!reset && offset > 0) params.set("offset", String(offset));

      const res = await fetch(`/api/meals?${params.toString()}`);
      if (!res.ok) throw new Error("Konnte Mahlzeiten nicht laden");
      const data: MealsResponse = await res.json();
      const next = data.items ?? [];
      setOptions((prev) => (reset ? next : [...prev, ...next]));
      setOffset(data.nextOffset ?? 0);
      setHasMore(Boolean(data.hasMore));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const selectedLabel = currentLabel || placeholder;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="justify-between"
        >
          <span className={cn(!value && "text-zinc-500")}>{selectedLabel || placeholder}</span>
          <ChevronsUpDown className="h-4 w-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="p-0">
        <Command shouldFilter={false}>
          <CommandInput
            value={query}
            onValueChange={(val) => {
              setQuery(val);
            }}
            placeholder="Suchen..."
            className="h-10"
          />
          <CommandList>
            <CommandEmpty>
              {loading ? "Lade..." : "Keine Mahlzeit gefunden."}
            </CommandEmpty>
            <CommandGroup>
              {options.map((opt) => (
                <CommandItem
                  key={opt.name}
                  value={opt.name}
                  onSelect={(currentValue) => {
                    const next = currentValue === value ? "" : currentValue;
                    onChange(next);
                    setOpen(false);
                  }}
                >
                  {opt.name}
                  <Check className={cn("ml-auto h-4 w-4", value === opt.name ? "opacity-100" : "opacity-0")} />
                </CommandItem>
              ))}
            </CommandGroup>

            {(hasMore || loading) && (
              <>
                <CommandSeparator />
                <div className="flex items-center justify-center px-3 py-2 text-sm text-zinc-600">
                  {loading ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Laden...
                    </span>
                  ) : (
                    <button
                      onClick={() => loadMeals({ reset: false, query })}
                      className="text-blue-600 hover:underline"
                    >
                      Mehr laden
                    </button>
                  )}
                </div>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
