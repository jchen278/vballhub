import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateEventIcs } from "@/lib/ics";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const event = await prisma.event.findUnique({
    where: { id },
    include: { venue: true },
  });

  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  const icsContent = generateEventIcs({
    id: event.id,
    title: event.title,
    description: event.description,
    eventType: event.eventType,
    dayOfWeek: event.dayOfWeek,
    startDate: event.startDate,
    endDate: event.endDate,
    startTime: event.startTime,
    endTime: event.endTime,
    registrationUrl: event.registrationUrl,
    venueName: event.venue.name,
    venueAddress: event.venue.address,
  });

  const safeSlug = event.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return new NextResponse(icsContent, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeSlug || "vballhub-event"}.ics"`,
    },
  });
}
