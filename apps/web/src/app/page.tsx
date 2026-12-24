import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { DiscoveryClient } from "@/components/discovery/discovery-client";

async function DiscoveryContent() {
  await connection();
  const vancouverTodayStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Vancouver",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const vancouverTodayStart = new Date(`${vancouverTodayStr}T00:00:00.000Z`);

  const events = await prisma.event.findMany({
    where: {
      endDate: {
        gte: vancouverTodayStart,
      },
    },
    include: {
      venue: true,
      divisions: true,
    },
    orderBy: { startDate: "asc" },
  });

  const serialized = events.map((event) => ({
    id: event.id,
    title: event.title,
    description: event.description,
    organizerName: event.organizerName,
    eventType: event.eventType,
    surface: event.surface,
    registrationStatus: event.registrationStatus,
    registrationUrl: event.registrationUrl,
    startDate: event.startDate.toISOString().slice(0, 10),
    endDate: event.endDate.toISOString().slice(0, 10),
    startTime: event.startTime,
    endTime: event.endTime,
    dayOfWeek: event.dayOfWeek,
    venue: {
      id: event.venue.id,
      name: event.venue.name,
      address: event.venue.address,
      neighborhood: event.venue.neighborhood,
      latitude: event.venue.latitude,
      longitude: event.venue.longitude,
    },
    divisions: event.divisions.map((division) => ({
      id: division.id,
      displayLabel: division.displayLabel,
      skillScore: division.skillScore,
      teamSize: division.teamSize,
      format: division.format,
      price: division.price,
      priceUnit: division.priceUnit,
    })),
  }));

  return <DiscoveryClient events={serialized} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
          Loading Vancouver volleyball events...
        </div>
      }
    >
      <DiscoveryContent />
    </Suspense>
  );
}
