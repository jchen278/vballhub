import { isSafeHttpUrl } from "@/lib/schemas";

const TIMEZONE = "America/Vancouver";
const DEFAULT_DURATION_MINUTES = 120;
const ICS_WEEKDAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"] as const;

const VTIMEZONE_VANCOUVER = [
  "BEGIN:VTIMEZONE",
  `TZID:${TIMEZONE}`,
  `X-LIC-LOCATION:${TIMEZONE}`,
  "BEGIN:DAYLIGHT",
  "TZOFFSETFROM:-0800",
  "TZOFFSETTO:-0700",
  "TZNAME:PDT",
  "DTSTART:19700308T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "TZOFFSETFROM:-0700",
  "TZOFFSETTO:-0800",
  "TZNAME:PST",
  "DTSTART:19701101T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU",
  "END:STANDARD",
  "END:VTIMEZONE",
];

interface IcsEventInput {
  id: string;
  title: string;
  description: string | null;
  eventType?: "tournament" | "league" | "drop_in";
  dayOfWeek?: string | null;
  startDate: Date;
  endDate: Date;
  startTime: string | null;
  endTime: string | null;
  registrationUrl: string | null;
  venueName: string;
  venueAddress: string;
}

interface TimeParts {
  hours: number;
  minutes: number;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function toUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}

function addDays(date: Date, days: number): Date {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() + days
    )
  );
}

function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10).replace(/-/g, "");
}

function parseTimeParts(time: string | null): TimeParts | null {
  if (!time) {
    return null;
  }
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) {
    return null;
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }
  return { hours, minutes };
}

function formatTimeParts(parts: TimeParts): string {
  return `${String(parts.hours).padStart(2, "0")}${String(parts.minutes).padStart(2, "0")}00`;
}

function formatUtcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function extractByDays(dayOfWeek: string | null, fallbackDate: Date): string[] {
  if (dayOfWeek) {
    const normalized = dayOfWeek.toLowerCase();
    const patterns: Array<[RegExp, string]> = [
      [/\bsun(?:day)?s?\b/, "SU"],
      [/\bmon(?:day)?s?\b/, "MO"],
      [/\btue(?:s|sday)?s?\b/, "TU"],
      [/\bwed(?:nesday)?s?\b/, "WE"],
      [/\bthu(?:r|rs|rsday)?s?\b/, "TH"],
      [/\bfri(?:day)?s?\b/, "FR"],
      [/\bsat(?:urday)?s?\b/, "SA"],
    ];
    const matched = patterns
      .filter(([regex]) => regex.test(normalized))
      .map(([, code]) => code);
    if (matched.length > 0) {
      return matched;
    }
  }
  return [ICS_WEEKDAYS[fallbackDate.getUTCDay()]];
}

function findFirstMatchingDay(
  startDay: Date,
  endDay: Date,
  byDays: string[]
): Date {
  for (let offset = 0; offset < 7; offset += 1) {
    const candidate = addDays(startDay, offset);
    if (candidate.getTime() > endDay.getTime()) {
      break;
    }
    if (byDays.includes(ICS_WEEKDAYS[candidate.getUTCDay()])) {
      return candidate;
    }
  }
  return startDay;
}

function computeTimedEnd(
  baseDate: Date,
  startParts: TimeParts,
  endParts: TimeParts | null,
  allowSameDayWrap: boolean
): { endDate: Date; endTime: TimeParts } {
  const startMinutes = startParts.hours * 60 + startParts.minutes;
  if (endParts) {
    const endMinutes = endParts.hours * 60 + endParts.minutes;
    const endDate =
      allowSameDayWrap && endMinutes <= startMinutes
        ? addDays(baseDate, 1)
        : baseDate;
    return { endDate, endTime: endParts };
  }
  const totalMinutes = startMinutes + DEFAULT_DURATION_MINUTES;
  const dayOffset = Math.floor(totalMinutes / 1440);
  const remainingMinutes = totalMinutes % 1440;
  return {
    endDate: addDays(baseDate, dayOffset),
    endTime: {
      hours: Math.floor(remainingMinutes / 60),
      minutes: remainingMinutes % 60,
    },
  };
}

export function generateEventIcs(event: IcsEventInput): string {
  const startDay = toUtcDay(event.startDate);
  const endDay = toUtcDay(event.endDate);
  const startParts = parseTimeParts(event.startTime);
  const endParts = parseTimeParts(event.endTime);
  const isMultiDay = endDay.getTime() > startDay.getTime();
  const isWeeklyLeague = event.eventType === "league" && isMultiDay;

  let dtStart: string;
  let dtEnd: string;
  let rrule: string | null = null;

  if (isWeeklyLeague) {
    const byDays = extractByDays(event.dayOfWeek ?? null, startDay);
    const firstOccurrence = findFirstMatchingDay(startDay, endDay, byDays);

    if (startParts) {
      const { endDate: occurrenceEndDay, endTime: occurrenceEndParts } =
        computeTimedEnd(firstOccurrence, startParts, endParts, true);
      dtStart = `DTSTART;TZID=${TIMEZONE}:${formatDateOnly(firstOccurrence)}T${formatTimeParts(startParts)}`;
      dtEnd = `DTEND;TZID=${TIMEZONE}:${formatDateOnly(occurrenceEndDay)}T${formatTimeParts(occurrenceEndParts)}`;
      rrule = `RRULE:FREQ=WEEKLY;BYDAY=${byDays.join(",")};UNTIL=${formatDateOnly(addDays(endDay, 1))}T075959Z`;
    } else {
      dtStart = `DTSTART;VALUE=DATE:${formatDateOnly(firstOccurrence)}`;
      dtEnd = `DTEND;VALUE=DATE:${formatDateOnly(addDays(firstOccurrence, 1))}`;
      rrule = `RRULE:FREQ=WEEKLY;BYDAY=${byDays.join(",")};UNTIL=${formatDateOnly(endDay)}`;
    }
  } else if (startParts) {
    const { endDate: effectiveEndDay, endTime: effectiveEndParts } =
      computeTimedEnd(endDay, startParts, endParts, !isMultiDay);
    dtStart = `DTSTART;TZID=${TIMEZONE}:${formatDateOnly(startDay)}T${formatTimeParts(startParts)}`;
    dtEnd = `DTEND;TZID=${TIMEZONE}:${formatDateOnly(effectiveEndDay)}T${formatTimeParts(effectiveEndParts)}`;
  } else {
    dtStart = `DTSTART;VALUE=DATE:${formatDateOnly(startDay)}`;
    dtEnd = `DTEND;VALUE=DATE:${formatDateOnly(addDays(endDay, 1))}`;
  }

  const safeUrl =
    event.registrationUrl && isSafeHttpUrl(event.registrationUrl)
      ? event.registrationUrl
      : null;

  const descriptionParts = [
    event.description?.trim(),
    safeUrl ? `Register: ${safeUrl}` : null,
  ].filter(Boolean);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//vballHub//Vancouver Volleyball//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-TIMEZONE:${TIMEZONE}`,
    ...VTIMEZONE_VANCOUVER,
    "BEGIN:VEVENT",
    `UID:${event.id}@vballhub.ca`,
    `DTSTAMP:${formatUtcStamp(new Date())}`,
    dtStart,
    dtEnd,
    rrule,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `LOCATION:${escapeIcsText(`${event.venueName}, ${event.venueAddress}`)}`,
    descriptionParts.length
      ? `DESCRIPTION:${escapeIcsText(descriptionParts.join("\n\n"))}`
      : null,
    safeUrl ? `URL:${safeUrl}` : null,
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter((line): line is string => Boolean(line));

  return `${lines.join("\r\n")}\r\n`;
}
