"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PublicEvent } from "@/components/discovery/types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function matchesLeagueDay(dayOfWeek: string | null, dayIndex: number): boolean {
  if (!dayOfWeek) {
    return true;
  }
  const normalized = dayOfWeek.trim().toLowerCase();
  const target = WEEKDAYS[dayIndex].toLowerCase();
  return normalized.startsWith(target);
}

function eventOccursOnDate(event: PublicEvent, isoDate: string, dayIndex: number) {
  if (isoDate < event.startDate || isoDate > event.endDate) {
    return false;
  }
  if (event.eventType === "league" && event.dayOfWeek) {
    return matchesLeagueDay(event.dayOfWeek, dayIndex);
  }
  return true;
}

export function CalendarView({ events }: { events: PublicEvent[] }) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  const days = useMemo(() => {
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < firstDayIndex; i += 1) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const mm = String(month + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      cells.push({ day: d, iso: `${year}-${mm}-${dd}` });
    }
    return cells;
  }, [year, month]);

  const monthLabel = cursor.toLocaleDateString("en-CA", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-4 rounded-2xl border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{monthLabel}</h2>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((cell, idx) => {
          if (!cell.day || !cell.iso) {
            return <div key={idx} className="min-h-20 rounded-lg bg-muted/20" />;
          }
          const dayIndex = idx % 7;
          const dayEvents = events.filter((ev) =>
            eventOccursOnDate(ev, cell.iso!, dayIndex)
          );
          return (
            <div
              key={cell.iso}
              className="min-h-20 rounded-lg border bg-background p-1.5"
            >
              <div className="text-xs font-semibold text-muted-foreground">
                {cell.day}
              </div>
              <div className="mt-1 space-y-1">
                {dayEvents.slice(0, 3).map((ev) => (
                  <div
                    key={ev.id}
                    title={ev.title}
                    className="truncate rounded bg-primary/10 px-1.5 py-0.5 text-[11px] font-medium text-primary"
                  >
                    {ev.title}
                  </div>
                ))}
                {dayEvents.length > 3 && (
                  <div className="text-[10px] text-muted-foreground">
                    +{dayEvents.length - 3} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
