# Security Implementation Guide

This document describes the active backend security architecture, runtime configuration variables, and known operational boundaries.

## Architecture Overview

1. **Request Security Layer (`server/middleware/security.ts`)**
   - Strips `X-Powered-By`.
   - Configures Express `trust proxy` from `TRUST_PROXY_HOPS` (default: `false` / `0`). Values outside `1..3` safely fall back to `false`.
   - Assigns a validated or freshly generated `X-Request-ID` header for safe log correlation.
   - Applies `helmet` baseline headers plus environment-aware framing, HSTS, and CSP headers:
     - **Non-preview production**: `X-Frame-Options: SAMEORIGIN`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`, and `Content-Security-Policy: upgrade-insecure-requests; frame-ancestors 'self'; object-src 'none'; base-uri 'self'`.
     - **Local / AI Studio preview**: Preserves `frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com` so the preview iframe renders normally.
   - Enforces a strict `/api` CORS allowlist (`https://sayammukherjee.in`, `https://www.sayammukherjee.in`, `APP_URL`, optional `CORS_ALLOWED_ORIGINS`, and localhost only outside production). No wildcard origins are emitted. Validates `OPTIONS` preflight methods and headers.
   - Requires `Content-Type: application/json` for `POST`/`PUT`/`PATCH` requests to `/api/*` that include a body (`415` otherwise).
   - Applies bounded in-memory rate limiters:
     - Global `/api` limiter: `120` requests/min per IP (skips `/api/health`).
     - Strict limiter on `/api/admin`, `/api/assistant`, `/api/gemini`, `/api/youtube`: `20` requests/min per IP.
     - Route-specific limiters in `communications.routes.ts`: contact `5/hr`, subscribe `10/hr`, testimonial `5/hr`, analytics `120/min`.

2. **Rate Limiter (`server/middleware/rateLimit.ts`)**
   - Uses Express `req.ip` (never parses `X-Forwarded-For` directly).
   - Stores fixed-size `{ count, resetAt }` counters per key.
   - Periodically sweeps expired keys and caps tracked keys at `10,000` (returning `503` with `Retry-After` if full after sweeping).
   - Emits `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`, and `Retry-After` (on `429`/`503`).

3. **JSON Parsing & Error Handling (`server/app.ts`, `server/middleware/security.ts`)**
   - `express.json({ limit: "4mb", strict: true })` preserves compatibility with optional 2 MB contact attachments.
   - Unmatched `/api/*` routes return JSON `404`.
   - Central error handler converts malformed JSON to `400`, oversized payloads to `413`, unsupported encodings to `415`, and unexpected errors to a generic `500` JSON response with `requestId` and no stack traces.

4. **Server Lifecycle & Static Asset Guard (`server.ts`)**
   - Bounded HTTP timeouts: `headersTimeout = 15s`, `requestTimeout = 30s`, `keepAliveTimeout = 5s`.
   - `/documents` and `/images` validate requested paths with traversal, backslash, null-byte, dotfile, and `fs.realpathSync` symlink containment checks via `isSafeStaticAssetRequest`.
   - Controlled graceful shutdown (non-serverless, non-test only) handles `SIGTERM`, `SIGINT`, `uncaughtException`, `unhandledRejection`, and fatal HTTP errors by clearing intervals, closing the server, and exiting cleanly (`1` on fatal errors so the host restarts the process).

5. **Authentication, App Check & Turnstile**
   - Admin routes use Firebase Admin ID token verification (`requireAdmin`), requiring `email_verified === true` and exact match against `SERVER_CONFIG.adminEmail`.
   - Admin mutations emit structured JSON audit records (`actorUid`, `action`, `targetId`, `requestId`, `timestamp`) without tokens, secrets, or message contents.
   - `verifyAppCheck` (`server/middleware/appCheck.ts`) validates `X-Firebase-AppCheck` cryptographically via `firebase-admin/app-check`. Defaults to monitoring mode (`APP_CHECK_ENFORCE=false`).
   - `verifyTurnstile` (`server/middleware/turnstile.ts`) verifies Cloudflare Turnstile tokens server-side with hostname allowlist and 5s timeout. Defaults to pass-through (`TURNSTILE_ENFORCE=false`); fails closed when enforced.

6. **Database Rules (`firestore.rules`)**
   - Unchanged root default-deny (`allow read, write: if false`), explicit per-collection permissions, verified admin checks, and strict field bounds.

## Environment Variables (Server-Side Only)

> **Note:** Only `APP_URL` is declared in `.env.example`. Optional integration variables below are intentionally omitted from `.env.example` so Google AI Studio does not prompt for them as required secrets during preview or editing. Set them directly in your production host environment only when enabling the corresponding feature.

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_URL` | `https://sayammukherjee.in` | Primary canonical origin added to CORS and Turnstile hostname allowlists |
| `TRUST_PROXY_HOPS` | `0` (`false`) | Exact reverse proxy hop count (`1`..`3`) before Express trusts `X-Forwarded-For` for `req.ip` |
| `CORS_ALLOWED_ORIGINS` | empty | Optional comma-separated exact HTTPS origins permitted by `/api` CORS |
| `APP_CHECK_ENFORCE` | `false` | Set to `true` only after Firebase App Check is configured on the frontend |
| `FIREBASE_CHECK_REVOKED` | `false` | Set to `true` to verify Firebase ID token revocation on every admin request |
| `TURNSTILE_SECRET_KEY` | empty | Server-side Cloudflare Turnstile secret (never prefix with `VITE_`) |
| `TURNSTILE_ENFORCE` | `false` | Set to `true` after Turnstile widget + secret key are deployed |
| `YOUTUBE_API_KEY` | empty | Optional server-side YouTube Data API v3 key |

## Known Limitations

- In-memory rate limiting is single-process only. Multi-instance deployments (e.g., Vercel serverless cold starts/concurrency) require Redis/Upstash or edge-level rate limiting for global enforcement.
- Application middleware cannot absorb volumetric network/Layer-4 DDoS attacks; place the production domain behind Cloudflare or an equivalent WAF/CDN.
- App Check and Turnstile middlewares are wired and tested but remain inactive until their external keys/providers are configured in Firebase and Cloudflare.
