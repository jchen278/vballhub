const TIMEZONE = "America/Vancouver";

interface IcsEventInput {
  id: string;
  title: string;
  description: string | null;
  startDate: Date;
  endDate: Date;
  startTime: string | null;
  endTime: string | null;
  registrationUrl: string | null;
  venueName: string;
  venueAddress: string;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10).replace(/-/g, "");
}

function parseTimeParts(time: string | null): string | null {
  if (!time) {
    return null;
  }
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) {
    return null;
  }
  const hours = match[1].padStart(2, "0");
  const minutes = match[2];
  return `${hours}${minutes}00`;
}

function formatUtcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function generateEventIcs(event: IcsEventInput): string {
  const startDateStr = formatDateOnly(event.startDate);
  const endDateStr = formatDateOnly(event.endDate);
  const startTimeStr = parseTimeParts(event.startTime);
  const endTimeStr = parseTimeParts(event.endTime);

  const dtStart = startTimeStr
    ? `DTSTART;TZID=${TIMEZONE}:${startDateStr}T${startTimeStr}`
    : `DTSTART;VALUE=DATE:${startDateStr}`;

  const dtEnd = endTimeStr
    ? `DTEND;TZID=${TIMEZONE}:${endDateStr}T${endTimeStr}`
    : startTimeStr
      ? `DTEND;TZID=${TIMEZONE}:${endDateStr}T${startTimeStr}`
      : `DTEND;VALUE=DATE:${formatDateOnly(
          new Date(event.endDate.getTime() + 24 * 60 * 60 * 1000)
        )}`;

  const descriptionParts = [
    event.description?.trim(),
    event.registrationUrl ? `Register: ${event.registrationUrl}` : null,
  ].filter(Boolean);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//vballHub//Vancouver Volleyball//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-TIMEZONE:${TIMEZONE}`,
    "BEGIN:VEVENT",
    `UID:${event.id}@vballhub.ca`,
    `DTSTAMP:${formatUtcStamp(new Date())}`,
    dtStart,
    dtEnd,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `LOCATION:${escapeIcsText(`${event.venueName}, ${event.venueAddress}`)}`,
    descriptionParts.length
      ? `DESCRIPTION:${escapeIcsText(descriptionParts.join("\n\n"))}`
      : null,
    event.registrationUrl ? `URL:${event.registrationUrl}` : null,
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter((line): line is string => Boolean(line));

  return `${lines.join("\r\n")}\r\n`;
}
