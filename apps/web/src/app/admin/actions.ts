"use server";

import { revalidatePath } from "next/cache";
import { isVballAdmin } from "@/lib/auth0";
import { prisma } from "@/lib/prisma";
import {
  eventInputSchema,
  getSkillScoreForLabel,
  registrationStatusSchema,
  type EventInput,
} from "@/lib/schemas";

async function requireAdmin() {
  const allowed = await isVballAdmin();
  if (!allowed) {
    throw new Error("Unauthorized");
  }
}

function toOptionalDate(value: string | null): Date | null {
  if (!value) {
    return null;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatEventTitle(parsed: EventInput): string {
  if (parsed.title && parsed.title.trim().length > 0) {
    return parsed.title.trim();
  }
  const typeLabel =
    parsed.eventType === "drop_in"
      ? "Drop-In"
      : parsed.eventType === "league"
        ? "League"
        : "Tournament";
  const prefix = parsed.organizerName?.trim() || parsed.surface;
  return `${prefix} ${typeLabel}`;
}

function buildEventData(parsed: EventInput) {
  return {
    title: formatEventTitle(parsed),
    description: parsed.description || null,
    organizerName: parsed.organizerName || null,
    eventType: parsed.eventType,
    surface: parsed.surface,
    registrationStatus: parsed.registrationStatus,
    registrationUrl: parsed.registrationUrl || null,
    registrationOpensAt: toOptionalDate(parsed.registrationOpensAt),
    registrationDeadline: toOptionalDate(parsed.registrationDeadline),
    startDate: new Date(parsed.startDate),
    endDate: new Date(parsed.endDate),
    startTime: parsed.startTime || null,
    endTime: parsed.endTime || null,
    dayOfWeek: parsed.dayOfWeek || null,
    posterUrl: parsed.posterUrl || null,
    venueId: parsed.venueId,
    divisions: {
      create: parsed.divisions.map((division) => ({
        displayLabel: division.displayLabel,
        skillScore:
          division.skillScore ?? getSkillScoreForLabel(division.displayLabel),
        teamSize: division.teamSize,
        format: division.format,
        price: division.price,
        priceUnit: division.priceUnit,
      })),
    },
  };
}

export async function createEventAction(input: EventInput) {
  await requireAdmin();
  const parsed = eventInputSchema.parse(input);
  await prisma.event.create({
    data: buildEventData(parsed),
  });
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function approveSubmissionAction(
  submissionId: string,
  input: EventInput
) {
  await requireAdmin();
  const parsed = eventInputSchema.parse(input);
  await prisma.$transaction([
    prisma.event.create({
      data: buildEventData(parsed),
    }),
    prisma.submission.update({
      where: { id: submissionId },
      data: { status: "published" },
    }),
  ]);
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function rejectSubmissionAction(
  submissionId: string,
  adminNotes?: string
) {
  await requireAdmin();
  await prisma.submission.update({
    where: { id: submissionId },
    data: {
      status: "expired",
      adminNotes: adminNotes?.trim() || null,
    },
  });
  revalidatePath("/admin");
}

export async function updateRegistrationStatusAction(
  eventId: string,
  registrationStatus: string
) {
  await requireAdmin();
  const parsedStatus = registrationStatusSchema.parse(registrationStatus);
  await prisma.event.update({
    where: { id: eventId },
    data: { registrationStatus: parsedStatus },
  });
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function updateEventAction(eventId: string, input: EventInput) {
  await requireAdmin();
  const parsed = eventInputSchema.parse(input);
  const { divisions, ...eventFields } = buildEventData(parsed);
  await prisma.event.update({
    where: { id: eventId },
    data: {
      ...eventFields,
      divisions: {
        deleteMany: {},
        create: divisions.create,
      },
    },
  });
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function deleteEventAction(eventId: string) {
  await requireAdmin();
  await prisma.event.delete({
    where: { id: eventId },
  });
  revalidatePath("/admin");
  revalidatePath("/");
}
