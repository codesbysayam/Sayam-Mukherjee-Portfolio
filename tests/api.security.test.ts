import { afterEach, beforeEach, describe, expect, it } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import express from "express";
import request from "supertest";
import { createApp } from "../server/app.ts";
import {
  SERVER_CONFIG,
  isAllowedOrigin,
  isTurnstileConfigured,
  validateServerEnvironment,
} from "../server/config/env.ts";
import {
  isEmailTransportConfigured,
  sendContactNotification,
} from "../server/services/email.service.ts";
import {
  setTokenVerifierForTesting,
  verifyFirebaseToken,
} from "../server/lib/firebaseAdmin.ts";
import {
  createAppCheckMiddleware,
  setAppCheckVerifierForTesting,
} from "../server/middleware/appCheck.ts";
import { createRateLimiter } from "../server/middleware/rateLimit.ts";
import { isSafeStaticAssetRequest } from "../server/middleware/security.ts";
import { createTurnstileMiddleware } from "../server/middleware/turnstile.ts";
import { resetInMemoryStoreForTests } from "../server/services/firestoreRest.ts";
import { fetchWithTimeout } from "../server/utils/fetchWithTimeout.ts";
import { toSafeHref } from "../src/utils/safeUrl.ts";
import { portfolioUpdateSchema } from "../server/validation/schemas.ts";

const TEST_UA = "Vitest-Security-Suite/1.0";

describe("Portfolio Security, Auth, Validation & Environment API Suite", () => {
  const app = createApp();

  beforeEach(() => {
    resetInMemoryStoreForTests();
    setTokenVerifierForTesting(async (token: string) => {
      if (token === "admin-valid-token") {
        return {
          uid: "uid-admin-sayam",
          email: "wrickbusiness@gmail.com",
          email_verified: true,
          name: "Sayam Mukherjee",
        };
      }
      if (token === "admin-unverified-token") {
        return {
          uid: "uid-unverified",
          email: "wrickbusiness@gmail.com",
          email_verified: false,
        };
      }
      if (token === "non-admin-token") {
        return {
          uid: "uid-stranger",
          email: "stranger@example.com",
          email_verified: true,
        };
      }
      throw new Error("Invalid Firebase token");
    });
  });

  afterEach(() => {
    setTokenVerifierForTesting(null);
    setAppCheckVerifierForTesting(null);
    delete process.env.ADMIN_EMAIL;
    delete process.env.CONTACT_FROM_EMAIL;
    delete process.env.CONTACT_TO_EMAIL;
    delete process.env.TRUST_PROXY_HOPS;
    delete process.env.CORS_ALLOWED_ORIGINS;
    delete process.env.APP_CHECK_ENFORCE;
    delete process.env.FIREBASE_CHECK_REVOKED;
    delete process.env.TURNSTILE_SECRET_KEY;
    delete process.env.TURNSTILE_ENFORCE;
    delete process.env.YOUTUBE_API_KEY;
  });

  describe("Environment Configuration & Credential-Free Email Abstraction", () => {
    it("passes mandatory validation cleanly with zero optional secrets and emits non-blocking optionalWarnings", () => {
      const diag = validateServerEnvironment();
      expect(diag.mandatoryOk).toBe(true);
      expect(diag.missingMandatory).toEqual([]);
      expect(diag.optionalWarnings.length).toBeGreaterThanOrEqual(4);
      expect(isTurnstileConfigured()).toBe(false);
      expect(isEmailTransportConfigured()).toBe(false);
    });

    it("flags missing TURNSTILE_SECRET_KEY as a configuration error only when TURNSTILE_ENFORCE=true", () => {
      process.env.TURNSTILE_ENFORCE = "true";
      delete process.env.TURNSTILE_SECRET_KEY;

      const diag = validateServerEnvironment();
      expect(diag.mandatoryOk).toBe(false);
      expect(diag.missingMandatory.some((m) => m.includes("TURNSTILE_SECRET_KEY"))).toBe(true);
      expect(isTurnstileConfigured()).toBe(false);

      process.env.TURNSTILE_SECRET_KEY = "unit-test-secret";
      const okDiag = validateServerEnvironment();
      expect(okDiag.mandatoryOk).toBe(true);
      expect(isTurnstileConfigured()).toBe(true);
    });

    it("enforces strict production origin matching via isAllowedOrigin without broad preview wildcards", () => {
      expect(isAllowedOrigin("https://sayammukherjee.in", true)).toBe(true);
      expect(isAllowedOrigin("https://www.sayammukherjee.in", true)).toBe(true);
      expect(isAllowedOrigin("http://localhost:3000", true)).toBe(false);
      expect(isAllowedOrigin("https://random-app.run.app", true)).toBe(false);
      expect(isAllowedOrigin("https://arbitrary.googleusercontent.com", true)).toBe(false);
      expect(isAllowedOrigin("http://localhost:3000", false)).toBe(true);
    });

    it("rejects empty Firebase tokens in verifyFirebaseToken", async () => {
      await expect(verifyFirebaseToken("")).rejects.toThrow(/required/i);
      await expect(verifyFirebaseToken("   ")).rejects.toThrow(/required/i);
    });

    it("returns bundled YouTube channel data cleanly with preserved statisticsSource when YOUTUBE_API_KEY is absent", async () => {
      delete process.env.YOUTUBE_API_KEY;
      const ytRes = await request(app).get("/api/youtube/channels");
      expect(ytRes.status).toBe(200);
      expect(ytRes.body.success).toBe(true);
      expect(Array.isArray(ytRes.body.channels)).toBe(true);
      expect(ytRes.body.channels.length).toBeGreaterThanOrEqual(3);
      const obsidian = ytRes.body.channels.find((c: any) => c.id === "obsidianoptics");
      expect(obsidian).toBeDefined();
      expect(obsidian.statisticsSource).toBe("YouTube Studio screenshot snapshot (21 Oct 2026)");
      expect(obsidian.lastChecked).toBe("2026-10-21");
    });

    it("stores fixed non-secret email addresses in SERVER_CONFIG and ignores obsolete email env vars", () => {
      process.env.ADMIN_EMAIL = "override-ignored@example.com";
      process.env.CONTACT_FROM_EMAIL = "ignored-from@example.com";
      process.env.CONTACT_TO_EMAIL = "ignored-to@example.com";

      expect(SERVER_CONFIG).toEqual({
        adminEmail: "wrickbusiness@gmail.com",
        contactToEmail: "sayammukherjee1506@gmail.com",
      });
    });

    it("reports honest disabled email delivery status without throwing when email transport is disabled", async () => {
      const result = await sendContactNotification({
        submissionId: "msg_disabled_1",
        name: "Test Sender",
        email: "sender@example.com",
        subject: "Database-only contact test",
        message: "Testing database persistence with email notifications disabled.",
      });

      expect(result.delivered).toBe(false);
      expect(result.deliveryStatus).toBe("stored_pending_email_config");
      expect(result.provider).toBe("none");
    });
  });

  describe("Public Projection Security", () => {
    it("GET /api/portfolio-data returns only public portfolio fields and never exposes private collections or fabricated personas", async () => {
      const res = await request(app).get("/api/portfolio-data");
      expect(res.status).toBe(200);
      expect(res.body).not.toHaveProperty("messages");
      expect(res.body).not.toHaveProperty("subscribers");
      expect(res.body).not.toHaveProperty("visitors");
      expect(res.body).not.toHaveProperty("otpSimulated");
      expect(JSON.stringify(res.body)).not.toContain("Nathan Drake");
      expect(Array.isArray(res.body.projects)).toBe(true);
      expect(Array.isArray(res.body.testimonials)).toBe(true);
      expect(
        res.body.testimonials.every((t: any) => t.approved === true)
      ).toBe(true);
    });
  });

  describe("Administrative Endpoint Authorization", () => {
    const protectedEndpoints: Array<{ method: "get" | "post" | "patch" | "delete"; path: string; body?: any }> = [
      { method: "get", path: "/api/admin/session" },
      { method: "get", path: "/api/admin/messages" },
      { method: "post", path: "/api/admin/messages/action", body: { id: "msg_1", action: "archive" } },
      { method: "get", path: "/api/admin/subscribers" },
      { method: "post", path: "/api/admin/subscribers/delete", body: { id: "sub_1" } },
      { method: "post", path: "/api/admin/newsletter/broadcast", body: { subject: "Test", body: "Hello world" } },
      { method: "get", path: "/api/admin/testimonials" },
      { method: "post", path: "/api/admin/testimonials/action", body: { id: "test_1", action: "approve" } },
      { method: "get", path: "/api/admin/analytics" },
      { method: "post", path: "/api/portfolio-data/update", body: { achievements: [] } },
      {
        method: "post",
        path: "/api/certificates",
        body: { title: "Cert", issuer: "Org", category: "CERTIFICATIONS", issueDate: "2026" },
      },
      { method: "patch", path: "/api/certificates/cert-1", body: { title: "Updated" } },
      { method: "delete", path: "/api/certificates/cert-1" },
    ];

    it("rejects unauthenticated requests with 401 across all protected routes", async () => {
      const authApp = createApp({ strictRateLimitMax: 50, globalRateLimitMax: 200 });
      for (const ep of protectedEndpoints) {
        const res = await (request(authApp)[ep.method](ep.path) as any)
          .set("User-Agent", TEST_UA)
          .send(ep.body ?? {});
        expect(res.status, `${ep.method.toUpperCase()} ${ep.path}`).toBe(401);
      }
    });

    it("rejects verified non-admin email tokens and unverified admin email tokens with 403", async () => {
      const nonAdminRes = await request(app)
        .get("/api/admin/messages")
        .set("Authorization", "Bearer non-admin-token");
      expect(nonAdminRes.status).toBe(403);

      const unverifiedRes = await request(app)
        .get("/api/admin/messages")
        .set("Authorization", "Bearer admin-unverified-token");
      expect(unverifiedRes.status).toBe(403);
    });

    it("retires legacy simulated OTP login endpoint with 410 Gone", async () => {
      const res = await request(app)
        .post("/api/admin/login")
        .set("User-Agent", TEST_UA)
        .send({ email: "wrickbusiness@gmail.com", password: "test" });
      expect(res.status).toBe(410);
      expect(res.body).not.toHaveProperty("otpSimulated");
      expect(res.body).not.toHaveProperty("tempToken");
    });

    it("allows verified owner token on admin routes and validates subscriber delete IDs", async () => {
      const res = await request(app)
        .get("/api/admin/session")
        .set("Authorization", "Bearer admin-valid-token");
      expect(res.status).toBe(200);
      expect(res.body.authenticated).toBe(true);
      expect(res.body.email).toBe("wrickbusiness@gmail.com");

      const badDelete = await request(app)
        .post("/api/admin/subscribers/delete")
        .set("User-Agent", TEST_UA)
        .set("Authorization", "Bearer admin-valid-token")
        .send({ id: "../etc/passwd" });
      expect(badDelete.status).toBe(400);

      const emptyDelete = await request(app)
        .post("/api/admin/subscribers/delete")
        .set("User-Agent", TEST_UA)
        .set("Authorization", "Bearer admin-valid-token")
        .send({ id: "" });
      expect(emptyDelete.status).toBe(400);
    });
  });

  describe("Contact Form Validation, Rate Limiting & Persistence", () => {
    it("persists valid contact submissions and reports honest delivery status without an external email provider", async () => {
      const contactApp = createApp({ trustProxyHops: false });
      const res = await request(contactApp)
        .post("/api/contact")
        .set("User-Agent", TEST_UA)
        .send({
          name: "Aarav Sharma",
          email: "aarav@example.org",
          topic: "Project Inquiry",
          subject: "Collaboration on YOLOv8 project",
          message: "Hello Sayam, let us collaborate on an open-source computer vision project.",
          clientTimestamp: Date.now() - 5000,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.submissionId).toMatch(/^msg_/);
      expect(res.body.delivered).toBe(false);
      expect(res.body.deliveryStatus).toBe("stored_pending_email_config");

      const adminMsgs = await request(contactApp)
        .get("/api/admin/messages")
        .set("Authorization", "Bearer admin-valid-token");
      expect(adminMsgs.status).toBe(200);
      expect(adminMsgs.body.length).toBe(1);
      expect(adminMsgs.body[0].id).toBe(res.body.submissionId);
    });

    it("rejects honeypot spam, path-traversal attachment names, invalid base64, and >2MB attachments", async () => {
      const contactApp = createApp({ trustProxyHops: false });

      const honeypotRes = await request(contactApp)
        .post("/api/contact")
        .set("User-Agent", TEST_UA)
        .send({
          name: "Bot",
          email: "bot@example.com",
          message: "Spam message body content here.",
          honeypot: "http://spam.example",
        });
      expect(honeypotRes.status).toBe(400);

      const traversalNameRes = await request(contactApp)
        .post("/api/contact")
        .set("User-Agent", TEST_UA)
        .send({
          name: "User",
          email: "user@example.com",
          message: "Message with traversal filename attempt.",
          attachmentName: "../../secret.pdf",
          attachmentMimeType: "application/pdf",
          attachmentData: "JVBERi0xLjQK",
          clientTimestamp: Date.now() - 5000,
        });
      expect(traversalNameRes.status).toBe(400);

      const badBase64Res = await request(contactApp)
        .post("/api/contact")
        .set("User-Agent", TEST_UA)
        .send({
          name: "User",
          email: "user@example.com",
          message: "Message with invalid base64 payload.",
          attachmentName: "notes.txt",
          attachmentMimeType: "text/plain",
          attachmentData: "not-valid-base64!!!$$$",
          clientTimestamp: Date.now() - 5000,
        });
      expect(badBase64Res.status).toBe(400);

      const oversizedAttachment = "A".repeat(3 * 1024 * 1024);
      const largeRes = await request(contactApp)
        .post("/api/contact")
        .set("User-Agent", TEST_UA)
        .send({
          name: "User",
          email: "user@example.com",
          message: "Message with oversized attachment bytes.",
          attachmentName: "portfolio.pdf",
          attachmentMimeType: "application/pdf",
          attachmentData: oversizedAttachment,
          clientTimestamp: Date.now() - 5000,
        });
      expect([400, 413]).toContain(largeRes.status);
    });

    it("ignores spoofed X-Forwarded-For headers when trust proxy is disabled (default) and throttles after 5 requests", async () => {
      const contactApp = createApp({ trustProxyHops: false });
      for (let i = 0; i < 5; i++) {
        const okRes = await request(contactApp)
          .post("/api/contact")
          .set("User-Agent", TEST_UA)
          // Rotating spoofed IP on every request must NOT bypass the limiter
          .set("X-Forwarded-For", `203.0.113.${10 + i}`)
          .send({
            name: "Rate Test",
            email: "rate@example.com",
            message: `Inquiry attempt number ${i + 1} valid payload.`,
            clientTimestamp: Date.now() - 5000,
          });
        expect(okRes.status).toBe(200);
        expect(okRes.headers["ratelimit-limit"]).toBe("5");
        expect(okRes.headers["ratelimit-remaining"]).toBe(String(4 - i));
      }

      const throttled = await request(contactApp)
        .post("/api/contact")
        .set("User-Agent", TEST_UA)
        .set("X-Forwarded-For", "198.51.100.250")
        .send({
          name: "Rate Test",
          email: "rate@example.com",
          message: "Sixth inquiry with spoofed IP that must still be rate limited.",
          clientTimestamp: Date.now() - 5000,
        });
      expect(throttled.status).toBe(429);
      expect(throttled.headers["retry-after"]).toBeDefined();
    });
  });

  describe("Layered Security Middleware Controls (CORS, Headers, Parsing, Errors, App Check, Turnstile, Static Guard)", () => {
    it("strips X-Powered-By, adds X-Request-ID and security headers, and enforces no-store on /api/health", async () => {
      const res = await request(app).get("/api/health");
      expect(res.status).toBe(200);
      expect(res.headers["x-powered-by"]).toBeUndefined();
      expect(res.headers["x-request-id"]).toBeTruthy();
      expect(res.headers["x-content-type-options"]).toBe("nosniff");
      expect(res.headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
      expect(res.headers["cache-control"]).toBe("no-store");
    });

    it("enforces strict CORS origin allowlist and validates preflight methods and headers", async () => {
      const allowedRes = await request(app)
        .get("/api/health")
        .set("Origin", "https://sayammukherjee.in");
      expect(allowedRes.status).toBe(200);
      expect(allowedRes.headers["access-control-allow-origin"]).toBe(
        "https://sayammukherjee.in"
      );
      expect(allowedRes.headers["access-control-allow-origin"]).not.toBe("*");
      expect(allowedRes.headers["vary"]).toContain("Origin");

      const deniedRes = await request(app)
        .get("/api/health")
        .set("Origin", "https://evil.example");
      expect(deniedRes.status).toBe(403);

      const goodPreflight = await request(app)
        .options("/api/contact")
        .set("Origin", "https://www.sayammukherjee.in")
        .set("Access-Control-Request-Method", "POST")
        .set("Access-Control-Request-Headers", "Content-Type, Authorization");
      expect(goodPreflight.status).toBe(204);
      expect(goodPreflight.headers["access-control-allow-origin"]).toBe(
        "https://www.sayammukherjee.in"
      );

      const badMethodPreflight = await request(app)
        .options("/api/contact")
        .set("Origin", "https://sayammukherjee.in")
        .set("Access-Control-Request-Method", "TRACE");
      expect(badMethodPreflight.status).toBe(403);

      const badHeaderPreflight = await request(app)
        .options("/api/contact")
        .set("Origin", "https://sayammukherjee.in")
        .set("Access-Control-Request-Method", "POST")
        .set("Access-Control-Request-Headers", "X-Untrusted-Header");
      expect(badHeaderPreflight.status).toBe(403);
    });

    it("returns structured JSON for invalid JSON (400), oversized body (413), unsupported Content-Type (415), and unknown API routes (404)", async () => {
      const badJson = await request(app)
        .post("/api/newsletter/subscribe")
        .set("User-Agent", TEST_UA)
        .set("Content-Type", "application/json")
        .send("{bad json");
      expect(badJson.status).toBe(400);
      expect(badJson.body.error).toBe("Invalid JSON payload");
      expect(JSON.stringify(badJson.body)).not.toContain("SyntaxError");

      const oversizedBody = await request(app)
        .post("/api/newsletter/subscribe")
        .set("User-Agent", TEST_UA)
        .set("Content-Type", "application/json")
        .send({ email: "a@b.com", padding: "x".repeat(4.2 * 1024 * 1024) });
      expect(oversizedBody.status).toBe(413);
      expect(JSON.stringify(oversizedBody.body)).not.toContain("node_modules");

      const wrongContentType = await request(app)
        .post("/api/newsletter/subscribe")
        .set("User-Agent", TEST_UA)
        .set("Content-Type", "text/plain")
        .send("hello=world");
      expect(wrongContentType.status).toBe(415);

      const notFound = await request(app).get("/api/does-not-exist");
      expect(notFound.status).toBe(404);
      expect(notFound.body.error).toBe("Endpoint not found");
    });

    it("fails closed with 503 when bounded rate limiter reaches maxKeys capacity", async () => {
      const miniApp = express();
      miniApp.set("trust proxy", 1);
      miniApp.use(
        createRateLimiter({
          windowMs: 60_000,
          max: 5,
          maxKeys: 2,
          message: "Limited",
        })
      );
      miniApp.get("/ping", (_req, res) => res.json({ ok: true }));

      expect((await request(miniApp).get("/ping").set("X-Forwarded-For", "10.0.0.1")).status).toBe(200);
      expect((await request(miniApp).get("/ping").set("X-Forwarded-For", "10.0.0.2")).status).toBe(200);
      const saturated = await request(miniApp).get("/ping").set("X-Forwarded-For", "10.0.0.3");
      expect(saturated.status).toBe(503);
      expect(saturated.headers["retry-after"]).toBeDefined();
    });

    it("enforces strict rate limiter on sensitive prefixes (/api/admin, /api/assistant)", async () => {
      const strictApp = createApp({ strictRateLimitMax: 2, globalRateLimitMax: 100 });
      expect(
        (await request(strictApp).post("/api/assistant/chat").set("User-Agent", TEST_UA).send({ message: "Hi", stream: false })).status
      ).toBe(200);
      expect(
        (await request(strictApp).post("/api/assistant/chat").set("User-Agent", TEST_UA).send({ message: "Hi again", stream: false })).status
      ).toBe(200);
      const blocked = await request(strictApp)
        .post("/api/assistant/chat")
        .set("User-Agent", TEST_UA)
        .send({ message: "Third", stream: false });
      expect(blocked.status).toBe(429);
      expect(blocked.headers["retry-after"]).toBeDefined();
    });

    it("verifies Firebase App Check tokens cryptographically when enforcement is enabled", async () => {
      setAppCheckVerifierForTesting(async (token) => {
        if (token === "valid-appcheck") return { appId: "1:123:web:abc" };
        throw new Error("Invalid App Check");
      });

      const miniApp = express();
      miniApp.use(createAppCheckMiddleware({ enforce: true }));
      miniApp.get("/check", (_req, res) => res.json({ ok: true }));

      expect((await request(miniApp).get("/check")).status).toBe(401);
      expect(
        (await request(miniApp).get("/check").set("X-Firebase-AppCheck", "bad")).status
      ).toBe(401);
      expect(
        (await request(miniApp).get("/check").set("X-Firebase-AppCheck", "valid-appcheck")).status
      ).toBe(200);
    });

    it("verifies Cloudflare Turnstile fail-closed behavior when enforced", async () => {
      const unconfigured = express();
      unconfigured.use(express.json());
      unconfigured.post("/submit", createTurnstileMiddleware({ enforce: true, secretKey: "" }), (_req, res) =>
        res.json({ ok: true })
      );
      expect((await request(unconfigured).post("/submit").send({ turnstileToken: "abc" })).status).toBe(503);

      const mockFetch = async (_url: any, init: any) => {
        const params = new URLSearchParams(String(init?.body || ""));
        const resp = params.get("response");
        if (resp === "good-token") {
          return new Response(
            JSON.stringify({ success: true, hostname: "sayammukherjee.in" }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        if (resp === "wrong-host") {
          return new Response(
            JSON.stringify({ success: true, hostname: "attacker.example" }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(JSON.stringify({ success: false }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      };

      const configured = express();
      configured.use(express.json());
      configured.post(
        "/submit",
        createTurnstileMiddleware({
          enforce: true,
          secretKey: "test-secret",
          allowedHostnames: ["sayammukherjee.in"],
          fetchImpl: mockFetch as typeof fetch,
        }),
        (_req, res) => res.json({ ok: true })
      );

      expect((await request(configured).post("/submit").send({})).status).toBe(400);
      expect((await request(configured).post("/submit").send({ turnstileToken: "wrong-host" })).status).toBe(400);
      expect((await request(configured).post("/submit").send({ turnstileToken: "invalid" })).status).toBe(400);
      expect((await request(configured).post("/submit").send({ turnstileToken: "good-token" })).status).toBe(200);
    });

    it("blocks traversal, dotfiles, and symlink escapes in static asset guard", () => {
      const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), "portfolio-sec-"));
      const rootDir = path.join(tmpBase, "public");
      const docsDir = path.join(rootDir, "documents");
      const outsideDir = path.join(tmpBase, "outside");
      fs.mkdirSync(docsDir, { recursive: true });
      fs.mkdirSync(outsideDir, { recursive: true });
      fs.writeFileSync(path.join(docsDir, "resume.pdf"), "pdf");
      fs.writeFileSync(path.join(docsDir, ".env"), "SECRET=1");
      fs.writeFileSync(path.join(outsideDir, "secret.txt"), "topsecret");
      const linkPath = path.join(docsDir, "escape.txt");
      fs.symlinkSync(path.join(outsideDir, "secret.txt"), linkPath);

      try {
        const realRoot = fs.realpathSync(rootDir);
        expect(isSafeStaticAssetRequest("/documents/resume.pdf", rootDir, realRoot)).toBe(true);
        expect(isSafeStaticAssetRequest("/documents/../outside/secret.txt", rootDir, realRoot)).toBe(false);
        expect(isSafeStaticAssetRequest("/documents/.env", rootDir, realRoot)).toBe(false);
        expect(isSafeStaticAssetRequest("/documents/escape.txt", rootDir, realRoot)).toBe(false);
        expect(isSafeStaticAssetRequest("/documents/a\\b.pdf", rootDir, realRoot)).toBe(false);
      } finally {
        fs.rmSync(tmpBase, { recursive: true, force: true });
      }
    });
  });

  describe("Newsletter, Testimonials, Certificates CRUD & Honest Analytics", () => {
    it("deduplicates newsletter subscribers deterministically", async () => {
      const first = await request(app)
        .post("/api/newsletter/subscribe")
        .set("User-Agent", TEST_UA)
        .send({ email: "Reader@Example.com" });
      expect(first.status).toBe(200);
      expect(first.body.already).toBe(false);

      const second = await request(app)
        .post("/api/newsletter/subscribe")
        .set("User-Agent", TEST_UA)
        .send({ email: "reader@example.com" });
      expect(second.status).toBe(200);
      expect(second.body.already).toBe(true);
    });

    it("keeps newly submitted testimonials pending until admin approves them", async () => {
      const submitRes = await request(app)
        .post("/api/testimonials")
        .set("User-Agent", TEST_UA)
        .send({
          name: "Priya Sen",
          role: "Hackathon Teammate",
          content: "Consistent, fast, and thorough full-stack engineering.",
        });
      expect(submitRes.status).toBe(201);
      expect(submitRes.body.pendingApproval).toBe(true);
      const createdId = submitRes.body.testimonial.id;

      // Not visible on public endpoint yet
      const pubBefore = await request(app).get("/api/portfolio-data");
      expect(pubBefore.body.testimonials.some((t: any) => t.id === createdId)).toBe(false);

      // Visible to admin & approvable
      const approveRes = await request(app)
        .post("/api/admin/testimonials/action")
        .set("User-Agent", TEST_UA)
        .set("Authorization", "Bearer admin-valid-token")
        .send({ id: createdId, action: "approve" });
      expect(approveRes.status).toBe(200);

      const pubAfter = await request(app).get("/api/portfolio-data");
      expect(pubAfter.body.testimonials.some((t: any) => t.id === createdId)).toBe(true);
    });

    it("supports full admin CRUD on /api/certificates", async () => {
      const created = await request(app)
        .post("/api/certificates")
        .set("User-Agent", TEST_UA)
        .set("Authorization", "Bearer admin-valid-token")
        .send({
          title: "Distributed Systems Specialization",
          issuer: "Coursera",
          category: "CERTIFICATIONS",
          issueDate: "2026-04",
          skills: ["Distributed Systems", "Go"],
        });
      expect(created.status).toBe(201);
      const id = created.body.id;

      const updated = await request(app)
        .patch(`/api/certificates/${encodeURIComponent(id)}`)
        .set("User-Agent", TEST_UA)
        .set("Authorization", "Bearer admin-valid-token")
        .send({ issuer: "Coursera Verified", featured: true });
      expect(updated.status).toBe(200);
      expect(updated.body.issuer).toBe("Coursera Verified");
      expect(updated.body.featured).toBe(true);

      const del = await request(app)
        .delete(`/api/certificates/${encodeURIComponent(id)}`)
        .set("User-Agent", TEST_UA)
        .set("Authorization", "Bearer admin-valid-token");
      expect(del.status).toBe(200);

      const afterGet = await request(app).get(`/api/certificates/${encodeURIComponent(id)}`);
      expect(afterGet.status).toBe(404);
    });

    it("computes honest zero analytics initially and updates from real telemetry beacons", async () => {
      const emptyLive = await request(app).get("/api/analytics/live");
      expect(emptyLive.status).toBe(200);
      expect(emptyLive.body.totalVisits).toBe(0);
      expect(emptyLive.body).not.toHaveProperty("sessionId");
      expect(emptyLive.body).not.toHaveProperty("events");

      const emptySummary = await request(app)
        .get("/api/admin/analytics")
        .set("Authorization", "Bearer admin-valid-token");
      expect(emptySummary.status).toBe(200);
      expect(emptySummary.body.totalVisits).toBe(0);
      expect(emptySummary.body.avgDurationSec).toBe(0);
      expect(emptySummary.body.countryChart).toEqual([]);

      const visitRes = await request(app)
        .post("/api/analytics/visit")
        .set("User-Agent", TEST_UA)
        .send({
          eventType: "page_view",
          sessionId: "sess_real_1",
          page: "PROJECTS Page",
          device: "Desktop",
          source: "GitHub",
          durationSec: 0,
        });
      expect(visitRes.status).toBe(200);
      expect(visitRes.body.totalVisits).toBe(1);

      await request(app)
        .post("/api/analytics/visit")
        .set("User-Agent", TEST_UA)
        .send({
          eventType: "session_duration",
          sessionId: "sess_real_1",
          page: "PROJECTS Page",
          device: "Desktop",
          source: "GitHub",
          durationSec: 45,
        });

      const updatedLive = await request(app).get("/api/analytics/live");
      expect(updatedLive.status).toBe(200);
      expect(updatedLive.body.totalVisits).toBe(1);

      const liveSummary = await request(app)
        .get("/api/admin/analytics")
        .set("Authorization", "Bearer admin-valid-token");
      expect(liveSummary.status).toBe(200);
      expect(liveSummary.body.totalVisits).toBe(1);
      expect(liveSummary.body.uniqueSessions).toBe(1);
      expect(liveSummary.body.avgDurationSec).toBe(45);
      expect(liveSummary.body.sourceChart).toEqual([{ name: "GitHub", value: 1 }]);
    });
  });

  describe("Provider-Neutral Portfolio Assistant Boundary (/api/assistant/chat & Aliases)", () => {
    it("responds cleanly on POST /api/assistant/chat as well as compatibility aliases /api/assistant and /api/gemini/chat", async () => {
      const endpoints = ["/api/assistant/chat", "/api/assistant", "/api/gemini/chat"];
      for (const endpoint of endpoints) {
        const res = await request(app)
          .post(endpoint)
          .set("User-Agent", TEST_UA)
          .send({ message: "Tell me about OPERON", stream: false });
        expect(res.status, `POST ${endpoint}`).toBe(200);
        expect(typeof res.body.text).toBe("string");
        expect(res.body.text.length).toBeGreaterThan(20);
        expect(res.body.provider).toBe("portfolio-knowledge-engine");
      }
    });

    it("rejects empty messages (400) and oversized messages (413) on /api/assistant/chat", async () => {
      const emptyRes = await request(app)
        .post("/api/assistant/chat")
        .set("User-Agent", TEST_UA)
        .send({ message: "   ", stream: false });
      expect(emptyRes.status).toBe(400);

      const longRes = await request(app)
        .post("/api/assistant/chat")
        .set("User-Agent", TEST_UA)
        .send({ message: "A".repeat(4001), stream: false });
      expect(longRes.status).toBe(413);
    });
  });

  describe("Hardened Defense-in-Depth Security Controls", () => {
    it("disables /api/export-project with 410 Gone and removes source archive & adm-zip", async () => {
      const resGet = await request(app).get("/api/export-project");
      expect(resGet.status).toBe(410);
      expect(resGet.headers["cache-control"]).toBe("no-store");

      const resPost = await request(app)
        .post("/api/export-project")
        .set("User-Agent", TEST_UA)
        .send({});
      expect(resPost.status).toBe(410);

      expect(fs.existsSync(path.resolve("public/portfolio_source.tar.gz"))).toBe(false);
      const pkgJson = JSON.parse(fs.readFileSync(path.resolve("package.json"), "utf8"));
      expect(pkgJson.dependencies?.["adm-zip"]).toBeUndefined();
      expect(pkgJson.devDependencies?.["adm-zip"]).toBeUndefined();
    });

    it("enforces POST-only admin authorization on /api/github/sync", async () => {
      const getRes = await request(app).get("/api/github/sync");
      expect(getRes.status).toBe(405);
      expect(getRes.headers["allow"]).toBe("POST");

      const unauthPost = await request(app)
        .post("/api/github/sync")
        .set("User-Agent", TEST_UA)
        .send({});
      expect(unauthPost.status).toBe(401);

      const nonAdminPost = await request(app)
        .post("/api/github/sync")
        .set("User-Agent", TEST_UA)
        .set("Authorization", "Bearer non-admin-token")
        .send({});
      expect(nonAdminPost.status).toBe(403);
    });

    it("blocks invalid certificate IDs with 400 on GET, PATCH, and DELETE", async () => {
      const badId = "bad..id!%20$";
      const getRes = await request(app).get(`/api/certificates/${badId}`);
      expect(getRes.status).toBe(400);

      const patchRes = await request(app)
        .patch(`/api/certificates/${badId}`)
        .set("User-Agent", TEST_UA)
        .set("Authorization", "Bearer admin-valid-token")
        .send({ title: "Nope" });
      expect(patchRes.status).toBe(400);

      const delRes = await request(app)
        .delete(`/api/certificates/${badId}`)
        .set("User-Agent", TEST_UA)
        .set("Authorization", "Bearer admin-valid-token");
      expect(delRes.status).toBe(400);
    });

    it("blocks known scanner user agents on /api and empty User-Agent on API writes", async () => {
      const scannerRes = await request(app)
        .get("/api/health")
        .set("User-Agent", "sqlmap/1.7#stable");
      expect(scannerRes.status).toBe(403);

      const emptyUaWrite = await request(app)
        .post("/api/newsletter/subscribe")
        .set("User-Agent", "")
        .send({ email: "test@example.com" });
      expect(emptyUaWrite.status).toBe(403);
    });

    it("emits COOP, DNS-prefetch-off, and CSP Report-Only headers without X-Powered-By", async () => {
      const res = await request(app).get("/api/health");
      expect(res.headers["x-powered-by"]).toBeUndefined();
      expect(res.headers["cross-origin-opener-policy"]).toBe("same-origin-allow-popups");
      expect(res.headers["x-dns-prefetch-control"]).toBe("off");
      expect(res.headers["content-security-policy-report-only"]).toBeTruthy();
    });

    it("enforces tighter 128kb JSON body limit on general API routes while retaining 3mb on /api/contact", async () => {
      const mediumPayload = { email: "a@b.com", extra: "x".repeat(200 * 1024) };
      const blockedOnNewsletter = await request(app)
        .post("/api/newsletter/subscribe")
        .set("User-Agent", TEST_UA)
        .set("Content-Type", "application/json")
        .send(mediumPayload);
      expect(blockedOnNewsletter.status).toBe(413);

      const allowedOnContact = await request(app)
        .post("/api/contact")
        .set("User-Agent", TEST_UA)
        .set("Content-Type", "application/json")
        .send({
          name: "Size Test",
          email: "size@example.com",
          message: "Checking contact attachment route body allowance.",
          clientTimestamp: Date.now() - 5000,
          attachmentName: "sample.txt",
          attachmentMimeType: "text/plain",
          attachmentData: Buffer.from("x".repeat(200 * 1024)).toString("base64"),
        });
      expect(allowedOnContact.status).not.toBe(413);
    });

    it("rejects unsafe URL schemes and malformed targets in toSafeHref", () => {
      expect(toSafeHref("https://sayammukherjee.in/projects")).toBe("https://sayammukherjee.in/projects");
      expect(toSafeHref("http://example.com")).toBe("http://example.com");
      expect(toSafeHref("mailto:sayam@example.com")).toBe("mailto:sayam@example.com");
      expect(toSafeHref("/documents/resume.pdf")).toBe("/documents/resume.pdf");

      expect(toSafeHref("javascript:alert(1)")).toBeNull();
      expect(toSafeHref("JaVaScRiPt:alert(1)")).toBeNull();
      expect(toSafeHref("data:text/html,<script>alert(1)</script>")).toBeNull();
      expect(toSafeHref("vbscript:msgbox(1)")).toBeNull();
      expect(toSafeHref("//evil.example/payload")).toBeNull();
      expect(toSafeHref("https://user:pass@evil.example")).toBeNull();
      expect(toSafeHref("/path\\evil")).toBeNull();
      expect(toSafeHref("https://example.com/\u0000evil")).toBeNull();
    });

    it("rejects prototype pollution keys and overly deep nested payloads in portfolioUpdateSchema", () => {
      const polluted = JSON.parse('{"achievements":[{"__proto__":{"polluted":true}}]}');
      const pollutedResult = portfolioUpdateSchema.safeParse(polluted);
      expect(pollutedResult.success).toBe(false);

      let deep: any = { value: "leaf" };
      for (let i = 0; i < 10; i++) {
        deep = { nested: deep };
      }
      const deepResult = portfolioUpdateSchema.safeParse({ achievements: [deep] });
      expect(deepResult.success).toBe(false);
    });

    it("enforces strict 20 req/min rate limit on /api/assistant/chat (429)", async () => {
      const rlApp = createApp({ trustProxyHops: false });
      for (let i = 0; i < 20; i++) {
        const res = await request(rlApp)
          .post("/api/assistant/chat")
          .set("User-Agent", TEST_UA)
          .send({ message: `Ping ${i}`, stream: false });
        expect(res.status, `request ${i + 1}`).toBe(200);
      }
      const throttled = await request(rlApp)
        .post("/api/assistant/chat")
        .set("User-Agent", TEST_UA)
        .send({ message: "Ping 21", stream: false });
      expect(throttled.status).toBe(429);
      expect(throttled.headers["retry-after"]).toBeDefined();
    });

    it("aborts hung upstream fetches cleanly via fetchWithTimeout", async () => {
      const server = express();
      server.get("/slow", (_req, _res) => {
        // Intentionally never responds
      });
      const listener = await new Promise<import("http").Server>((resolve) => {
        const s = server.listen(0, "127.0.0.1", () => resolve(s));
      });
      const address = listener.address() as import("net").AddressInfo;
      try {
        await expect(
          fetchWithTimeout(`http://127.0.0.1:${address.port}/slow`, {}, 100)
        ).rejects.toThrow();
      } finally {
        listener.close();
      }
    });
  });
});
