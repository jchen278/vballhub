"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Calendar,
  CalendarPlus,
  ChevronDown,
  ExternalLink,
  List,
  MapPin,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import { CalendarView } from "@/components/discovery/calendar-view";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import type { PublicEvent } from "@/components/discovery/types";
import { isSafeHttpUrl } from "@/lib/schemas";

const VenueMap = dynamic(
  () => import("@/components/discovery/venue-map").then((mod) => mod.VenueMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[460px] items-center justify-center rounded-2xl border bg-card text-sm text-muted-foreground shadow-sm">
        Loading map...
      </div>
    ),
  }
);

type ViewMode = "list" | "calendar" | "map";

const surfaceBadgeClasses: Record<PublicEvent["surface"], string> = {
  indoor:
    "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-800",
  beach:
    "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-800",
  grass:
    "bg-green-100 text-green-800 border-green-200 dark:bg-green-950 dark:text-green-200 dark:border-green-800",
};

const statusBadgeClasses: Record<PublicEvent["registrationStatus"], string> = {
  open: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800",
  upcoming:
    "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950 dark:text-sky-200 dark:border-sky-800",
  waitlist:
    "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-200 dark:border-yellow-800",
  sold_out:
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

const statusLabels: Record<PublicEvent["registrationStatus"], string> = {
  open: "Open",
  upcoming: "Opening Soon",
  waitlist: "Waitlist",
  sold_out: "Sold Out",
};

export function DiscoveryClient({ events }: { events: PublicEvent[] }) {
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [eventType, setEventType] = useState("all");
  const [surface, setSurface] = useState("all");
  const [format, setFormat] = useState("all");
  const [skillTier, setSkillTier] = useState("all");
  const [registrationStatus, setRegistrationStatus] = useState("all");
  const [organizer, setOrganizer] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const activeFilterCount =
    (eventType !== "all" ? 1 : 0) +
    (surface !== "all" ? 1 : 0) +
    (format !== "all" ? 1 : 0) +
    (skillTier !== "all" ? 1 : 0) +
    (registrationStatus !== "all" ? 1 : 0) +
    (organizer.trim() ? 1 : 0) +
    (dateFilter ? 1 : 0);

  const filteredEvents = useMemo(() => {
    const orgQuery = organizer.trim().toLowerCase();
    return events.filter((event) => {
      if (eventType !== "all" && event.eventType !== eventType) {
        return false;
      }
      if (surface !== "all" && event.surface !== surface) {
        return false;
      }
      if (
        registrationStatus !== "all" &&
        event.registrationStatus !== registrationStatus
      ) {
        return false;
      }
      if (
        orgQuery &&
        !(event.organizerName?.toLowerCase().includes(orgQuery) ?? false)
      ) {
        return false;
      }
      if (
        dateFilter &&
        (dateFilter < event.startDate || dateFilter > event.endDate)
      ) {
        return false;
      }
      if (
        format !== "all" &&
        !event.divisions.some((division) => division.format === format)
      ) {
        return false;
      }
      if (skillTier !== "all") {
        const matchesTier = event.divisions.some((division) => {
          if (skillTier === "competitive") {
            return division.skillScore >= 67;
          }
          if (skillTier === "intermediate") {
            return division.skillScore >= 40 && division.skillScore < 67;
          }
          return division.skillScore < 40;
        });
        if (!matchesTier) {
          return false;
        }
      }
      return true;
    });
  }, [
    events,
    eventType,
    surface,
    format,
    skillTier,
    registrationStatus,
    organizer,
    dateFilter,
  ]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-20 border-b bg-white/95 backdrop-blur dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight">vballHub</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Vancouver Volleyball Directory
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border bg-slate-100 p-0.5 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                  viewMode === "list"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode("calendar")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                  viewMode === "calendar"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Calendar className="h-3.5 w-3.5" />
                Calendar
              </button>
              <button
                type="button"
                onClick={() => setViewMode("map")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                  viewMode === "map"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                Map
              </button>
            </div>

            <ThemeToggle />

            <Link
              href="/submit"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              <Plus className="h-3.5 w-3.5" />
              Submit
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowFilters((prev) => !prev)}
          aria-expanded={showFilters}
          aria-controls="discovery-filters"
          className="h-auto w-full justify-between whitespace-normal rounded-xl bg-white px-4 py-3 text-sm font-semibold shadow-sm dark:bg-slate-900 sm:hidden"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4" />
            Filters
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-white dark:bg-white dark:text-slate-900">
                {activeFilterCount}
              </span>
            )}
          </span>
          <span className="flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            {showFilters ? "Hide" : "Show"}
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                showFilters ? "rotate-180" : ""
              }`}
            />
          </span>
        </Button>

        <section
          id="discovery-filters"
          className={`${showFilters ? "grid" : "hidden"} gap-2.5 rounded-2xl border bg-white p-4 shadow-sm dark:bg-slate-900 sm:grid sm:grid-cols-4 lg:grid-cols-7`}
        >
          <select
            aria-label="Filter by event type"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="rounded-md border bg-white px-2.5 py-2 text-xs font-medium dark:bg-slate-950"
          >
            <option value="all">All Types</option>
            <option value="tournament">Tournament</option>
            <option value="league">League</option>
            <option value="drop_in">Drop-in</option>
          </select>

          <select
            aria-label="Filter by surface"
            value={surface}
            onChange={(e) => setSurface(e.target.value)}
            className="rounded-md border bg-white px-2.5 py-2 text-xs font-medium dark:bg-slate-950"
          >
            <option value="all">All Surfaces</option>
            <option value="indoor">Indoor</option>
            <option value="beach">Beach</option>
            <option value="grass">Grass</option>
          </select>

          <select
            aria-label="Filter by format"
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="rounded-md border bg-white px-2.5 py-2 text-xs font-medium dark:bg-slate-950"
          >
            <option value="all">All Formats</option>
            <option value="coed">Co-Ed</option>
            <option value="mens">Men&apos;s</option>
            <option value="womens">Women&apos;s</option>
            <option value="reverse_coed">Reverse Co-Ed</option>
          </select>

          <select
            aria-label="Filter by skill level"
            value={skillTier}
            onChange={(e) => setSkillTier(e.target.value)}
            className="rounded-md border bg-white px-2.5 py-2 text-xs font-medium dark:bg-slate-950"
          >
            <option value="all">All Skill Levels</option>
            <option value="competitive">Competitive (A / AA / Open)</option>
            <option value="intermediate">Intermediate (B / Int)</option>
            <option value="recreational">Recreational</option>
          </select>

          <select
            aria-label="Filter by registration status"
            value={registrationStatus}
            onChange={(e) => setRegistrationStatus(e.target.value)}
            className="rounded-md border bg-white px-2.5 py-2 text-xs font-medium dark:bg-slate-950"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="upcoming">Opening Soon</option>
            <option value="waitlist">Waitlist</option>
            <option value="sold_out">Sold Out</option>
          </select>

          <input
            type="search"
            aria-label="Filter by organizer"
            value={organizer}
            onChange={(e) => setOrganizer(e.target.value)}
            placeholder="Organizer..."
            className="rounded-md border bg-white px-2.5 py-2 text-xs dark:bg-slate-950"
          />

          <input
            type="date"
            aria-label="Filter by date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-md border bg-white px-2.5 py-2 text-xs dark:bg-slate-950"
          />
        </section>

        {viewMode === "list" && (
          <section className="space-y-4">
            {filteredEvents.length === 0 ? (
              <div className="rounded-2xl border bg-white p-8 text-center text-sm text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                No events match your filters.
              </div>
            ) : (
              filteredEvents.map((event) => (
                <article
                  key={event.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border bg-white p-5 shadow-sm dark:bg-slate-900 sm:flex-row sm:items-start"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${surfaceBadgeClasses[event.surface]}`}
                      >
                        {event.surface}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClasses[event.registrationStatus]}`}
                      >
                        {statusLabels[event.registrationStatus]}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {event.eventType.replace("_", "-")}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                        {event.title}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        {event.venue.name}
                        {event.organizerName ? ` · ${event.organizerName}` : ""}
                      </p>
                    </div>

                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {event.startDate}
                      {event.endDate !== event.startDate
                        ? ` – ${event.endDate}`
                        : ""}
                      {event.dayOfWeek ? ` (${event.dayOfWeek})` : ""}
                      {event.startTime
                        ? ` · ${event.startTime}${event.endTime ? `–${event.endTime}` : ""}`
                        : ""}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {event.divisions.map((division) => (
                        <span
                          key={division.id}
                          className="rounded-md border bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          {division.displayLabel}
                          {division.price !== null ? ` · $${division.price}` : ""}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                    {event.registrationUrl &&
                      isSafeHttpUrl(event.registrationUrl) && (
                      <a
                        href={event.registrationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                      >
                        Register
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <a
                      href={`/api/events/${event.id}/ics`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      Add to Calendar
                    </a>
                  </div>
                </article>
              ))
            )}
          </section>
        )}

        {viewMode === "calendar" && <CalendarView events={filteredEvents} />}

        {viewMode === "map" && <VenueMap events={filteredEvents} />}
      </main>
    </div>
  );
}
