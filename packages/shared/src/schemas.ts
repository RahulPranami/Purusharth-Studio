import { z } from "zod";

export const roleSchema = z.enum(["Guest", "Admin", "Studio Staff", "Studio Admin"]);

export const moderationStatusSchema = z.enum(["pending", "approved", "rejected"]);

/** 6-character uppercase Event Code (e.g. OXSUB0). */
export const eventCodeSchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .pipe(
    z
      .string()
      .regex(/^[A-Z0-9]{4,8}$/, "Enter a valid 4–8 character Event Code (letters and numbers only).")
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
