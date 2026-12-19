import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth0, AUTH0_ROLES_CLAIM } from "@/lib/auth0";
import { prisma } from "@/lib/prisma";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { ThemeToggle } from "@/components/theme-toggle";

async function AdminContent() {
  const session = await auth0.getSession();

  if (!session?.user) {
    redirect("/auth/login?returnTo=/admin");
  }

  const rawRoles = (session.user as Record<string, unknown>)[AUTH0_ROLES_CLAIM];
  const roles =
    Array.isArray(rawRoles) && rawRoles.every((role) => typeof role === "string")
      ? rawRoles
      : [];

  if (!roles.includes("vballhub:admin")) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
        <section className="w-full max-w-xl space-y-5 rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-destructive">
              Access check failed
            </p>
            <h1 className="mt-2 text-3xl font-bold text-foreground">
              Admin role not found in this session
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              You are signed in, but this app did not receive the{" "}
              <code>vballhub:admin</code> role in the configured roles claim in
              the Auth0 ID token.
            </p>
          </div>

          <div className="rounded-xl bg-muted p-4 text-sm">
            <p className="font-semibold text-foreground">
              Roles received by the app
            </p>
            <p className="mt-1 text-muted-foreground">
              {roles.length ? roles.join(", ") : "No roles claim received"}
            </p>
          </div>

          <p className="text-sm leading-relaxed text-muted-foreground">
            Auth0 role assignments are added to the ID token by the deployed Post
            Login Action. After confirming that Action is attached to the Login
            flow, sign out and sign in again so Auth0 can issue a fresh token with
            the current roles.
          </p>

          <div className="flex flex-wrap gap-3">
            <a
              href="/auth/logout?returnTo=%2Fadmin"
              className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Sign out and try again
            </a>
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center rounded-full border px-5 text-sm font-semibold text-foreground hover:bg-muted"
            >
              Go home
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const [pendingSubmissions, publishedEvents, venues] = await Promise.all([
    prisma.submission.findMany({
      where: { status: "pending" },
      include: { venue: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.event.findMany({
      include: {
        venue: true,
        divisions: true,
      },
      orderBy: { startDate: "asc" },
    }),
    prisma.venue.findMany({
      select: { id: true, name: true, neighborhood: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const submissionItems = pendingSubmissions.map((item) => ({
    id: item.id,
    title: item.title,
    organizerName: item.organizerName,
    contactEmail: item.contactEmail,
    eventType: item.eventType,
    surface: item.surface,
    startDate: item.startDate ? item.startDate.toISOString().slice(0, 10) : null,
    endDate: item.endDate ? item.endDate.toISOString().slice(0, 10) : null,
    registrationUrl: item.registrationUrl,
    posterUrl: item.posterUrl,
    venueId: item.venueId,
    venueName: item.venue?.name ?? null,
    unverifiedVenueRaw: item.unverifiedVenueRaw,
    createdAt: item.createdAt.toISOString().slice(0, 10),
  }));

  const eventItems = publishedEvents.map((event) => ({
    id: event.id,
    title: event.title,
    description: event.description,
    organizerName: event.organizerName,
    eventType: event.eventType,
    surface: event.surface,
    registrationStatus: event.registrationStatus,
    registrationUrl: event.registrationUrl,
    registrationOpensAt: event.registrationOpensAt
      ? event.registrationOpensAt.toISOString().slice(0, 10)
      : null,
    registrationDeadline: event.registrationDeadline
      ? event.registrationDeadline.toISOString().slice(0, 10)
      : null,
    startDate: event.startDate.toISOString().slice(0, 10),
    endDate: event.endDate.toISOString().slice(0, 10),
    startTime: event.startTime,
    endTime: event.endTime,
    dayOfWeek: event.dayOfWeek,
    posterUrl: event.posterUrl,
    venueId: event.venueId,
    venueName: event.venue.name,
    divisions: event.divisions.map((division) => ({
      displayLabel: division.displayLabel,
      teamSize: division.teamSize,
      format: division.format,
      price: division.price,
      priceUnit: division.priceUnit,
    })),
  }));

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">vballHub Admin Queue</h1>
          <p className="text-sm text-muted-foreground">
            Signed in as {session.user.email ?? session.user.name}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <a
            href="/auth/logout"
            className="inline-flex h-10 items-center justify-center rounded-full border px-4 text-sm font-semibold hover:bg-muted"
          >
            Sign out
          </a>
        </div>
      </div>

      <AdminDashboard
        pendingSubmissions={submissionItems}
        publishedEvents={eventItems}
        venues={venues}
      />
    </main>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <p className="animate-pulse text-sm text-muted-foreground">
            Loading admin dashboard...
          </p>
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}