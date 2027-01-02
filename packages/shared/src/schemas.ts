import { z } from "zod";

export const roleSchema = z.enum(["Guest", "Admin", "Studio Staff", "Studio Admin"]);

export const dbStudioRoleSchema = z.enum(["studio_admin", "studio_staff"]);
export const dbEventRoleSchema = z.enum(["event_admin", "event_guest"]);
export const storageProviderSchema = z.enum(["r2", "local_s3", "smb"]);
export const mediaTypeSchema = z.enum(["photo", "video"]);

/** Nullable E.164 phone number (e.g. +919824871741). */
export const e164PhoneSchema = z
  .string()
  .trim()
  .regex(/^\+[1-9][0-9]{6,14}$/, "Enter a valid E.164 phone number (e.g. +919824871741).")
  .nullable();

export const moderationStatusSchema = z.enum(["pending", "approved", "rejected"]);

/** Uppercase 6–10 character Event Code matching public.events.event_code constraint. */
export const eventCodeSchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .pipe(
    z
      .string()
      .regex(/^[A-Z0-9]{6,10}$/, "Enter a valid 6–10 character Event Code (letters and numbers only).")
  );

export const createEventSchema = z.object({
  title: z.string().trim().min(2, "Event title must be at least 2 characters.").max(120),
  date: z.string().trim().min(2, "Event date is required.").max(40),
  category: z.string().trim().min(2).max(40),
  isPublic: z.boolean().default(false),
  allowGuestUploads: z.boolean().default(true),
  destination: z.enum(["Cloud R2", "Studio NAS Sync", "Both"]).default("Both"),
});

export const uploadPhotoSchema = z.object({
  eventId: z.string().trim().min(1),
  caption: z.string().trim().min(1, "Caption is required.").max(160),
  category: z.string().trim().min(1).max(40),
  fileSizeBytes: z.number().int().nonnegative(),
  storageProvider: storageProviderSchema.optional(),
  mimeType: z
    .string()
    .regex(
      /^(image\/(jpeg|jpg|png|webp|heic|heif)|video\/(mp4|quicktime|webm|m4v))$/i,
      "Unsupported media format."
    ),
});

export const rejectPhotoSchema = z.object({
  photoId: z.string().trim().min(1),
  reason: z.string().trim().min(3, "Please provide a brief rejection reason.").max(240),
});

export const addFamilyFaceSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  relation: z.enum(["PRIMARY", "PARENT", "SPOUSE", "FAMILY"]),
  selfieSignature: z.string().trim().min(1).optional(),
});

export const updateQuotaSchema = z.object({
  userId: z.string().trim().min(1),
  quotaBytes: z.number().int().positive().nullable(),
});

export const inquiryCreateSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your name.").max(120),
  email: z.string().trim().email("Enter a valid email address.").nullable().optional(),
  phone: z.string().trim().min(7, "Enter a valid phone number.").max(20),
  eventType: z.string().trim().min(2).max(60).default("Wedding"),
  eventStartDate: z.string().trim().nullable().optional(),
  eventEndDate: z.string().trim().nullable().optional(),
  city: z.string().trim().max(80).nullable().optional(),
  guestCountEstimate: z.number().int().positive().nullable().optional(),
  packageId: z.string().uuid().nullable().optional(),
  message: z.string().trim().max(2000).nullable().optional(),
});

export const servicePackageSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(60),
  description: z.string().trim().max(1000).default(""),
  basePricePaise: z.number().int().nonnegative(),
  currency: z.string().trim().regex(/^[A-Z]{3}$/).default("INR"),
  deliverables: z.array(z.string().trim().min(1)).default([]),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

export const paymentCreateSchema = z.object({
  bookingId: z.string().uuid(),
  amountPaise: z.number().int().positive(),
  currency: z.string().trim().regex(/^[A-Z]{3}$/).default("INR"),
  paymentType: z.enum(["advance", "milestone", "final", "refund"]),
  method: z.enum(["upi", "bank_transfer", "cash", "card", "other"]),
  referenceNumber: z.string().trim().max(120).nullable().optional(),
  status: z.enum(["pending", "received", "failed", "refunded"]).default("received"),
  paidAt: z.string().trim().nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});
