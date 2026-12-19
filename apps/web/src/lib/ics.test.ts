import { describe, expect, it } from "vitest";
import { generateEventIcs } from "@/lib/ics";

const baseEvent = {
  id: "evt_123",
  title: "Summer Coed Classic",
  description: "Beach 6s, cash prizes",
  eventType: "tournament" as const,
  dayOfWeek: null,
  startDate: new Date("2026-07-18T00:00:00.000Z"),
  endDate: new Date("2026-07-18T00:00:00.000Z"),
  startTime: "09:00",
  endTime: "17:00",
  registrationUrl: "https://example.com/register",
  venueName: "Kitsilano Beach",
  venueAddress: "1499 Arbutus St, Vancouver, BC",
};

describe("generateEventIcs", () => {
  it("uses the Vancouver IANA timezone without hardcoded TZNAME labels", () => {
    const ics = generateEventIcs(baseEvent);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("X-WR-TIMEZONE:America/Vancouver");
    expect(ics).toContain("DTSTART;TZID=America/Vancouver:20260718T090000");
    expect(ics).toContain("DTEND;TZID=America/Vancouver:20260718T170000");
    expect(ics).not.toContain("TZNAME:PDT");
    expect(ics).not.toContain("TZNAME:PST");
  });

  it("writes summary, location, escape characters, and registration URL", () => {
    const ics = generateEventIcs({
      ...baseEvent,
      title: "Coed, 6s; Classic",
    });
    expect(ics).toContain("SUMMARY:Coed\\, 6s\\; Classic");
    expect(ics).toContain("LOCATION:Kitsilano Beach\\, 1499 Arbutus St\\, Vancouver\\, BC");
    expect(ics).toContain("URL:https://example.com/register");
    expect(ics).toContain("Register: https://example.com/register");
    expect(ics).toContain("UID:evt_123@vballhub.ca");
    expect(ics.endsWith("\r\n")).toBe(true);
  });

  it("drops unsafe registration URLs", () => {
    const ics = generateEventIcs({
      ...baseEvent,
      registrationUrl: "javascript:alert(1)",
    });
    expect(ics).not.toContain("javascript:");
    expect(ics).not.toContain("URL:");
  });

  it("adds a weekly RRULE for multi-day leagues", () => {
    const ics = generateEventIcs({
      ...baseEvent,
      eventType: "league",
      dayOfWeek: "Tuesdays",
      startDate: new Date("2026-09-01T00:00:00.000Z"),
      endDate: new Date("2026-10-20T00:00:00.000Z"),
      startTime: "19:00",
      endTime: "21:00",
    });
    expect(ics).toContain("DTSTART;TZID=America/Vancouver:20260901T190000");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=");
  });

  it("uses all-day dates when start time is missing", () => {
    const ics = generateEventIcs({
      ...baseEvent,
      startTime: null,
      endTime: null,
    });
    expect(ics).toContain("DTSTART;VALUE=DATE:20260718");
    expect(ics).toContain("DTEND;VALUE=DATE:20260719");
  });

  it("defaults to a two hour block when end time is null", () => {
    const ics = generateEventIcs({
      ...baseEvent,
      endTime: null,
    });
    expect(ics).toContain("DTEND;TZID=America/Vancouver:20260718T110000");
  });
});
