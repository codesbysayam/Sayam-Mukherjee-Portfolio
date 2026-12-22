import express from "express";
import {
  applyErrorGuards,
  applySecurityHardening,
  type SecurityOptions,
} from "./middleware/security.ts";
import { assistantHandler } from "./routes/assistant.ts";
import { getAllChannelsHandler } from "./routes/youtube.ts";
import { createPortfolioRouter } from "./routes/portfolio.routes.ts";
import { createCertificatesRouter } from "./routes/certificates.routes.ts";
import { createCommunicationsRouter } from "./routes/communications.routes.ts";
import { createAdminRouter } from "./routes/admin.routes.ts";
import { createTelemetryRouter } from "./routes/telemetry.routes.ts";

export function createApp(securityOptions?: SecurityOptions) {
  const app = express();

  // Security headers, trust proxy, strict CORS allowlist, Content-Type checks & rate limiting
  applySecurityHardening(app, securityOptions);

  // Route-scoped 3 MB limit strictly for /api/contact attachments (registered before global limit)
  app.use("/api/contact", express.json({ limit: "3mb", strict: true }));

  // Bounded 128 KB global JSON limit for all other API routes
  app.use(express.json({ limit: "128kb", strict: true }));

  // Health Check
  app.get("/api/health", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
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

  // Unmatched API 404 fallback + central JSON error handler
  applyErrorGuards(app);

  return app;
}
