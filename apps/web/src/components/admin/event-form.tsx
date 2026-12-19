"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PosterDropzone } from "@/components/shared/poster-dropzone";
import {
  matchVenueId,
  type ExtractedPosterEvent,
} from "@/lib/poster-extraction";
import {
  DIVISION_LABEL_OPTIONS,
  type DivisionInput,
  type EventInput,
} from "@/lib/schemas";

export interface VenueOption {
  id: string;
  name: string;
  neighborhood: string | null;
}

interface EventFormProps {
  venues: VenueOption[];
  initialData?: Partial<EventInput>;
  submitLabel: string;
  onSubmit: (data: EventInput) => Promise<void>;
  onCancel?: () => void;
}

const emptyDivision: DivisionInput = {
  displayLabel: "Intermediate",
  teamSize: "sixes",
  format: "coed",
  price: null,
  priceUnit: "per_team",
};

export function EventForm({
  venues,
  initialData,
  submitLabel,
  onSubmit,
  onCancel,
}: EventFormProps) {
  const [title, setTitle] = useState(initialData?.title ?? "");
  const [organizerName, setOrganizerName] = useState(
    initialData?.organizerName ?? ""
  );
  const [description, setDescription] = useState(
    initialData?.description ?? ""
  );
  const [eventType, setEventType] = useState<EventInput["eventType"]>(
    initialData?.eventType ?? "tournament"
  );
  const [surface, setSurface] = useState<EventInput["surface"]>(
    initialData?.surface ?? "indoor"
  );
  const [venueId, setVenueId] = useState(
    initialData?.venueId ?? venues[0]?.id ?? ""
  );
  const [startDate, setStartDate] = useState(initialData?.startDate ?? "");
  const [endDate, setEndDate] = useState(initialData?.endDate ?? "");
  const [startTime, setStartTime] = useState(initialData?.startTime ?? "");
  const [endTime, setEndTime] = useState(initialData?.endTime ?? "");
  const [dayOfWeek, setDayOfWeek] = useState(initialData?.dayOfWeek ?? "");
  const [registrationStatus, setRegistrationStatus] = useState<
    EventInput["registrationStatus"]
  >(initialData?.registrationStatus ?? "open");
  const [registrationUrl, setRegistrationUrl] = useState(
    initialData?.registrationUrl ?? ""
  );
  const [registrationOpensAt, setRegistrationOpensAt] = useState(
    initialData?.registrationOpensAt ?? ""
  );
  const [registrationDeadline, setRegistrationDeadline] = useState(
    initialData?.registrationDeadline ?? ""
  );
  const [posterUrl, setPosterUrl] = useState(initialData?.posterUrl ?? "");
  const [divisions, setDivisions] = useState<DivisionInput[]>(
    initialData?.divisions?.length ? initialData.divisions : [{ ...emptyDivision }]
  );
  const [extractedEvents, setExtractedEvents] = useState<ExtractedPosterEvent[]>([]);
  const [extractedIndex, setExtractedIndex] = useState(0);
  const [venueNotice, setVenueNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateDivision(
    index: number,
    patch: Partial<DivisionInput>
  ) {
    setDivisions((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) {
          return item;
        }
        const next = { ...item, ...patch };
        if (patch.displayLabel !== undefined) {
          next.skillScore = undefined;
        }
        return next;
      })
    );
  }

  function applyExtractedEvent(event: ExtractedPosterEvent) {
    setTitle(event.title ?? "");
    setOrganizerName(event.organizer_name ?? "");
    setDescription(event.description ?? "");
    if (event.event_type) {
      setEventType(event.event_type);
    }
    if (event.surface) {
      setSurface(event.surface);
    }
    setStartDate(event.start_date ?? "");
    setEndDate(event.end_date ?? event.start_date ?? "");
    setStartTime(event.start_time ?? "");
    setEndTime(event.end_time ?? "");
    setDayOfWeek(event.day_of_week ?? "");
    setRegistrationUrl(event.registration_url ?? "");
    setRegistrationOpensAt(event.registration_opens_at ?? "");
    setRegistrationDeadline(event.registration_deadline ?? "");
    const matchedVenueId = matchVenueId(event.venue_name, venues);
    if (matchedVenueId) {
      setVenueId(matchedVenueId);
      setVenueNotice(null);
    } else if (event.venue_name) {
      setVenueNotice(
        `No listed venue matched "${event.venue_name}". Pick the venue below.`
      );
    } else {
      setVenueNotice(null);
    }
    const mappedDivisions: DivisionInput[] = event.divisions.map((division) => ({
      displayLabel: division.display_label,
      teamSize: division.team_size ?? "other",
      format: division.format ?? "other",
      price: division.price,
      priceUnit: division.price_unit,
      skillScore: Math.round(division.skill_score),
    }));
    if (mappedDivisions.length > 0) {
      setDivisions(mappedDivisions);
    }
  }

  function handleExtracted(events: ExtractedPosterEvent[]) {
    setExtractedEvents(events);
    setExtractedIndex(0);
    applyExtractedEvent(events[0]);
  }

  function getDivisionParts(label: string) {
    const trimmed = label.trim();
    const modifier = trimmed.endsWith("+")
      ? "+"
      : trimmed.endsWith("-")
        ? "-"
        : "";
    const base = modifier ? trimmed.slice(0, -1) : trimmed;
    const isPreset = DIVISION_LABEL_OPTIONS.some(
      (option) => option !== "Custom" && option === base
    );
    return {
      selected: isPreset ? base : "Custom",
      modifier,
      customText: isPreset ? "" : label,
    };
  }

  function addDivision() {
    setDivisions((prev) => [...prev, { ...emptyDivision }]);
  }

  function removeDivision(index: number) {
    setDivisions((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit({
        title: title.trim() || null,
        organizerName: organizerName.trim() || null,
        description: description.trim() || null,
        eventType,
        surface,
        venueId,
        startDate,
        endDate: endDate || startDate,
        startTime: startTime.trim() || null,
        endTime: endTime.trim() || null,
        dayOfWeek: dayOfWeek.trim() || null,
        registrationStatus,
        registrationUrl: registrationUrl.trim() || null,
        registrationOpensAt: registrationOpensAt || null,
        registrationDeadline: registrationDeadline || null,
        posterUrl: posterUrl.trim() || null,
        divisions: divisions.map((division) => ({
          ...division,
          skillScore: division.skillScore ?? null,
        })),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save event");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <PosterDropzone onExtracted={handleExtracted} />

      {extractedEvents.length > 1 && (
        <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm dark:border-sky-800 dark:bg-sky-950">
          <p className="font-medium text-sky-900 dark:text-sky-100">
            Poster contains {extractedEvents.length} events. Pick one to fill
            this form:
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {extractedEvents.map((event, index) => (
              <button
                key={index}
                type="button"
                onClick={() => {
                  setExtractedIndex(index);
                  applyExtractedEvent(event);
                }}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                  index === extractedIndex
                    ? "border-sky-500 bg-sky-600 text-white"
                    : "border-sky-200 bg-white text-sky-900 hover:bg-sky-100 dark:border-sky-700 dark:bg-slate-900 dark:text-sky-100 dark:hover:bg-slate-800"
                }`}
              >
                {index + 1}. {event.title ?? "Untitled"}
                {event.start_date ? ` · ${event.start_date}` : ""}
                {event.venue_name ? ` · ${event.venue_name}` : ""}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-sky-800 dark:text-sky-300">
            Save this event, then drop the poster again to create the next one.
          </p>
        </div>
      )}

      {venueNotice && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
          {venueNotice}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Event Title</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Optional — auto-generated if blank"
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Organizer Name</span>
          <input
            value={organizerName}
            onChange={(e) => setOrganizerName(e.target.value)}
            placeholder="e.g. Volleyball BC"
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Event Type *</span>
          <select
            value={eventType}
            onChange={(e) =>
              setEventType(e.target.value as EventInput["eventType"])
            }
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          >
            <option value="tournament">Tournament</option>
            <option value="league">League</option>
            <option value="drop_in">Drop-in</option>
          </select>
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Surface *</span>
          <select
            value={surface}
            onChange={(e) =>
              setSurface(e.target.value as EventInput["surface"])
            }
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          >
            <option value="indoor">Indoor</option>
            <option value="beach">Beach</option>
            <option value="grass">Grass</option>
          </select>
        </label>

        <label className="space-y-1.5 text-sm sm:col-span-2">
          <span className="font-medium">Canonical Venue *</span>
          <select
            required
            value={venueId}
            onChange={(e) => setVenueId(e.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          >
            <option value="" disabled>
              Select a canonical venue...
            </option>
            {venues.map((venue) => (
              <option key={venue.id} value={venue.id}>
                {venue.name}
                {venue.neighborhood ? ` (${venue.neighborhood})` : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Start Date *</span>
          <input
            required
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">End Date *</span>
          <input
            required
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Start Time</span>
          <input
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            placeholder="e.g. 09:00"
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">End Time</span>
          <input
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            placeholder="e.g. 17:00"
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Day of Week (Leagues)</span>
          <input
            value={dayOfWeek}
            onChange={(e) => setDayOfWeek(e.target.value)}
            placeholder="e.g. Tuesdays"
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Registration Status *</span>
          <select
            value={registrationStatus}
            onChange={(e) =>
              setRegistrationStatus(
                e.target.value as EventInput["registrationStatus"]
              )
            }
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          >
            <option value="upcoming">Opening Soon</option>
            <option value="open">Open</option>
            <option value="waitlist">Waitlist</option>
            <option value="sold_out">Sold Out</option>
          </select>
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Registration URL</span>
          <input
            type="url"
            value={registrationUrl}
            onChange={(e) => setRegistrationUrl(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Poster URL</span>
          <input
            type="url"
            value={posterUrl}
            onChange={(e) => setPosterUrl(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Registration Opens At</span>
          <input
            type="date"
            value={registrationOpensAt}
            onChange={(e) => setRegistrationOpensAt(e.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Registration Deadline</span>
          <input
            type="date"
            value={registrationDeadline}
            onChange={(e) => setRegistrationDeadline(e.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1.5 text-sm sm:col-span-2">
          <span className="font-medium">Description</span>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>
      </div>

      <div className="space-y-3 rounded-xl border bg-muted/30 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Divisions *</h3>
          <Button type="button" variant="outline" size="sm" onClick={addDivision}>
            <Plus className="mr-1 h-4 w-4" />
            Add Division
          </Button>
        </div>

        <div className="space-y-3">
          {divisions.map((division, index) => {
            const parts = getDivisionParts(division.displayLabel);
            return (
              <div
                key={index}
                className="grid items-start gap-3 rounded-lg border bg-background p-3 sm:grid-cols-5"
              >
                <div className="space-y-1 text-xs sm:col-span-2">
                  <span className="font-medium">Division *</span>
                  <div className="flex gap-1.5">
                    <select
                      required
                      value={parts.selected}
                      onChange={(e) => {
                        const next = e.target.value;
                        if (next === "Custom") {
                          updateDivision(index, { displayLabel: "" });
                        } else {
                          updateDivision(index, {
                            displayLabel: `${next}${parts.modifier}`,
                          });
                        }
                      }}
                      className="w-full rounded-md border px-2.5 py-1.5 text-sm"
                    >
                      {DIVISION_LABEL_OPTIONS.map((label) => (
                        <option key={label} value={label}>
                          {label}
                        </option>
                      ))}
                    </select>
                    {parts.selected !== "Custom" && (
                      <div className="flex shrink-0 overflow-hidden rounded-md border">
                        <button
                          type="button"
                          onClick={() =>
                            updateDivision(index, {
                              displayLabel:
                                parts.modifier === "-"
                                  ? parts.selected
                                  : `${parts.selected}-`,
                            })
                          }
                          className={`px-2.5 py-1.5 text-sm font-medium ${
                            parts.modifier === "-"
                              ? "bg-primary text-primary-foreground"
                              : "bg-background hover:bg-muted"
                          }`}
                          aria-label="Minus modifier"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateDivision(index, {
                              displayLabel:
                                parts.modifier === "+"
                                  ? parts.selected
                                  : `${parts.selected}+`,
                            })
                          }
                          className={`border-l px-2.5 py-1.5 text-sm font-medium ${
                            parts.modifier === "+"
                              ? "bg-primary text-primary-foreground"
                              : "bg-background hover:bg-muted"
                          }`}
                          aria-label="Plus modifier"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                  {parts.selected === "Custom" && (
                    <input
                      required
                      value={parts.customText}
                      onChange={(e) =>
                        updateDivision(index, { displayLabel: e.target.value })
                      }
                      placeholder="Enter custom division"
                      className="mt-1.5 w-full rounded-md border px-2.5 py-1.5 text-sm"
                    />
                  )}
                </div>

              <label className="space-y-1 text-xs">
                <span className="font-medium">Team Size</span>
                <select
                  value={division.teamSize}
                  onChange={(e) =>
                    updateDivision(index, {
                      teamSize: e.target.value as DivisionInput["teamSize"],
                    })
                  }
                  className="w-full rounded-md border px-2.5 py-1.5 text-sm"
                >
                  <option value="sixes">6s</option>
                  <option value="fours">4s</option>
                  <option value="twos">2s</option>
                  <option value="other">Other</option>
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-medium">Format</span>
                <select
                  value={division.format}
                  onChange={(e) =>
                    updateDivision(index, {
                      format: e.target.value as DivisionInput["format"],
                    })
                  }
                  className="w-full rounded-md border px-2.5 py-1.5 text-sm"
                >
                  <option value="coed">Co-Ed</option>
                  <option value="mens">Men&apos;s</option>
                  <option value="womens">Women&apos;s</option>
                  <option value="reverse_coed">Reverse Co-Ed</option>
                  <option value="other">Other</option>
                </select>
              </label>

              <div className="flex items-end gap-2">
                <label className="w-full space-y-1 text-xs">
                  <span className="font-medium">Price ($)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={division.price ?? ""}
                    onChange={(e) =>
                      updateDivision(index, {
                        price: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    placeholder="Optional"
                    className="w-full rounded-md border px-2.5 py-1.5 text-sm"
                  />
                </label>
                {divisions.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeDivision(index)}
                    aria-label="Remove division"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end gap-3">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
