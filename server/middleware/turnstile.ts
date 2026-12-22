import type { Request, Response, NextFunction } from "express";
import { env, securityConfig } from "../config/env.ts";
import { fetchWithTimeout } from "../utils/fetchWithTimeout.ts";

export interface TurnstileOptions {
  enforce?: boolean;
  secretKey?: string;
  allowedHostnames?: string[];
  fetchImpl?: typeof fetch;
}

interface TurnstileVerifyResponse {
  success?: boolean;
  hostname?: string;
  "error-codes"?: string[];
}

const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

function buildDefaultAllowedHostnames(): Set<string> {
  const hosts = new Set<string>(["sayammukherjee.in", "www.sayammukherjee.in"]);
  try {
    const parsed = new URL(env.appUrl);
    if (parsed.hostname) hosts.add(parsed.hostname.toLowerCase());
  } catch {
    // Ignore malformed APP_URL
  }
  return hosts;
}

/**
 * Server-side Cloudflare Turnstile verification middleware.
 *
 * When `TURNSTILE_ENFORCE=true` (or `options.enforce === true`), this middleware
 * fails closed: missing server secret, missing/invalid token, hostname mismatch,
 * or upstream verification errors all reject the request.
 *
 * Until Turnstile site/secret keys are provisioned and `TURNSTILE_ENFORCE=true`
 * is set, requests pass through safely without disrupting existing forms.
 */
export function createTurnstileMiddleware(options: TurnstileOptions = {}) {
  return async function verifyTurnstile(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    const enforce = options.enforce ?? securityConfig.turnstileEnforce;

    if (!enforce) {
      next();
      return;
    }

    const secretKey = (options.secretKey ?? securityConfig.turnstileSecretKey).trim();

    if (!secretKey) {
      res.status(503).json({
        error: "Human verification is temporarily unavailable.",
      });
      return;
    }

    const body = req.body && typeof req.body === "object" ? req.body : {};
    const token = String(
      (body as Record<string, unknown>).turnstileToken ??
        (body as Record<string, unknown>)["cf-turnstile-response"] ??
        ""
    ).trim();

    if (!token || token.length > 2048) {
      res.status(400).json({
        error: "Verification challenge token is missing or invalid.",
      });
      return;
    }

    const allowedHostnames = options.allowedHostnames
      ? new Set(options.allowedHostnames.map((h) => h.toLowerCase()))
      : buildDefaultAllowedHostnames();

    const requestInit: RequestInit = {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    };

    try {
      const formData = new URLSearchParams();
      formData.set("secret", secretKey);
      formData.set("response", token);
      if (req.ip) {
        formData.set("remoteip", req.ip);
      }
      requestInit.body = formData.toString();

      const verifyRes = options.fetchImpl
        ? await options.fetchImpl(TURNSTILE_VERIFY_URL, {
            ...requestInit,
            signal: AbortSignal.timeout(5000),
          })
        : await fetchWithTimeout(TURNSTILE_VERIFY_URL, requestInit, 5000);

      if (!verifyRes.ok) {
        res.status(503).json({
          error: "Human verification service unavailable. Please retry.",
        });
        return;
      }

      const data = (await verifyRes.json()) as TurnstileVerifyResponse;
      const hostname = String(data.hostname || "").toLowerCase();

      if (!data.success || (hostname && !allowedHostnames.has(hostname))) {
        res.status(400).json({
          error: "Human verification failed. Please retry the challenge.",
        });
        return;
      }

      if (!hostname) {
        res.status(400).json({
          error: "Human verification failed. Invalid response metadata.",
        });
        return;
      }

      next();
    } catch {
      res.status(503).json({
        error: "Human verification timed out. Please retry.",
      });
    }
  };
}

export const verifyTurnstile = createTurnstileMiddleware();
