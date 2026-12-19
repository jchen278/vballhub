import { z } from "zod";

export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const safeUrlSchema = z
  .string()
  .trim()
  .max(2048, "URL must be at most 2048 characters")
  .url("Must be a valid URL")
  .refine(isSafeHttpUrl, "URL must use http:// or https://");

const EXPIRING_CDN_MESSAGE =
  "Do not use expiring social media CDN links (Instagram/Facebook). Upload the image or use a permanent URL.";

function isExpiringSocialCdnUrl(value: string): boolean {
  let hostname: string;
  try {
    hostname = new URL(value).hostname.toLowerCase();
  } catch {
    return false;
  }
  return (
    hostname === "cdninstagram.com" ||
    hostname.endsWith(".cdninstagram.com") ||
    hostname === "fbcdn.net" ||
    hostname.endsWith(".fbcdn.net") ||
    hostname.startsWith("scontent")
  );
}

const posterUrlSchema = safeUrlSchema
  .refine((value) => !isExpiringSocialCdnUrl(value), EXPIRING_CDN_MESSAGE)
  .nullable();

const isoDateSchema = z
  .string()
  .trim()
  .refine(isValidIsoDate, "Must be a valid YYYY-MM-DD date");

export const eventTypeSchema = z.enum(["tournament", "league", "drop_in"]);
export const surfaceSchema = z.enum(["indoor", "beach", "grass"]);
export const teamSizeSchema = z.enum(["sixes", "fours", "twos", "other"]);
export const formatSchema = z.enum([
  "coed",
  "mens",
  "womens",
  "reverse_coed",
  "other",
]);
export const priceUnitSchema = z.enum(["per_team", "per_player"]);
export const registrationStatusSchema = z.enum([
  "upcoming",
  "open",
  "waitlist",
  "sold_out",
]);

export const DIVISION_LABEL_OPTIONS = [
  "Open",
  "AAA",
  "AA",
  "A",
  "B",
  "Advanced",
  "Intermediate",
  "Recreational",
  "All levels",
  "Custom",
] as const;

const DIVISION_SKILL_SCORES: Record<string, number> = {
  Open: 95,
  AAA: 90,
  AA: 82,
  A: 72,
  Advanced: 75,
  B: 55,
  Intermediate: 45,
  "All levels": 50,
  Recreational: 25,
};

export function getSkillScoreForLabel(label: string): number {
  const trimmed = label.trim();
  const modifier = trimmed.endsWith("+") ? 5 : trimmed.endsWith("-") ? -5 : 0;
  const base = modifier !== 0 ? trimmed.slice(0, -1).trim() : trimmed;
  const baseScore = DIVISION_SKILL_SCORES[base] ?? 50;
  return Math.max(0, Math.min(100, baseScore + modifier));
}

export const divisionInputSchema = z.object({
  displayLabel: z
    .string()
    .trim()
    .min(1, "Division label is required")
    .max(80, "Division label must be at most 80 characters"),
  teamSize: teamSizeSchema,
  format: formatSchema,
  price: z.coerce.number().nonnegative().max(100000).nullable(),
  priceUnit: priceUnitSchema.nullable(),
  skillScore: z.number().int().min(0).max(100).nullable().optional(),
});

export const eventInputSchema = z
  .object({
    title: z.string().trim().max(160).nullable(),
    description: z.string().trim().max(5000).nullable(),
    organizerName: z.string().trim().max(120).nullable(),
    eventType: eventTypeSchema,
    surface: surfaceSchema,
    registrationStatus: registrationStatusSchema,
    registrationUrl: safeUrlSchema.nullable(),
    registrationOpensAt: isoDateSchema.nullable(),
    registrationDeadline: isoDateSchema.nullable(),
    startDate: isoDateSchema,
    endDate: isoDateSchema,
    startTime: z.string().trim().max(20).nullable(),
    endTime: z.string().trim().max(20).nullable(),
    dayOfWeek: z.string().trim().max(60).nullable(),
    posterUrl: posterUrlSchema,
    venueId: z.string().trim().min(1, "Venue is required").max(100),
    divisions: z
      .array(divisionInputSchema)
      .min(1, "At least one division is required")
      .max(30, "Maximum 30 divisions per event"),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must be on or after start date",
    path: ["endDate"],
  });

export type EventInput = z.infer<typeof eventInputSchema>;
export type DivisionInput = z.infer<typeof divisionInputSchema>;

export const submissionInputSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Event title is required")
      .max(160, "Event title must be at most 160 characters"),
    organizerName: z.string().trim().max(120).nullable(),
    contactEmail: z
      .string()
      .trim()
      .max(254)
      .email("Must be a valid email")
      .nullable(),
    eventType: eventTypeSchema,
    surface: surfaceSchema,
    startDate: isoDateSchema,
    endDate: isoDateSchema.nullable(),
    registrationUrl: safeUrlSchema.nullable(),
    posterUrl: posterUrlSchema,
    venueId: z.string().trim().min(1).max(100).nullable(),
    unverifiedVenueRaw: z.string().trim().max(200).nullable(),
  })
  .refine(
    (data) => Boolean(data.venueId) || Boolean(data.unverifiedVenueRaw),
    {
      message: "Please select a venue or enter a custom venue name",
      path: ["venueId"],
    }
  )
  .refine((data) => !data.endDate || data.endDate >= data.startDate, {
    message: "End date must be on or after start date",
    path: ["endDate"],
  });

export type SubmissionInput = z.infer<typeof submissionInputSchema>;
