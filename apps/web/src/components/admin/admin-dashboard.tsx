"use client";

import { useState, useTransition } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  approveSubmissionAction,
  createEventAction,
  deleteEventAction,
  rejectSubmissionAction,
  updateEventAction,
  updateRegistrationStatusAction,
} from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { EventForm, type VenueOption } from "@/components/admin/event-form";
import type { DivisionInput, EventInput } from "@/lib/schemas";

export interface PendingSubmissionItem {
  id: string;
  title: string;
  organizerName: string | null;
  contactEmail: string | null;
  eventType: EventInput["eventType"] | null;
  surface: EventInput["surface"] | null;
  startDate: string | null;
  endDate: string | null;
  registrationUrl: string | null;
  posterUrl: string | null;
  venueId: string | null;
  venueName: string | null;
  unverifiedVenueRaw: string | null;
  createdAt: string;
}

export interface PublishedEventItem {
  id: string;
  title: string;
  description: string | null;
  organizerName: string | null;
  eventType: EventInput["eventType"];
  surface: EventInput["surface"];
  registrationStatus: EventInput["registrationStatus"];
  registrationUrl: string | null;
  registrationOpensAt: string | null;
  registrationDeadline: string | null;
  startDate: string;
  endDate: string;
  startTime: string | null;
  endTime: string | null;
  dayOfWeek: string | null;
  posterUrl: string | null;
  venueId: string;
  venueName: string;
  divisions: DivisionInput[];
}

interface AdminDashboardProps {
  pendingSubmissions: PendingSubmissionItem[];
  publishedEvents: PublishedEventItem[];
  venues: VenueOption[];
}

const statusBadgeClasses: Record<EventInput["registrationStatus"], string> = {
  open: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800",
  upcoming:
    "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950 dark:text-sky-200 dark:border-sky-800",
  waitlist:
    "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-200 dark:border-yellow-800",
  sold_out:
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

export function AdminDashboard({
  pendingSubmissions,
  publishedEvents,
  venues,
}: AdminDashboardProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [reviewingSubmission, setReviewingSubmission] =
    useState<PendingSubmissionItem | null>(null);
  const [editingEvent, setEditingEvent] = useState<PublishedEventItem | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  function handleReject(submissionId: string) {
    startTransition(async () => {
      await rejectSubmissionAction(submissionId);
    });
  }

  function handleStatusChange(eventId: string, nextStatus: string) {
    startTransition(async () => {
      await updateRegistrationStatusAction(eventId, nextStatus);
    });
  }

  function handleDeleteEvent(eventId: string) {
    startTransition(async () => {
      await deleteEventAction(eventId);
    });
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button onClick={() => setShowCreateForm((prev) => !prev)}>
          <Plus className="mr-1.5 h-4 w-4" />
          {showCreateForm ? "Close Create Form" : "Create Event"}
        </Button>
      </div>

      {showCreateForm && (
        <section className="rounded-2xl border bg-card p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold">Create Published Event</h2>
          <EventForm
            venues={venues}
            submitLabel="Publish Event"
            onSubmit={async (data) => {
              await createEventAction(data);
              setShowCreateForm(false);
            }}
            onCancel={() => setShowCreateForm(false)}
          />
        </section>
      )}

      {reviewingSubmission && (
        <section className="rounded-2xl border border-amber-300 bg-card p-6 shadow-sm dark:border-amber-800">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">
                Review &amp; Approve: {reviewingSubmission.title}
              </h2>
              {reviewingSubmission.unverifiedVenueRaw && (
                <p className="text-sm text-amber-700 dark:text-amber-300">
                  Submitted venue text: &ldquo;
                  {reviewingSubmission.unverifiedVenueRaw}&rdquo;
                </p>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setReviewingSubmission(null)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <EventForm
            key={reviewingSubmission.id}
            venues={venues}
            initialData={{
              title: reviewingSubmission.title,
              organizerName: reviewingSubmission.organizerName,
              eventType: reviewingSubmission.eventType ?? "tournament",
              surface: reviewingSubmission.surface ?? "indoor",
              venueId: reviewingSubmission.venueId ?? "",
              startDate: reviewingSubmission.startDate ?? "",
              endDate:
                reviewingSubmission.endDate ??
                reviewingSubmission.startDate ??
                "",
              registrationUrl: reviewingSubmission.registrationUrl,
              posterUrl: reviewingSubmission.posterUrl,
            }}
            submitLabel="Approve & Publish"
            onSubmit={async (data) => {
              await approveSubmissionAction(reviewingSubmission.id, data);
              setReviewingSubmission(null);
            }}
            onCancel={() => setReviewingSubmission(null)}
          />
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">
          Pending Submissions ({pendingSubmissions.length})
        </h2>
        {pendingSubmissions.length === 0 ? (
          <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
            No pending submissions in the queue.
          </p>
        ) : (
          <div className="space-y-3">
            {pendingSubmissions.map((submission) => (
              <div
                key={submission.id}
                className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <p className="font-semibold">{submission.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {submission.organizerName ?? "Unknown organizer"} &middot;{" "}
                    {submission.venueName ??
                      submission.unverifiedVenueRaw ??
                      "No venue"}
                    {submission.startDate ? ` · ${submission.startDate}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() => setReviewingSubmission(submission)}
                  >
                    <Check className="mr-1 h-4 w-4" />
                    Edit &amp; Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => handleReject(submission.id)}
                  >
                    <X className="mr-1 h-4 w-4" />
                    Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {editingEvent && (
        <section className="rounded-2xl border border-sky-300 bg-card p-6 shadow-sm dark:border-sky-800">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              Edit Event: {editingEvent.title}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setEditingEvent(null)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <EventForm
            key={editingEvent.id}
            venues={venues}
            initialData={{
              title: editingEvent.title,
              description: editingEvent.description,
              organizerName: editingEvent.organizerName,
              eventType: editingEvent.eventType,
              surface: editingEvent.surface,
              venueId: editingEvent.venueId,
              startDate: editingEvent.startDate,
              endDate: editingEvent.endDate,
              startTime: editingEvent.startTime,
              endTime: editingEvent.endTime,
              dayOfWeek: editingEvent.dayOfWeek,
              registrationStatus: editingEvent.registrationStatus,
              registrationUrl: editingEvent.registrationUrl,
              registrationOpensAt: editingEvent.registrationOpensAt,
              registrationDeadline: editingEvent.registrationDeadline,
              posterUrl: editingEvent.posterUrl,
              divisions: editingEvent.divisions,
            }}
            submitLabel="Save Changes"
            onSubmit={async (data) => {
              await updateEventAction(editingEvent.id, data);
              setEditingEvent(null);
            }}
            onCancel={() => setEditingEvent(null)}
          />
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">
          Published Events ({publishedEvents.length})
        </h2>
        {publishedEvents.length === 0 ? (
          <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
            No published events yet.
          </p>
        ) : (
          <div className="space-y-3">
            {publishedEvents.map((event) => (
              <div
                key={event.id}
                className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{event.title}</p>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeClasses[event.registrationStatus]}`}
                    >
                      {event.registrationStatus.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {event.venueName} &middot; {event.startDate} &middot;{" "}
                    {event.divisions.length} division
                    {event.divisions.length === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Registration status for ${event.title}`}
                    disabled={isPending}
                    value={event.registrationStatus}
                    onChange={(e) => handleStatusChange(event.id, e.target.value)}
                    className="rounded-md border bg-background px-3 py-1.5 text-sm"
                  >
                    <option value="upcoming">Opening Soon</option>
                    <option value="open">Open</option>
                    <option value="waitlist">Waitlist</option>
                    <option value="sold_out">Sold Out</option>
                  </select>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => setEditingEvent(event)}
                  >
                    <Pencil className="mr-1 h-4 w-4" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => handleDeleteEvent(event.id)}
                  >
                    <Trash2 className="mr-1 h-4 w-4 text-destructive" />
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
