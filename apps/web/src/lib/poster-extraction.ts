import { z } from "zod";

const extractedEventTypeSchema = z.enum(["tournament", "league", "drop_in"]);
const extractedSurfaceSchema = z.enum(["indoor", "beach", "grass"]);
const extractedTeamSizeSchema = z.enum(["sixes", "fours", "twos", "other"]);
const extractedFormatSchema = z.enum([
  "coed",
  "mens",
  "womens",
  "reverse_coed",
  "other",
]);
const extractedPriceUnitSchema = z.enum(["per_team", "per_player"]);

const extractedDivisionSchema = z.object({
  display_label: z.string().min(1),
  skill_score: z.number(),
  team_size: extractedTeamSizeSchema.nullable(),
  format: extractedFormatSchema.nullable(),
  price: z.number().nullable(),
  price_unit: extractedPriceUnitSchema.nullable(),
});

const extractedEventSchema = z.object({
  title: z.string().nullable(),
  description: z.string().nullable(),
  organizer_name: z.string().nullable(),
  event_type: extractedEventTypeSchema.nullable(),
  surface: extractedSurfaceSchema.nullable(),
  start_date: z.string().nullable(),
  end_date: z.string().nullable(),
  start_time: z.string().nullable(),
  end_time: z.string().nullable(),
  day_of_week: z.string().nullable(),
  registration_url: z.string().nullable(),
  registration_opens_at: z.string().nullable(),
  registration_deadline: z.string().nullable(),
  venue_name: z.string().nullable(),
  divisions: z.array(extractedDivisionSchema),
});

const posterExtractionSchema = z.object({
  events: z.array(extractedEventSchema),
});

export type ExtractedPosterEvent = z.infer<typeof extractedEventSchema>;

const DEFAULT_INGEST_URL = "http://localhost:8000";

function getIngestUrl(): string {
  return (process.env.NEXT_PUBLIC_INGEST_URL || DEFAULT_INGEST_URL).replace(
    /\/+$/,
    ""
  );
}

export async function extractPoster(
  images: File[],
  caption: string
): Promise<ExtractedPosterEvent[]> {
  const body = new FormData();
  for (const image of images) {
    body.append("images", image);
  }
  const trimmedCaption = caption.trim();
  if (trimmedCaption) {
    body.append("caption", trimmedCaption);
  }

  let response: Response;
  try {
    response = await fetch(`${getIngestUrl()}/extract/poster`, {
      method: "POST",
      body,
    });
  } catch {
    throw new Error(
      "Could not reach the poster service. Check that the ingest server is running."
    );
  }

  if (!response.ok) {
    let detail = "";
    try {
      const payload = (await response.json()) as { detail?: unknown };
      if (typeof payload.detail === "string") {
        detail = payload.detail;
      }
    } catch {
      detail = "";
    }
    throw new Error(detail || `Poster extraction failed (${response.status})`);
  }

  const parsed = posterExtractionSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("The poster service returned an unexpected response.");
  }
  return parsed.data.events;
}

function normalizeVenueName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function matchVenueId(
  venueName: string | null,
  venues: { id: string; name: string }[]
): string | null {
  if (!venueName) {
    return null;
  }
  const target = normalizeVenueName(venueName);
  if (!target) {
    return null;
  }
  const exact = venues.find(
    (venue) => normalizeVenueName(venue.name) === target
  );
  if (exact) {
    return exact.id;
  }
  const partial = venues.find((venue) => {
    const candidate = normalizeVenueName(venue.name);
    return (
      candidate.length >= 4 &&
      target.length >= 4 &&
      (candidate.includes(target) || target.includes(candidate))
    );
  });
  return partial?.id ?? null;
}
