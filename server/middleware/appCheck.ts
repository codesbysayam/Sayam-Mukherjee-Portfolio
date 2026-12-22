import type { Request, Response, NextFunction } from "express";
import { getAppCheck } from "firebase-admin/app-check";
import { securityConfig } from "../config/env.ts";
import { adminApp } from "../lib/firebaseAdmin.ts";

export interface AppCheckOptions {
  enforce?: boolean;
}

type AppCheckVerifier = (token: string) => Promise<{ appId: string }>;

const defaultAppCheckVerifier: AppCheckVerifier = async (token: string) => {
  const decoded = await getAppCheck(adminApp).verifyToken(token);
  return { appId: decoded.appId };
};

let activeAppCheckVerifier: AppCheckVerifier = defaultAppCheckVerifier;

export function setAppCheckVerifierForTesting(
  verifier: AppCheckVerifier | null
): void {
  if (process.env.NODE_ENV !== "test" && !process.env.VITEST) {
    throw new Error("App Check verifier override is restricted to test environments.");
  }
  activeAppCheckVerifier = verifier ?? defaultAppCheckVerifier;
}

/**
 * Cryptographic Firebase App Check verification middleware.
 *
 * Defaults to monitoring mode (`APP_CHECK_ENFORCE !== "true"`) so existing
 * clients are not disrupted until a web App Check provider is registered and
 * configured on the frontend. Set `APP_CHECK_ENFORCE=true` once rolled out.
 */
export function createAppCheckMiddleware(options: AppCheckOptions = {}) {
  return async function verifyAppCheck(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    const enforce = options.enforce ?? securityConfig.appCheckEnforce;
    const token = req.header("X-Firebase-AppCheck")?.trim();

    if (!token) {
      if (enforce) {
        res.status(401).json({
          error: "Missing Firebase App Check token.",
        });
        return;
      }
      next();
      return;
    }

    try {
      await activeAppCheckVerifier(token);
      next();
    } catch {
      if (enforce) {
        res.status(401).json({
          error: "Invalid Firebase App Check token.",
        });
        return;
      }
      console.warn(
        `[AppCheck] Invalid X-Firebase-AppCheck token on ${req.method} ${req.path} (monitoring mode)`
      );
      next();
    }
  };
}

export const verifyAppCheck = createAppCheckMiddleware();
