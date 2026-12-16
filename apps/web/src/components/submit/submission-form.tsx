"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { submitEventAction } from "@/app/submit/actions";
import { Button } from "@/components/ui/button";
import type { VenueOption } from "@/components/admin/event-form";
import type { SubmissionInput } from "@/lib/schemas";

interface SubmissionFormProps {
  venues: VenueOption[];
}

export function SubmissionForm({ venues }: SubmissionFormProps) {
  const [title, setTitle] = useState("");
  const [organizerName, setOrganizerName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [eventType, setEventType] =
    useState<SubmissionInput["eventType"]>("tournament");
  const [surface, setSurface] = useState<SubmissionInput["surface"]>("indoor");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [registrationUrl, setRegistrationUrl] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
  const [venueSearch, setVenueSearch] = useState("");
  const [venueSelection, setVenueSelection] = useState(venues[0]?.id ?? "other");
  const [unverifiedVenueRaw, setUnverifiedVenueRaw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const filteredVenues = useMemo(() => {
    const query = venueSearch.trim().toLowerCase();
    if (!query) {
      return venues;
    }
    return venues.filter(
      (venue) =>
        venue.name.toLowerCase().includes(query) ||
        (venue.neighborhood?.toLowerCase().includes(query) ?? false)
    );
  }, [venues, venueSearch]);

  function handleVenueSearchChange(nextSearch: string) {
    setVenueSearch(nextSearch);
    const query = nextSearch.trim().toLowerCase();
    const matches = query
      ? venues.filter(
          (venue) =>
            venue.name.toLowerCase().includes(query) ||
            (venue.neighborhood?.toLowerCase().includes(query) ?? false)
        )
      : venues;
    if (
      venueSelection !== "other" &&
      !matches.some((venue) => venue.id === venueSelection)
    ) {
      setVenueSelection(matches[0]?.id ?? "");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const isOther = venueSelection === "other";
    if (!isOther && !venueSelection) {
      setError("Please select a venue or choose Other");
      return;
    }
    setIsSubmitting(true);
    try {
      await submitEventAction({
        title,
        organizerName: organizerName.trim() || null,
        contactEmail: contactEmail.trim() || null,
        eventType,
        surface,
        startDate,
        endDate: endDate || null,
        registrationUrl: registrationUrl.trim() || null,
        posterUrl: posterUrl.trim() || null,
        venueId: isOther ? null : venueSelection,
        unverifiedVenueRaw: isOther ? unverifiedVenueRaw.trim() || null : null,
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit event"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="space-y-4 rounded-2xl border bg-card p-6 text-center shadow-sm sm:p-8">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <h2 className="text-xl font-bold">Submission Received</h2>
        <p className="text-sm text-muted-foreground">
          Thanks for submitting! Your event is in the review queue and will
          appear on vballHub once approved.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setTitle("");
              setStartDate("");
              setEndDate("");
              setRegistrationUrl("");
              setPosterUrl("");
              setVenueSearch("");
              setVenueSelection(venues[0]?.id ?? "other");
              setUnverifiedVenueRaw("");
              setSubmitted(false);
            }}
          >
            Submit Another Event
          </Button>
          <Link
            href="/"
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Back to Events
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border bg-card p-5 shadow-sm sm:p-6"
    >
      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm sm:col-span-2">
          <span className="font-medium">Event Title *</span>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. MVSW Boxing Day Co-Ed 6s"
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Organizer Name</span>
          <input
            value={organizerName}
            onChange={(e) => setOrganizerName(e.target.value)}
            placeholder="e.g. TFC Volleyball"
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Contact Email</span>
          <input
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="organizer@example.com"
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium">Event Type *</span>
          <select
            value={eventType}
            onChange={(e) =>
              setEventType(e.target.value as SubmissionInput["eventType"])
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
              setSurface(e.target.value as SubmissionInput["surface"])
            }
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          >
            <option value="indoor">Indoor</option>
            <option value="beach">Beach</option>
            <option value="grass">Grass</option>
          </select>
        </label>

        <div className="space-y-2 text-sm sm:col-span-2">
          <span className="font-medium">Venue *</span>
          <input
            type="search"
            value={venueSearch}
            onChange={(e) => handleVenueSearchChange(e.target.value)}
            placeholder="Search Vancouver venues..."
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
          <select
            required
            value={venueSelection}
            onChange={(e) => setVenueSelection(e.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          >
            {filteredVenues.length === 0 && (
              <option value="" disabled>
                No matching venues — select Other
              </option>
            )}
            {filteredVenues.map((venue) => (
              <option key={venue.id} value={venue.id}>
                {venue.name}
                {venue.neighborhood ? ` (${venue.neighborhood})` : ""}
              </option>
            ))}
            <option value="other">Other (not listed)</option>
          </select>
          {venueSelection === "other" && (
            <input
              required
              value={unverifiedVenueRaw}
              onChange={(e) => setUnverifiedVenueRaw(e.target.value)}
              placeholder="Enter venue name & address"
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          )}
        </div>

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
          <span className="font-medium">End Date</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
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
          <span className="font-medium">Poster Image URL</span>
          <input
            type="url"
            value={posterUrl}
            onChange={(e) => setPosterUrl(e.target.value)}
            placeholder="https://..."
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>
      </div>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? "Submitting..." : "Submit Event for Review"}
      </Button>
    </form>
  );
}
