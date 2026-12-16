import { z } from "zod";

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
  displayLabel: z.string().trim().min(1, "Division label is required"),
  teamSize: teamSizeSchema,
  format: formatSchema,
  price: z.coerce.number().nonnegative().nullable(),
  priceUnit: priceUnitSchema.nullable(),
});

export const eventInputSchema = z.object({
  title: z.string().trim().nullable(),
  description: z.string().trim().nullable(),
  organizerName: z.string().trim().nullable(),
  eventType: eventTypeSchema,
  surface: surfaceSchema,
  registrationStatus: registrationStatusSchema,
  registrationUrl: z.string().trim().url("Must be a valid URL").nullable(),
  registrationOpensAt: z.string().nullable(),
  registrationDeadline: z.string().nullable(),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  startTime: z.string().trim().nullable(),
  endTime: z.string().trim().nullable(),
  dayOfWeek: z.string().trim().nullable(),
  posterUrl: z.string().trim().url("Must be a valid URL").nullable(),
  venueId: z.string().min(1, "Venue is required"),
  divisions: z
    .array(divisionInputSchema)
    .min(1, "At least one division is required"),
});

export type EventInput = z.infer<typeof eventInputSchema>;
export type DivisionInput = z.infer<typeof divisionInputSchema>;

export const submissionInputSchema = z
  .object({
    title: z.string().trim().min(1, "Event title is required"),
    organizerName: z.string().trim().nullable(),
    contactEmail: z.string().trim().email("Must be a valid email").nullable(),
    eventType: eventTypeSchema,
    surface: surfaceSchema,
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().nullable(),
    registrationUrl: z.string().trim().url("Must be a valid URL").nullable(),
    posterUrl: z.string().trim().url("Must be a valid URL").nullable(),
    venueId: z.string().nullable(),
    unverifiedVenueRaw: z.string().trim().nullable(),
  })
  .refine(
    (data) => Boolean(data.venueId) || Boolean(data.unverifiedVenueRaw),
    {
      message: "Please select a venue or enter a custom venue name",
      path: ["venueId"],
    }
  );

export type SubmissionInput = z.infer<typeof submissionInputSchema>;
