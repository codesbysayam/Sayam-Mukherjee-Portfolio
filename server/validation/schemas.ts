import { z } from "zod";

const MAX_ATTACHMENT_BYTES = 2 * 1024 * 1024; // 2MB hard ceiling
const MAX_ATTACHMENT_BASE64_LENGTH = Math.ceil((MAX_ATTACHMENT_BYTES * 4) / 3) + 64;
const BASE64_PATTERN = /^(?:data:[^;]+;base64,)?[A-Za-z0-9+/=\r\n]+$/;
const SAFE_DOCUMENT_ID_PATTERN = /^[a-zA-Z0-9_-]{3,80}$/;
const DANGEROUS_OBJECT_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const MAX_PORTFOLIO_SERIALIZED_BYTES = 256 * 1024;
const MAX_JSON_DEPTH = 6;
const MAX_JSON_ARRAY_LENGTH = 200;
const MAX_JSON_OBJECT_KEYS = 60;
const MAX_JSON_STRING_LENGTH = 10_000;

export const safeDocIdSchema = z
  .string()
  .trim()
  .min(3, "Invalid identifier.")
  .max(80, "Invalid identifier.")
  .regex(SAFE_DOCUMENT_ID_PATTERN, "Invalid identifier.");

export const safeUrlSchema = z
  .string()
  .trim()
  .max(500, "URL exceeds maximum length.")
  .refine((value) => {
    if (!value) return true;

    if (
      value.startsWith("//") ||
      value.startsWith("\\\\") ||
      /[\u0000-\u001F\u007F]/.test(value)
    ) {
      return false;
    }

    if (value.startsWith("/")) {
      return true;
    }

    try {
      const parsed = new URL(value);
      return (
        (parsed.protocol === "https:" || parsed.protocol === "http:") &&
        !parsed.username &&
        !parsed.password
      );
    } catch {
      return false;
    }
  }, "Invalid or unsafe URL.");

function isBoundedJsonValue(value: unknown, depth = 0): boolean {
  if (depth > MAX_JSON_DEPTH) return false;
  if (value === null) return true;
  if (typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "string") return value.length <= MAX_JSON_STRING_LENGTH;

  if (Array.isArray(value)) {
    if (value.length > MAX_JSON_ARRAY_LENGTH) return false;
    return value.every((item) => isBoundedJsonValue(item, depth + 1));
  }

  if (typeof value === "object") {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) return false;
    const keys = Object.keys(value as Record<string, unknown>);
    if (keys.length > MAX_JSON_OBJECT_KEYS) return false;
    return keys.every((key) => {
      if (DANGEROUS_OBJECT_KEYS.has(key)) return false;
      return isBoundedJsonValue((value as Record<string, unknown>)[key], depth + 1);
    });
  }

  return false;
}

const boundedJsonItemSchema = z
  .unknown()
  .refine((val) => isBoundedJsonValue(val, 1), {
    message: "Value exceeds allowed JSON nesting, size, or contains unsupported keys/types.",
  });

const boundedJsonRecordSchema = z
  .record(z.string().max(100), boundedJsonItemSchema)
  .refine(
    (rec) =>
      Object.keys(rec).length <= MAX_JSON_OBJECT_KEYS &&
      Object.keys(rec).every((k) => !DANGEROUS_OBJECT_KEYS.has(k)),
    { message: "Object contains disallowed keys or exceeds maximum properties." }
  );
const ALLOWED_ATTACHMENT_EXTENSIONS = new Set([
  ".pdf",
  ".txt",
  ".md",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".doc",
  ".docx",
]);
const ALLOWED_MIME_PREFIXES = [
  "application/pdf",
  "text/plain",
  "text/markdown",
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export const contactSubmissionSchema = z
  .object({
    firstName: z.string().trim().max(80).optional(),
    lastName: z.string().trim().max(80).optional(),
    name: z.string().trim().max(160).optional(),
    email: z.string().trim().email("Please provide a valid email address.").max(160),
    company: z.string().trim().max(140).optional(),
    organization: z.string().trim().max(140).optional(),
    country: z.string().trim().max(80).optional(),
    phone: z.string().trim().max(40).optional(),
    subject: z.string().trim().max(200).optional(),
    topic: z.string().trim().max(100).optional(),
    message: z
      .string()
      .trim()
      .min(10, "Message must contain at least 10 characters.")
      .max(4000, "Message cannot exceed 4000 characters."),
    budget: z.string().trim().max(80).optional(),
    timeline: z.string().trim().max(80).optional(),
    attachmentName: z.string().trim().max(200).nullable().optional(),
    attachmentMimeType: z.string().trim().max(100).nullable().optional(),
    attachmentSizeBytes: z.number().int().min(0).optional(),
    attachmentData: z.string().nullable().optional(),
    website: z.string().optional(),
    phone_hp: z.string().optional(),
    honeypot: z.string().optional(),
    clientTimestamp: z.number().optional(),
    timestamp: z.number().optional(),
  })
  .superRefine((data, ctx) => {
    const resolvedName = (data.firstName || data.name || "").trim();
    if (!resolvedName || resolvedName.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["name"],
        message: "Please provide your name (minimum 2 characters).",
      });
    }

    if (data.attachmentName) {
      if (
        data.attachmentName.includes("..") ||
        data.attachmentName.includes("/") ||
        data.attachmentName.includes("\\")
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["attachmentName"],
          message: "Invalid attachment filename.",
        });
      }
      const lower = data.attachmentName.toLowerCase();
      const dotIdx = lower.lastIndexOf(".");
      const ext = dotIdx >= 0 ? lower.slice(dotIdx) : "";
      if (!ALLOWED_ATTACHMENT_EXTENSIONS.has(ext)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["attachmentName"],
          message: "Unsupported attachment extension.",
        });
      }
    }

    if (
      data.attachmentMimeType &&
      !ALLOWED_MIME_PREFIXES.includes(data.attachmentMimeType.toLowerCase())
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["attachmentMimeType"],
        message: "Unsupported attachment MIME type.",
      });
    }

    let computedBytes = data.attachmentSizeBytes ?? 0;
    if (data.attachmentData) {
      if (data.attachmentData.length > MAX_ATTACHMENT_BASE64_LENGTH) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["attachmentData"],
          message: "Attachment exceeds maximum allowed size of 2MB.",
        });
        return;
      }
      if (!BASE64_PATTERN.test(data.attachmentData)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["attachmentData"],
          message: "Attachment data must be valid base64.",
        });
        return;
      }
      const normalized = data.attachmentData.replace(/^data:[^;]+;base64,/, "");
      computedBytes = Math.ceil((normalized.length * 3) / 4);
    }
    if (computedBytes > MAX_ATTACHMENT_BYTES) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["attachmentData"],
        message: "Attachment exceeds maximum allowed size of 2MB.",
      });
    }
  });

export const newsletterSubscribeSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").max(160),
});

export const newsletterBroadcastSchema = z.object({
  subject: z.string().trim().min(2).max(200),
  body: z.string().trim().min(5).max(10000),
});

export const testimonialCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  role: z.string().trim().min(2).max(120).optional().default("Collaborator"),
  content: z.string().trim().min(10).max(1200),
  avatar: safeUrlSchema.max(400).optional().default(""),
});

export const analyticsEventSchema = z.object({
  eventType: z
    .enum(["page_view", "session_duration", "contact_conversion"])
    .optional()
    .default("page_view"),
  sessionId: z.string().trim().min(3).max(80).optional(),
  page: z.string().trim().min(1).max(120).optional().default("Home"),
  device: z.enum(["Desktop", "Mobile", "Tablet"]).optional().default("Desktop"),
  source: z.string().trim().min(1).max(80).optional().default("Direct"),
  duration: z.number().min(0).max(86400).optional(),
  durationSec: z.number().min(0).max(86400).optional(),
});

export const messageActionSchema = z.object({
  id: safeDocIdSchema,
  action: z.enum(["archive", "delete", "reply"]),
});

export const subscriberDeleteSchema = z.object({
  id: safeDocIdSchema,
});

export const testimonialActionSchema = z.object({
  id: safeDocIdSchema,
  action: z.enum(["approve", "reject"]),
});

export const certificateCategoryEnum = z.enum([
  "CERTIFICATIONS",
  "ACHIEVEMENTS",
  "COMPETITIONS",
  "COURSES",
  "WORKSHOPS",
  "ACADEMIC RECORD",
  "OTHER",
]);

export const certificateCreateSchema = z.object({
  title: z.string().trim().min(2).max(200),
  issuer: z.string().trim().min(2).max(160),
  category: certificateCategoryEnum,
  issueDate: z.string().trim().min(2).max(40),
  description: z.string().trim().max(2000).optional(),
  credentialId: z.string().trim().max(120).optional(),
  credentialUrl: safeUrlSchema.optional(),
  imageUrl: safeUrlSchema.optional(),
  pdfUrl: safeUrlSchema.optional(),
  skills: z.array(z.string().trim().min(1).max(80)).max(30).optional().default([]),
  verificationStatus: z
    .enum(["VERIFIED", "LINK AVAILABLE", "NO VERIFICATION LINK"])
    .optional()
    .default("LINK AVAILABLE"),
  featured: z.boolean().optional().default(false),
  published: z.boolean().optional().default(true),
});

export const certificateUpdateSchema = certificateCreateSchema.partial();

export const portfolioUpdateSchema = z
  .object({
    projects: z.array(boundedJsonItemSchema).max(100).optional(),
    blogs: z.array(boundedJsonItemSchema).max(200).optional(),
    certifications: z.array(boundedJsonItemSchema).max(200).optional(),
    skills: z.array(boundedJsonItemSchema).max(30).optional(),
    experience: z.array(boundedJsonItemSchema).max(50).optional(),
    achievements: z.array(boundedJsonItemSchema).max(100).optional(),
    learningDashboard: boundedJsonRecordSchema.optional(),
    stats: boundedJsonRecordSchema.optional(),
    socials: boundedJsonRecordSchema.optional(),
  })
  .superRefine((data, ctx) => {
    try {
      const serialized = JSON.stringify(data);
      if (serialized.length > MAX_PORTFOLIO_SERIALIZED_BYTES) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Portfolio update payload exceeds maximum allowed size.",
        });
      }
    } catch {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Portfolio update payload must be valid JSON.",
      });
    }
  });
