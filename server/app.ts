import express from "express";
import { env } from "./config/env.ts";
import { assistantHandler } from "./routes/assistant.ts";
import { getAllChannelsHandler } from "./routes/youtube.ts";
import { createPortfolioRouter } from "./routes/portfolio.routes.ts";
import { createCertificatesRouter } from "./routes/certificates.routes.ts";
import { createCommunicationsRouter } from "./routes/communications.routes.ts";
import { createAdminRouter } from "./routes/admin.routes.ts";
import { createTelemetryRouter } from "./routes/telemetry.routes.ts";

export function createApp() {
  const app = express();

  // Bounded JSON limit (max 4mb to accommodate optional <=2MB contact attachment metadata safely)
  app.use(express.json({ limit: "4mb" }));

  // Production HTTPS and Security Headers (preserve iframe compatibility for AI Studio preview)
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()"
    );

    const host = String(req.headers.host || "").toLowerCase();
    const isPreviewOrLocal =
      !env.isProduction ||
      Boolean(process.env.DEFAULT_APP_PORT) ||
      host.includes("localhost") ||
      host.includes("127.0.0.1") ||
      host.includes(".run.app");

    if (isPreviewOrLocal) {
      res.setHeader(
        "Content-Security-Policy",
        "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com"
      );
    } else {
      res.setHeader("X-Frame-Options", "SAMEORIGIN");
      res.setHeader(
        "Strict-Transport-Security",
        "max-age=31536000; includeSubDomains"
      );
      res.setHeader("Content-Security-Policy", "upgrade-insecure-requests");
    }
    next();
  });

  // Health Check
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // Domain API Routers
  app.use(createPortfolioRouter());
  app.use(createCertificatesRouter());
  app.use(createCommunicationsRouter());
  app.use(createAdminRouter());
  app.use(createTelemetryRouter());

  // Knowledge-Grounded Portfolio Guide & YouTube Channels
  app.post("/api/assistant/chat", assistantHandler);
  app.post("/api/assistant", assistantHandler);
  app.post("/api/gemini/chat", assistantHandler);
  app.get("/api/youtube/channels", getAllChannelsHandler);

  // Unmatched API endpoint 404 handler (prevents falling through to SPA HTML)
  app.all("/api/*", (req, res) => {
    res.status(404).json({ error: "Endpoint not found", path: req.path });
  });

  return app;
}
