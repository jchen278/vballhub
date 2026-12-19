import { Suspense } from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { SubmissionForm } from "@/components/submit/submission-form";
import { ThemeToggle } from "@/components/theme-toggle";

async function SubmitContent() {
  const venues = await prisma.venue.findMany({
    select: { id: true, name: true, neighborhood: true },
    orderBy: { name: "asc" },
  });

  return <SubmissionForm venues={venues} />;
}

export default function SubmitPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Submit an Event</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Share a Vancouver volleyball tournament, league, or drop-in for
            admin review.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <Link
            href="/"
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            Back
          </Link>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">
            Loading venues...
          </div>
        }
      >
        <SubmitContent />
      </Suspense>
    </main>
  );
}
