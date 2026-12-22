import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { Express, Request, Response, NextFunction } from "express";
import helmet from "helmet";
import {
  env,
  isAllowedOrigin,
  parseAllowedOrigins,
  parseTrustProxyHops,
  securityConfig,
} from "../config/env.ts";
import { createRateLimiter } from "./rateLimit.ts";

export interface SecurityOptions {
  trustProxyHops?: number | false;
  allowedOrigins?: string[];
  globalRateLimitMax?: number;
  strictRateLimitMax?: number;
}

export interface RequestWithId extends Request {
  requestId?: string;
}

const REQUEST_ID_PATTERN = /^[a-zA-Z0-9_-]{8,64}$/;
const ALLOWED_PREFLIGHT_METHODS = new Set([
  "GET",
  "POST",
  "PATCH",
  "DELETE",
  "OPTIONS",
]);
const ALLOWED_PREFLIGHT_HEADERS = new Set([
  "content-type",
  "authorization",
  "x-firebase-appcheck",
  "x-request-id",
]);

const SCANNER_UA_PATTERN =
  /\b(sqlmap|nikto|nmap|masscan|acunetix|nessus|gobuster|dirbuster|wpscan|havij|zgrab)\b/i;

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const PRODUCTION_CSP_REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self' https://apis.google.com https://accounts.google.com https://www.gstatic.com https://va.vercel-scripts.com https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://avatars.githubusercontent.com https://i.ytimg.com https://lh3.googleusercontent.com https://*.googleusercontent.com https://sayammukherjee.in",
  "connect-src 'self' https://sayammukherjee.in https://www.sayammukherjee.in https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firebase.googleapis.com https://firebaseinstallations.googleapis.com https://firebaseappcheck.googleapis.com https://api.github.com https://vitals.vercel-insights.com https://va.vercel-scripts.com https://www.googleapis.com",
  "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com https://www.youtube-nocookie.com https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const PREVIEW_CSP_REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://apis.google.com https://accounts.google.com https://www.gstatic.com https://va.vercel-scripts.com https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://avatars.githubusercontent.com https://i.ytimg.com https://lh3.googleusercontent.com https://*.googleusercontent.com",
  "connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firebase.googleapis.com https://firebaseinstallations.googleapis.com https://firebaseappcheck.googleapis.com https://api.github.com https://vitals.vercel-insights.com https://va.vercel-scripts.com https://www.googleapis.com",
  "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com https://www.youtube-nocookie.com https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com",
].join("; ");

export { parseTrustProxyHops as resolveTrustProxyHops, parseAllowedOrigins as buildAllowedOrigins };

function isPreviewOrLocalHost(req: Request): boolean {
  const host = String(req.headers.host || "").toLowerCase();
  const hostname = host.split(":")[0];
  return (
    !env.isProduction ||
    Boolean(process.env.DEFAULT_APP_PORT) ||
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.endsWith(".run.app")
  );
}

function isSamePreviewHostOrigin(origin: string, req: Request, previewAllowed: boolean): boolean {
  // Never allow wildcard/same-host bypass on arbitrary hosts in standalone production
  if (!previewAllowed) return false;
  if (env.isProduction && !process.env.DEFAULT_APP_PORT) return false;
  try {
    const parsedOrigin = new URL(origin);
    const reqHost = String(req.headers.host || "").toLowerCase();
    return (
      Boolean(reqHost) &&
      parsedOrigin.host.toLowerCase() === reqHost &&
      (parsedOrigin.protocol === "https:" || parsedOrigin.protocol === "http:")
    );
  } catch {
    return false;
  }
}

export function applySecurityHardening(app: Express, options: SecurityOptions = {}): void {
  const trustProxy = options.trustProxyHops ?? securityConfig.trustProxyHops;
  const allowedOrigins = options.allowedOrigins
    ? new Set(options.allowedOrigins)
    : securityConfig.corsAllowedOrigins;

  app.disable("x-powered-by");
  app.set("trust proxy", trustProxy);

  // Assign a validated or generated request ID for safe error correlation and audit logs
  app.use((req: RequestWithId, res: Response, next: NextFunction) => {
    const incoming = req.header("X-Request-ID")?.trim();
    const requestId =
      incoming && REQUEST_ID_PATTERN.test(incoming)
        ? incoming
        : crypto.randomUUID();
    req.requestId = requestId;
    res.setHeader("X-Request-ID", requestId);
    next();
  });

  // Baseline security headers via helmet; CSP/frameguard/HSTS are applied conditionally below
  // to preserve Google AI Studio preview iframe compatibility and Firebase popup sign-in.
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
      dnsPrefetchControl: { allow: false },
      strictTransportSecurity: false,
      frameguard: false,
      crossOriginResourcePolicy: { policy: "same-site" },
    })
  );

  // Environment-aware framing, HSTS, CSP-Report-Only, COOP, DNS-prefetch, and Permissions-Policy headers
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    res.setHeader("X-DNS-Prefetch-Control", "off");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()"
    );

    if (isPreviewOrLocalHost(req)) {
      res.setHeader(
        "Content-Security-Policy",
        "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com"
      );
      res.setHeader("Content-Security-Policy-Report-Only", PREVIEW_CSP_REPORT_ONLY);
    } else {
      res.setHeader("X-Frame-Options", "SAMEORIGIN");
      res.setHeader(
        "Strict-Transport-Security",
        "max-age=31536000; includeSubDomains"
      );
      res.setHeader(
        "Content-Security-Policy",
        "upgrade-insecure-requests; frame-ancestors 'self'; object-src 'none'; base-uri 'self'"
      );
      res.setHeader("Content-Security-Policy-Report-Only", PRODUCTION_CSP_REPORT_ONLY);
    }
    next();
  });

  // Block known automated vulnerability scanners and empty User-Agents on API write routes
  app.use("/api", (req: Request, res: Response, next: NextFunction) => {
    const userAgent = (req.header("User-Agent") ?? "").trim();
    if (userAgent && SCANNER_UA_PATTERN.test(userAgent)) {
      res.status(403).json({
        error: "Forbidden automated request.",
      });
      return;
    }
    if (WRITE_METHODS.has(req.method) && !userAgent) {
      res.status(403).json({
        error: "A valid User-Agent header is required for write requests.",
      });
      return;
    }
    next();
  });

  // Strict API CORS allowlist and preflight validation (no wildcard origins)
  app.use("/api", (req: Request, res: Response, next: NextFunction) => {
    const origin = req.header("Origin")?.trim();
    const previewMode = isPreviewOrLocalHost(req);

    if (origin) {
      res.setHeader("Vary", "Origin");
      const allowed =
        isAllowedOrigin(origin, env.isProduction, allowedOrigins) ||
        isSamePreviewHostOrigin(origin, req, previewMode);

      if (!allowed) {
        res.status(403).json({
          error: "Origin not allowed by CORS policy.",
        });
        return;
      }

      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, PATCH, DELETE, OPTIONS"
      );
      res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization, X-Firebase-AppCheck, X-Request-ID"
      );
      res.setHeader("Access-Control-Max-Age", "600");
    }

    if (req.method === "OPTIONS") {
      if (!origin) {
        res.status(204).end();
        return;
      }

      const reqMethod = req.header("Access-Control-Request-Method")?.trim().toUpperCase();
      if (reqMethod && !ALLOWED_PREFLIGHT_METHODS.has(reqMethod)) {
        res.status(403).json({
          error: "Preflight method not allowed.",
        });
        return;
      }

      const reqHeadersRaw = req.header("Access-Control-Request-Headers");
      if (reqHeadersRaw) {
        const requested = reqHeadersRaw
          .split(",")
          .map((h) => h.trim().toLowerCase())
          .filter(Boolean);
        const hasInvalid = requested.some((h) => !ALLOWED_PREFLIGHT_HEADERS.has(h));
        if (hasInvalid) {
          res.status(403).json({
            error: "Preflight header not allowed.",
          });
          return;
        }
      }

      res.status(204).end();
      return;
    }

    next();
  });

  // Enforce JSON Content-Type for API write requests that carry a body
  app.use("/api", (req: Request, res: Response, next: NextFunction) => {
    if (req.method === "POST" || req.method === "PUT" || req.method === "PATCH") {
      const contentLength = Number(req.headers["content-length"] || 0);
      const hasBody =
        contentLength > 0 || req.headers["transfer-encoding"] !== undefined;
      if (hasBody && !req.is("application/json")) {
        res.status(415).json({
          error: "Unsupported Media Type. Expected application/json.",
        });
        return;
      }
    }
    next();
  });

  // Global & strict API rate limiters (bounded in-memory fixed-window, req.ip only)
  const globalApiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: options.globalRateLimitMax ?? 120,
    message: "Too many API requests. Please slow down and try again shortly.",
    skip: (req) => req.path === "/health",
  });

  const strictApiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: options.strictRateLimitMax ?? 20,
    message: "Too many requests to this endpoint. Please try again in a minute.",
  });

  app.use("/api", globalApiLimiter);
  app.use(
    ["/api/admin", "/api/assistant", "/api/gemini", "/api/youtube"],
    strictApiLimiter
  );
}

/**
 * Registers the unmatched `/api/*` JSON 404 handler and central error middleware.
 * Must be registered after all API routes.
 */
export function applyErrorGuards(app: Express): void {
  // Unmatched API endpoint 404 handler (prevents falling through to SPA HTML)
  app.all("/api/*", (req: Request, res: Response) => {
    res.status(404).json({ error: "Endpoint not found", path: req.path });
  });

  // Central JSON error handler — prevents stack traces or internal details from leaking
  app.use(
    (
      err: any,
      req: RequestWithId,
      res: Response,
      next: NextFunction
    ): void => {
      if (res.headersSent) {
        next(err);
        return;
      }

      if (
        err?.type === "entity.parse.failed" ||
        (err instanceof SyntaxError &&
          (err as SyntaxError & { status?: number }).status === 400 &&
          "body" in err)
      ) {
        res.status(400).json({ error: "Invalid JSON payload" });
        return;
      }

      if (err?.type === "entity.too.large" || err?.status === 413) {
        res.status(413).json({
          error: "Request payload exceeds the maximum allowed size.",
        });
        return;
      }

      if (
        err?.type === "encoding.unsupported" ||
        err?.type === "charset.unsupported" ||
        err?.status === 415
      ) {
        res.status(415).json({ error: "Unsupported Content-Type or encoding." });
        return;
      }

      const requestId = req.requestId;
      console.error(
        JSON.stringify({
          event: "unhandled_api_error",
          requestId,
          method: req.method,
          path: req.path,
          name: err?.name || "Error",
        })
      );

      res.status(500).json({
        error: "An unexpected error occurred.",
        ...(requestId ? { requestId } : {}),
      });
    }
  );
}

/**
 * Validates that a requested static asset path resolves to a regular file
 * strictly inside `staticRoot` after resolving symlinks, blocking traversal,
 * backslashes, null bytes, and hidden dotfiles.
 */
export function isSafeStaticAssetRequest(
  cleanRel: string,
  staticRoot: string,
  realStaticRoot: string
): boolean {
  if (!cleanRel.startsWith("/") || cleanRel.includes("\0") || cleanRel.includes("\\")) {
    return false;
  }

  const segments = cleanRel.split("/").filter(Boolean);
  if (
    segments.length === 0 ||
    segments.some((seg) => seg === "." || seg === ".." || seg.startsWith("."))
  ) {
    return false;
  }

  const targetPath = path.resolve(staticRoot, "." + cleanRel);
  if (!targetPath.startsWith(staticRoot + path.sep) || !fs.existsSync(targetPath)) {
    return false;
  }

  try {
    const realTarget = fs.realpathSync(targetPath);
    if (!realTarget.startsWith(realStaticRoot + path.sep)) {
      return false;
    }
    return fs.statSync(realTarget).isFile();
  } catch {
    return false;
  }
}
