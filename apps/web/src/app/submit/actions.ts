"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { submissionInputSchema, type SubmissionInput } from "@/lib/schemas";

export async function submitEventAction(input: SubmissionInput) {
  const parsed = submissionInputSchema.parse(input);
  await prisma.submission.create({
    data: {
      status: "pending",
      title: parsed.title,
      organizerName: parsed.organizerName || null,
      contactEmail: parsed.contactEmail || null,
      eventType: parsed.eventType,
      surface: parsed.surface,
      startDate: new Date(parsed.startDate),
      endDate: parsed.endDate ? new Date(parsed.endDate) : null,
      registrationUrl: parsed.registrationUrl || null,
      posterUrl: parsed.posterUrl || null,
      venueId: parsed.venueId || null,
      unverifiedVenueRaw: parsed.unverifiedVenueRaw || null,
    },
  });
  revalidatePath("/admin");
}
