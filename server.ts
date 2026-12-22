import express from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { env, logEnvironmentDiagnostics, validateServerEnvironment } from "./server/config/env.ts";
import { createApp } from "./server/app.ts";
import { isSafeStaticAssetRequest } from "./server/middleware/security.ts";
import { CACHE_TTL_MS, getDynamicGitHubSnapshot } from "./server/routes/telemetry.routes.ts";

const app = createApp();
export default app;

async function startServer() {
  if (env.isServerless || env.isTest) {
    return;
  }

  const diag = validateServerEnvironment();
  logEnvironmentDiagnostics();
  if (!diag.mandatoryOk) {
    console.warn(
      "[Startup] Mandatory server configuration incomplete — verify firebase-applet-config.json."
    );
  }

  const httpServer = http.createServer(app);
  // Bounded HTTP timeouts mitigate slow-header and slow-body resource exhaustion
  httpServer.headersTimeout = 15_000;
  httpServer.requestTimeout = 30_000;
  httpServer.keepAliveTimeout = 5_000;

  // Guard /documents and /images with dotfile, traversal, and realpath symlink containment checks
  const staticRoot = env.isProduction
    ? path.resolve(process.cwd(), "dist")
    : path.resolve(process.cwd(), "public");
  const realStaticRoot = fs.existsSync(staticRoot)
    ? fs.realpathSync(staticRoot)
    : staticRoot;

  const BLOCKED_STATIC_EXT_PATTERN = /\.(tar\.gz|tgz|zip|gz|bak|sql|env|pem|key|p12|map|log)$/i;
  const safeDecodePath = (raw: string): string | null => {
    let current = raw;
    for (let i = 0; i < 3; i++) {
      try {
        const next = decodeURIComponent(current);
        if (next === current) return current;
        current = next;
      } catch {
        return null;
      }
    }
    return null;
  };

  app.use((req, res, next) => {
    if (req.path.startsWith("/api/")) {
      return next();
    }
    const rawPath = req.originalUrl.split("?")[0];
    const decoded = safeDecodePath(rawPath);
    if (decoded === null) {
      return res.status(400).json({ error: "Invalid request path" });
    }
    if (
      decoded.includes("\0") ||
      decoded.includes("\\") ||
      /(^|\/)\.\.(\/|$)/.test(decoded)
    ) {
      return res.status(404).json({ error: "Resource not found" });
    }
    const isViteDevDep =
      !env.isProduction &&
      /^\/node_modules\/\.vite\/deps\/[@a-zA-Z0-9._-]+\.(?:js|mjs|css|wasm|js\.map)$/i.test(
        decoded
      );
    if (
      !isViteDevDep &&
      (/(^|\/)\.[^/]+/.test(decoded) || BLOCKED_STATIC_EXT_PATTERN.test(decoded))
    ) {
      return res.status(404).json({ error: "Resource not found" });
    }
    if (rawPath.startsWith("/documents/") || rawPath.startsWith("/images/")) {
      if (!isSafeStaticAssetRequest(decoded, staticRoot, realStaticRoot)) {
        return res.status(404).json({
          error: "Document or static asset not found",
        });
      }
    }
    return next();
  });

  if (!env.isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: { server: httpServer },
        host: "0.0.0.0",
        port: env.port,
        allowedHosts: true,
        hmr: env.disableHmr ? false : { server: httpServer },
        ...(env.disableHmr ? { ws: false as const } : {}),
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), "dist");
    const indexHtml = path.join(distPath, "index.html");
    if (!fs.existsSync(indexHtml)) {
      throw new Error(
        `Production build missing ${indexHtml}. Run "npm run build" before starting in production mode.`
      );
    }
    app.use(
      express.static(distPath, {
        dotfiles: "deny",
        index: false,
      })
    );
    app.use((req, res, next) => {
      if (req.path.startsWith("/api/")) {
        return next();
      }
      if (req.method !== "GET" && req.method !== "HEAD") {
        return res.status(405).json({ error: "Method not allowed" });
      }
      return res.sendFile(indexHtml);
    });
  }

  getDynamicGitHubSnapshot(true).catch((e) =>
    console.warn("Initial GitHub warmup error:", e)
  );
  const syncInterval = setInterval(() => {
    getDynamicGitHubSnapshot(true).catch((e) =>
      console.warn("Periodic GitHub sync error:", e)
    );
  }, CACHE_TTL_MS);
  syncInterval.unref?.();

  let shuttingDown = false;
  const shutdown = (reason: string, exitCode: number) => {
    if (shuttingDown) return;
    shuttingDown = true;
    clearInterval(syncInterval);
    console.error(`[Server] Initiating graceful shutdown (${reason}), exitCode=${exitCode}`);

    const forceTimer = setTimeout(() => {
      console.error("[Server] Graceful shutdown timed out; forcing exit.");
      process.exit(exitCode || 1);
    }, 10_000);
    forceTimer.unref?.();

    httpServer.close(() => {
      clearTimeout(forceTimer);
      process.exit(exitCode);
    });
  };

  process.on("SIGTERM", () => shutdown("SIGTERM", 0));
  process.on("SIGINT", () => shutdown("SIGINT", 0));
  process.on("uncaughtException", (err) => {
    console.error("[Server] Uncaught exception:", err?.name || "Error", err?.message || err);
    shutdown("uncaughtException", 1);
  });
  process.on("unhandledRejection", (reason) => {
    console.error("[Server] Unhandled promise rejection:", reason);
    shutdown("unhandledRejection", 1);
  });

  httpServer.on("error", (err: any) => {
    if (err.code === "EADDRINUSE" && !env.isProduction) {
      console.warn(
        `[Server] Port ${env.port} already bound or transitioning. Dev server process remains resilient.`
      );
      return;
    }
    console.error("[Server] Fatal HTTP server error:", err);
    shutdown("httpServerError", 1);
  });

  httpServer.listen(env.port, "0.0.0.0", () => {
    console.log(`Server running on port ${env.port}`);
  });
}

if (!env.isServerless && !env.isTest) {
  startServer().catch((err) => {
    console.error("[Startup] Failed to start server:", err);
    process.exit(1);
  });
}
