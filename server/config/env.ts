import fs from "fs";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  const candidates = [
    path.resolve(process.cwd(), "firebase-applet-config.json"),
    path.resolve(process.cwd(), "../firebase-applet-config.json"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      try {
        return JSON.parse(fs.readFileSync(candidate, "utf-8")) as FirebaseAppletConfig;
      } catch {
        // Fall through to empty config so startup diagnostics report actionable error
      }
    }
  }
  return { projectId: "", apiKey: "", firestoreDatabaseId: "(default)" };
}

const firebaseConfig = loadFirebaseAppletConfig();

export function readOptionalBoolean(
  value: string | undefined,
  fallback = false
): boolean {
  if (value === undefined || value.trim() === "") {
    return fallback;
  }
  return value.trim().toLowerCase() === "true";
}

export function readOptionalString(value: string | undefined): string {
  return value?.trim() ?? "";
}

/**
 * Resolves Express `trust proxy` hop count safely.
 * Defaults to `false` (0 hops) so spoofed `X-Forwarded-For` headers are ignored
 * unless explicitly deployed behind a verified reverse proxy hop count (1..3).
 */
export function parseTrustProxyHops(raw = process.env.TRUST_PROXY_HOPS): number | false {
  const normalized = readOptionalString(raw);
  if (!normalized || normalized === "0" || normalized.toLowerCase() === "false") {
    return false;
  }
  const parsed = Number.parseInt(normalized, 10);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 3) {
    return false;
  }
  return parsed;
}

export const PRODUCTION_ALLOWED_ORIGINS = new Set<string>([
  "https://sayammukherjee.in",
  "https://www.sayammukherjee.in",
]);

/**
 * Builds the strict API CORS origin allowlist without wildcards or broad regexes.
 */
export function parseAllowedOrigins(
  extraRaw = process.env.CORS_ALLOWED_ORIGINS,
  appUrl = readOptionalString(process.env.APP_URL) || "https://sayammukherjee.in",
  isProduction = process.env.NODE_ENV === "production"
): Set<string> {
  const origins = new Set<string>(PRODUCTION_ALLOWED_ORIGINS);

  const tryAdd = (candidate: string | undefined) => {
    const trimmed = readOptionalString(candidate);
    if (!trimmed || trimmed === "*" || trimmed.toLowerCase() === "null") return;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "https:" || (!isProduction && parsed.protocol === "http:")) {
        origins.add(parsed.origin);
      }
    } catch {
      // Ignore malformed origin entries
    }
  };

  tryAdd(appUrl);
  if (extraRaw) {
    for (const item of extraRaw.split(",")) {
      tryAdd(item);
    }
  }

  if (!isProduction) {
    origins.add("http://localhost:3000");
    origins.add("http://127.0.0.1:3000");
    origins.add("http://localhost:5173");
    origins.add("http://127.0.0.1:5173");
  }

  return origins;
}

export function isAllowedOrigin(
  origin: string,
  isProduction = process.env.NODE_ENV === "production",
  allowedSet?: Set<string>
): boolean {
  const normalized = readOptionalString(origin);
  if (!normalized || normalized === "*" || normalized.toLowerCase() === "null") {
    return false;
  }

  if (allowedSet) {
    if (allowedSet.has(normalized)) return true;
  } else if (PRODUCTION_ALLOWED_ORIGINS.has(normalized)) {
    return true;
  }

  if (isProduction) {
    return false;
  }

  try {
    const parsed = new URL(normalized);
    return (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    );
  } catch {
    return false;
  }
}

export function parseServerPort(): number {
  const portArgIndex = process.argv.indexOf("--port");
  if (portArgIndex !== -1 && process.argv[portArgIndex + 1]) {
    const val = parseInt(process.argv[portArgIndex + 1], 10);
    if (!Number.isNaN(val) && val > 0) return val;
  }

  const rawPort = process.env.PORT ? parseInt(process.env.PORT, 10) : NaN;
  const hasValidPort = !Number.isNaN(rawPort) && rawPort > 0;
  const defaultPort = process.env.DEFAULT_APP_PORT
    ? parseInt(process.env.DEFAULT_APP_PORT, 10)
    : NaN;
  const hasValidDefaultPort = !Number.isNaN(defaultPort) && defaultPort > 0;

  if (process.env.NODE_ENV === "production") {
    if (
      hasValidPort &&
      (!hasValidDefaultPort || process.env.PORT !== process.env.NGINX_PORT)
    ) {
      return rawPort;
    }
    if (hasValidDefaultPort) return defaultPort;
    return 3000;
  }

  if (hasValidDefaultPort) {
    return defaultPort;
  }
  if (
    process.env.NGINX_PORT &&
    process.env.PORT === process.env.NGINX_PORT
  ) {
    return 3000;
  }
  return hasValidPort ? rawPort : 3000;
}

export interface EnvironmentDiagnostic {
  mandatoryOk: boolean;
  missingMandatory: string[];
  optionalWarnings: string[];
}

/**
 * Central non-secret server configuration.
 * These addresses are fixed operational values (not secret env vars).
 */
export const SERVER_CONFIG = {
  adminEmail: "wrickbusiness@gmail.com",
  contactToEmail: "sayammukherjee1506@gmail.com",
} as const;

/**
 * Centralized typed security & optional integration configuration.
 * Uses lazy getters so runtime env overrides during tests are honored safely.
 * None of these values are ever exposed to Vite or browser bundles.
 */
export const securityConfig = {
  get trustProxyHops(): number | false {
    return parseTrustProxyHops(process.env.TRUST_PROXY_HOPS);
  },
  get corsAllowedOrigins(): Set<string> {
    return parseAllowedOrigins(
      process.env.CORS_ALLOWED_ORIGINS,
      env.appUrl,
      env.isProduction
    );
  },
  get appCheckEnforce(): boolean {
    return readOptionalBoolean(process.env.APP_CHECK_ENFORCE, false);
  },
  get firebaseCheckRevoked(): boolean {
    return readOptionalBoolean(process.env.FIREBASE_CHECK_REVOKED, false);
  },
  get turnstileEnforce(): boolean {
    return readOptionalBoolean(process.env.TURNSTILE_ENFORCE, false);
  },
  get turnstileSecretKey(): string {
    return readOptionalString(process.env.TURNSTILE_SECRET_KEY);
  },
  get youtubeApiKey(): string {
    return readOptionalString(process.env.YOUTUBE_API_KEY);
  },
};

export function isTurnstileConfigured(): boolean {
  return Boolean(securityConfig.turnstileSecretKey && securityConfig.turnstileEnforce);
}

export const env = {
  // Development & Runtime Deployment Configuration
  get port(): number {
    return parseServerPort();
  },
  get nodeEnv(): string {
    return process.env.NODE_ENV || "development";
  },
  get isProduction(): boolean {
    return process.env.NODE_ENV === "production";
  },
  get isTest(): boolean {
    return Boolean(process.env.VITEST || process.env.NODE_ENV === "test");
  },
  get isServerless(): boolean {
    return Boolean(
      process.env.VERCEL ||
        process.env.VERCEL_ENV ||
        process.env.AWS_LAMBDA_FUNCTION_NAME
    );
  },
  get disableHmr(): boolean {
    return readOptionalBoolean(process.env.DISABLE_HMR, false);
  },

  // Fixed Server Configuration (non-secret)
  adminEmail: SERVER_CONFIG.adminEmail,
  contactToEmail: SERVER_CONFIG.contactToEmail,
  get appUrl(): string {
    return readOptionalString(process.env.APP_URL) || "https://sayammukherjee.in";
  },
  firebase: {
    projectId: firebaseConfig.projectId,
    apiKey: firebaseConfig.apiKey,
    firestoreDatabaseId: firebaseConfig.firestoreDatabaseId || "(default)",
  },

  // Lazy optional integration alias
  get youtubeApiKey(): string {
    return securityConfig.youtubeApiKey;
  },
};

export function validateServerEnvironment(): EnvironmentDiagnostic {
  const missingMandatory: string[] = [];
  const optionalWarnings: string[] = [];

  if (!env.firebase.projectId) {
    missingMandatory.push("firebase-applet-config.json:projectId");
  }
  if (!env.firebase.apiKey) {
    missingMandatory.push("firebase-applet-config.json:apiKey");
  }

  // Flag inconsistent Turnstile configuration as mandatory only when explicitly enforced
  if (securityConfig.turnstileEnforce && !securityConfig.turnstileSecretKey) {
    missingMandatory.push("TURNSTILE_SECRET_KEY (required while TURNSTILE_ENFORCE=true)");
  }

  // Optional integrations emit informational warnings only — never block startup
  if (!securityConfig.youtubeApiKey) {
    optionalWarnings.push("YOUTUBE_API_KEY not set — serving bundled verified channel data.");
  }
  if (!securityConfig.appCheckEnforce) {
    optionalWarnings.push("APP_CHECK_ENFORCE is disabled — App Check runs in monitoring mode.");
  }
  if (!securityConfig.turnstileEnforce) {
    optionalWarnings.push("TURNSTILE_ENFORCE is disabled — forms rely on honeypot, timing, Zod, and rate limits.");
  }
  if (!securityConfig.firebaseCheckRevoked) {
    optionalWarnings.push("FIREBASE_CHECK_REVOKED is disabled — standard Firebase ID token expiry checks apply.");
  }

  return {
    mandatoryOk: missingMandatory.length === 0,
    missingMandatory,
    optionalWarnings,
  };
}

export function logEnvironmentDiagnostics(): void {
  if (env.isTest) return;
  const diag = validateServerEnvironment();
  if (!diag.mandatoryOk) {
    console.error(
      `[Config Error] Missing mandatory configuration: ${diag.missingMandatory.join(", ")}`
    );
  }
  for (const warning of diag.optionalWarnings) {
    console.info(`[Config Info] ${warning}`);
  }
}
