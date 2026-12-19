import { describe, expect, it } from "vitest";
import {
  eventInputSchema,
  getSkillScoreForLabel,
  submissionInputSchema,
} from "@/lib/schemas";

const baseEventInput = {
  title: "Summer Coed Classic",
  description: null,
  organizerName: "Vancouver Volleyball Club",
  eventType: "tournament" as const,
  surface: "beach" as const,
  registrationStatus: "open" as const,
  registrationUrl: "https://example.com/register",
  registrationOpensAt: null,
  registrationDeadline: null,
  startDate: "2026-07-18",
  endDate: "2026-07-19",
  startTime: "09:00",
  endTime: null,
  dayOfWeek: null,
  posterUrl: null as string | null,
  venueId: "venue_1",
  divisions: [
    {
      displayLabel: "Co-Ed AA",
      teamSize: "sixes" as const,
      format: "coed" as const,
      price: 240,
      priceUnit: "per_team" as const,
    },
  ],
};

const baseSubmissionInput = {
  title: "Tuesday League",
  organizerName: null,
  contactEmail: "organizer@example.com",
  eventType: "league" as const,
  surface: "indoor" as const,
  startDate: "2026-09-01",
  endDate: "2026-10-20",
  registrationUrl: null,
  posterUrl: null as string | null,
  venueId: "venue_1",
  unverifiedVenueRaw: null,
};

describe("posterUrl validation", () => {
  it("rejects Instagram CDN URLs", () => {
    const result = eventInputSchema.safeParse({
      ...baseEventInput,
      posterUrl: "https://scontent.cdninstagram.com/v/t51.2885-15/poster.jpg",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("expiring social media CDN");
  });

  it("rejects bare cdninstagram.com and Facebook CDN hosts", () => {
    for (const posterUrl of [
      "https://cdninstagram.com/poster.jpg",
      "https://scontent.xx.fbcdn.net/v/poster.jpg",
      "https://fbcdn.net/poster.jpg",
      "https://scontent-yvr1-1.xx.fbcdn.net/poster.jpg",
    ]) {
      const result = eventInputSchema.safeParse({ ...baseEventInput, posterUrl });
      expect(result.success).toBe(false);
    }
  });

  it("rejects expiring CDN URLs in submissions too", () => {
    const result = submissionInputSchema.safeParse({
      ...baseSubmissionInput,
      posterUrl: "https://scontent.cdninstagram.com/v/poster.jpg",
    });
    expect(result.success).toBe(false);
  });

  it("accepts permanent poster URLs and null", () => {
    expect(
      eventInputSchema.safeParse({
        ...baseEventInput,
        posterUrl: "https://cdn.vballhub.ca/posters/classic.jpg",
      }).success
    ).toBe(true);
    expect(
      eventInputSchema.safeParse({ ...baseEventInput, posterUrl: null }).success
    ).toBe(true);
  });
});

describe("eventInputSchema", () => {
  it("accepts a valid event with optional skillScore left out", () => {
    const result = eventInputSchema.safeParse(baseEventInput);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.divisions[0].skillScore).toBeUndefined();
    }
  });

  it("rejects an end date before the start date", () => {
    const result = eventInputSchema.safeParse({
      ...baseEventInput,
      startDate: "2026-07-19",
      endDate: "2026-07-18",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an empty divisions list", () => {
    const result = eventInputSchema.safeParse({
      ...baseEventInput,
      divisions: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects non-http registration URLs", () => {
    const result = eventInputSchema.safeParse({
      ...baseEventInput,
      registrationUrl: "ftp://example.com/register",
    });
    expect(result.success).toBe(false);
  });
});

describe("submissionInputSchema", () => {
  it("requires a venue id or a raw venue name", () => {
    const result = submissionInputSchema.safeParse({
      ...baseSubmissionInput,
      venueId: null,
      unverifiedVenueRaw: null,
    });
    expect(result.success).toBe(false);
  });

  it("accepts an unverified venue name", () => {
    const result = submissionInputSchema.safeParse({
      ...baseSubmissionInput,
      venueId: null,
      unverifiedVenueRaw: "New Community Gym",
    });
    expect(result.success).toBe(true);
  });
});

describe("getSkillScoreForLabel", () => {
  it("maps tier labels and modifiers within 0 to 100", () => {
    expect(getSkillScoreForLabel("Open")).toBe(95);
    expect(getSkillScoreForLabel("AA+")).toBe(87);
    expect(getSkillScoreForLabel("A-")).toBe(67);
    expect(getSkillScoreForLabel("Recreational")).toBe(25);
    expect(getSkillScoreForLabel("Unknown Tier")).toBe(50);
  });
});
