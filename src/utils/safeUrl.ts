const ALLOWED_PROTOCOLS = new Set(["https:", "http:", "mailto:"]);

/**
 * Validates and normalizes untrusted dynamic URLs before rendering them as links.
 * Allows only https:, http:, mailto:, and single-slash root-relative paths.
 * Rejects javascript:, data:, vbscript:, protocol-relative (//), backslashes,
 * control characters, embedded credentials, and overly long strings.
 */
export function toSafeHref(raw?: string | null): string | null {
  if (typeof raw !== "string") return null;

  const value = raw.trim();
  if (!value || value.length > 2048) return null;

  // Reject control characters, backslashes, and protocol-relative URLs.
  if (
    /[\u0000-\u001F\u007F]/.test(value) ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return null;
  }

  // Allow only single-slash root-relative application paths.
  if (value.startsWith("/")) {
    return value;
  }

  try {
    const parsed = new URL(value);
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }

    // Reject embedded credentials in URLs.
    if (parsed.username || parsed.password) {
      return null;
    }

    return value;
  } catch {
    return null;
  }
}
