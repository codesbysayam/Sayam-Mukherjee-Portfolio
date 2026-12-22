import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  Check,
  Clock,
  Copy,
  Play,
  RotateCcw,
  Terminal,
  Trash2,
} from "lucide-react";
import { EntranceMotion, InteractiveMotion } from "../../motion/SeamlessMotion";
import { MOTION_DURATION, MOTION_EASE, usePrefersReducedMotion } from "../../motion/tokens";

type TesterMode = "live" | "simulate";
type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";
type ResponseTab = "headers" | "body" | "trace";
type SimulationScenario = "200" | "202" | "400" | "401" | "429" | "503";

interface LivePreset {
  id: string;
  label: string;
  path: string;
  description: string;
}

interface SimPreset {
  id: string;
  label: string;
  method: HttpMethod;
  path: string;
  scenario: SimulationScenario;
  body: string;
  description: string;
}

interface TelemetryTraceStep {
  code: string;
  name: string;
  ms: number;
  outcome: "ok" | "warn" | "error";
  detail: string;
}

interface TestResult {
  id: string;
  mode: TesterMode;
  method: HttpMethod;
  path: string;
  status: number;
  statusText: string;
  latencyMs: number;
  sizeBytes: number;
  timestamp: string;
  headers: Array<[string, string]>;
  body: string;
  trace: TelemetryTraceStep[];
}

const LIVE_ENDPOINTS: LivePreset[] = [
  {
    id: "health",
    label: "Health Check",
    path: "/api/health",
    description: "Express runtime liveness probe with server timestamp.",
  },
  {
    id: "analytics",
    label: "Live Analytics",
    path: "/api/analytics/live",
    description: "Aggregate portfolio visit telemetry endpoint.",
  },
  {
    id: "github",
    label: "GitHub Telemetry",
    path: "/api/github/telemetry",
    description: "Synced repository counts, language shares, and cache metadata.",
  },
  {
    id: "certificates",
    label: "Certificate Stats",
    path: "/api/certificates/stats",
    description: "Aggregated verified credential summary metrics.",
  },
  {
    id: "portfolio",
    label: "Portfolio Data",
    path: "/api/portfolio-data",
    description: "Normalized portfolio content envelope served by Express.",
  },
];

const SIM_PRESETS: SimPreset[] = [
  {
    id: "hitl-proposal",
    label: "HITL Proposal Gate",
    method: "POST",
    path: "/api/agent/proposals",
    scenario: "202",
    body: JSON.stringify(
      {
        actor: "ops-triage-agent",
        action: "rotate-webhook-secret",
        dryRun: true,
        riskTier: "high",
      },
      null,
      2
    ),
    description: "Parks high-impact agent intent in AWAITING_HUMAN.",
  },
  {
    id: "contact-invalid",
    label: "Schema Guard (400)",
    method: "POST",
    path: "/api/contact",
    scenario: "400",
    body: JSON.stringify({ name: "", email: "not-an-email" }, null, 2),
    description: "Rejects malformed payload at validation boundary.",
  },
  {
    id: "admin-unauth",
    label: "Auth Boundary (401)",
    method: "GET",
    path: "/api/admin/audit",
    scenario: "401",
    body: "",
    description: "Blocks unsigned requests lacking a verified Firebase ID token.",
  },
  {
    id: "rate-limit",
    label: "Rate Limiter (429)",
    method: "POST",
    path: "/api/newsletter/subscribe",
    scenario: "429",
    body: JSON.stringify({ email: "dev@example.com" }, null, 2),
    description: "Triggers bounded sliding-window backpressure.",
  },
  {
    id: "upstream-fallback",
    label: "Upstream Outage (503)",
    method: "GET",
    path: "/api/github/telemetry?source=live",
    scenario: "503",
    body: "",
    description: "Demonstrates adapter isolation and snapshot fallback.",
  },
];

const SCENARIO_META: Record<
  SimulationScenario,
  { status: number; statusText: string; label: string; baseMs: number }
> = {
  "200": { status: 200, statusText: "OK", label: "200 OK", baseMs: 28 },
  "202": { status: 202, statusText: "Accepted (Awaiting Approval)", label: "202 HITL Gate", baseMs: 42 },
  "400": { status: 400, statusText: "Bad Request", label: "400 Validation Error", baseMs: 14 },
  "401": { status: 401, statusText: "Unauthorized", label: "401 Auth Required", baseMs: 19 },
  "429": { status: 429, statusText: "Too Many Requests", label: "429 Rate Limited", baseMs: 11 },
  "503": { status: 503, statusText: "Service Unavailable", label: "503 Degraded", baseMs: 64 },
};

const DEFAULT_HEADERS = JSON.stringify(
  {
    Accept: "application/json",
    "X-Client-View": "ecosystem-api-console",
    "X-Request-Trace": "enabled",
  },
  null,
  2
);

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(2)} KB`;
}

function getStatusTone(status: number): string {
  if (status >= 200 && status < 300) {
    return "bg-[var(--accent-fill)] text-[var(--accent-contrast)] border-[var(--accent-fill)]";
  }
  if (status >= 400 && status < 500) {
    return "bg-[var(--surface-3)] text-[var(--warning)] border-[var(--warning)]/50";
  }
  return "bg-[var(--surface-3)] text-[var(--danger)] border-[var(--danger)]/50";
}

function buildSimulatedResponse(
  method: HttpMethod,
  path: string,
  scenario: SimulationScenario,
  rawHeaders: string,
  rawBody: string
): Omit<TestResult, "id" | "timestamp"> {
  const meta = SCENARIO_META[scenario];
  const jitter = Math.floor(Math.random() * 18);
  const latencyMs = meta.baseMs + jitter;
  const requestId = `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const nowIso = new Date().toISOString();

  let parsedBody: unknown = null;
  let validJsonBody = true;
  if (rawBody.trim() && method !== "GET") {
    try {
      parsedBody = JSON.parse(rawBody);
    } catch {
      validJsonBody = false;
    }
  }

  let customHeaderCount = 0;
  try {
    const parsedHeaders = JSON.parse(rawHeaders || "{}");
    if (parsedHeaders && typeof parsedHeaders === "object") {
      customHeaderCount = Object.keys(parsedHeaders).length;
    }
  } catch {
    customHeaderCount = 0;
  }

  const headers: Array<[string, string]> = [
    ["content-type", "application/json; charset=utf-8"],
    ["x-request-id", requestId],
    ["x-simulation-mode", "client-contract-preview"],
    ["x-received-headers", String(customHeaderCount)],
    ["x-rate-limit-limit", "30"],
    ["x-rate-limit-remaining", scenario === "429" ? "0" : "29"],
    ["x-response-time", `${latencyMs}ms`],
    ["cache-control", scenario === "200" ? "public, max-age=60" : "no-store"],
  ];

  if (scenario === "429") {
    headers.push(["retry-after", "45"]);
  }
  if (scenario === "503") {
    headers.push(["x-fallback-source", "verified-snapshot"]);
  }
  if (scenario === "202") {
    headers.push(["x-workflow-state", "AWAITING_HUMAN"]);
  }

  let responsePayload: Record<string, unknown>;
  let trace: TelemetryTraceStep[];

  if (!validJsonBody) {
    responsePayload = {
      ok: false,
      error: "INVALID_JSON_PAYLOAD",
      message: "Request body could not be parsed as valid JSON.",
      requestId,
      receivedAt: nowIso,
    };
    return {
      mode: "simulate",
      method,
      path,
      status: 400,
      statusText: "Bad Request",
      latencyMs: 9,
      sizeBytes: new TextEncoder().encode(JSON.stringify(responsePayload)).length,
      headers,
      body: JSON.stringify(responsePayload, null, 2),
      trace: [
        { code: "01 · INPUT", name: "Request Parse", ms: 4, outcome: "error", detail: "Invalid JSON syntax rejected before schema check." },
        { code: "02 · GUARD", name: "Schema & Rate Check", ms: 0, outcome: "warn", detail: "Skipped due to parse error." },
        { code: "03 · CORE", name: "Domain Handler", ms: 0, outcome: "warn", detail: "Not executed." },
        { code: "04 · ENVELOPE", name: "Error Envelope", ms: 5, outcome: "ok", detail: "Returned structured 400 JSON payload." },
      ],
    };
  }

  switch (scenario) {
    case "202":
      responsePayload = {
        ok: true,
        state: "AWAITING_HUMAN",
        proposalId: `prop_${requestId.slice(-6)}`,
        method,
        target: path,
        preview: parsedBody ?? { note: "No payload supplied" },
        requiresApproval: true,
        requestId,
        createdAt: nowIso,
      };
      trace = [
        { code: "01 · INPUT", name: "Request Parse", ms: 6, outcome: "ok", detail: `Accepted ${method} payload with ${customHeaderCount} headers.` },
        { code: "02 · GUARD", name: "Policy Evaluation", ms: 14, outcome: "ok", detail: "High-risk tier detected; write credentials withheld." },
        { code: "03 · GATE", name: "Human Approval", ms: 12, outcome: "warn", detail: "Execution paused in AWAITING_HUMAN queue." },
        { code: "04 · ENVELOPE", name: "Auditable Envelope", ms: latencyMs - 32, outcome: "ok", detail: "Returned 202 trace handle." },
      ];
      break;
    case "400":
      responsePayload = {
        ok: false,
        error: "SCHEMA_VALIDATION_FAILED",
        issues: [
          { field: "name", message: "Required non-empty string" },
          { field: "email", message: "Must match valid email format" },
        ],
        requestId,
        receivedAt: nowIso,
      };
      trace = [
        { code: "01 · INPUT", name: "Request Parse", ms: 4, outcome: "ok", detail: "JSON parsed successfully." },
        { code: "02 · GUARD", name: "Schema Check", ms: 7, outcome: "error", detail: "2 validation issues flagged at boundary." },
        { code: "03 · CORE", name: "Domain Handler", ms: 0, outcome: "warn", detail: "Protected from malformed input." },
        { code: "04 · ENVELOPE", name: "Error Envelope", ms: latencyMs - 11, outcome: "ok", detail: "Returned typed field-level error list." },
      ];
      break;
    case "401":
      responsePayload = {
        ok: false,
        error: "AUTH_TOKEN_REQUIRED",
        message: "Provide a valid Authorization: Bearer <idToken> header.",
        requestId,
        receivedAt: nowIso,
      };
      trace = [
        { code: "01 · INPUT", name: "Request Parse", ms: 3, outcome: "ok", detail: "Headers extracted cleanly." },
        { code: "02 · GUARD", name: "Token Verification", ms: 11, outcome: "error", detail: "Missing verified Firebase Admin token." },
        { code: "03 · CORE", name: "Domain Handler", ms: 0, outcome: "warn", detail: "Blocked before data access." },
        { code: "04 · ENVELOPE", name: "Error Envelope", ms: latencyMs - 14, outcome: "ok", detail: "Returned 401 envelope with zero data leakage." },
      ];
      break;
    case "429":
      responsePayload = {
        ok: false,
        error: "RATE_LIMIT_EXCEEDED",
        message: "Sliding-window limit reached. Retry after 45 seconds.",
        windowMs: 60000,
        limit: 30,
        requestId,
      };
      trace = [
        { code: "01 · INPUT", name: "Request Parse", ms: 2, outcome: "ok", detail: "Client key derived from request IP." },
        { code: "02 · GUARD", name: "Bounded Rate Map", ms: 6, outcome: "error", detail: "Active timestamp window full (30/30)." },
        { code: "03 · CORE", name: "Domain Handler", ms: 0, outcome: "warn", detail: "Shed load gracefully." },
        { code: "04 · ENVELOPE", name: "Backpressure Header", ms: latencyMs - 8, outcome: "ok", detail: "Returned 429 with retry-after: 45." },
      ];
      break;
    case "503":
      responsePayload = {
        ok: false,
        error: "UPSTREAM_DEGRADED",
        fallbackUsed: true,
        source: "verified-snapshot",
        message: "Live upstream feed timed out; serving cached verified snapshot.",
        requestId,
        checkedAt: nowIso,
      };
      trace = [
        { code: "01 · INPUT", name: "Request Parse", ms: 4, outcome: "ok", detail: "Query parameters validated." },
        { code: "02 · GUARD", name: "Schema & Rate Check", ms: 5, outcome: "ok", detail: "Allowed within budget." },
        { code: "03 · CORE", name: "Upstream Adapter", ms: 46, outcome: "error", detail: "Upstream timeout intercepted by adapter." },
        { code: "04 · ENVELOPE", name: "Fallback Snapshot", ms: latencyMs - 55, outcome: "warn", detail: "Signaled 503 with snapshot recovery hint." },
      ];
      break;
    default:
      responsePayload = {
        ok: true,
        mode: "simulated",
        method,
        path,
        echo: parsedBody ?? null,
        requestId,
        timestamp: nowIso,
      };
      trace = [
        { code: "01 · INPUT", name: "Request Parse", ms: 5, outcome: "ok", detail: `Parsed ${method} request safely.` },
        { code: "02 · GUARD", name: "Schema & Rate Check", ms: 7, outcome: "ok", detail: "Contract check passed (29 remaining)." },
        { code: "03 · CORE", name: "Domain Handler", ms: 10, outcome: "ok", detail: "Pure handler computed normalized result." },
        { code: "04 · ENVELOPE", name: "JSON Envelope", ms: latencyMs - 22, outcome: "ok", detail: "Returned typed 200 OK payload." },
      ];
      break;
  }

  const body = JSON.stringify(responsePayload, null, 2);
  return {
    mode: "simulate",
    method,
    path,
    status: meta.status,
    statusText: meta.statusText,
    latencyMs,
    sizeBytes: new TextEncoder().encode(body).length,
    headers,
    body,
    trace,
  };
}

export function ApiTestingTool() {
  const reduced = usePrefersReducedMotion();
  const [mode, setMode] = useState<TesterMode>("live");
  const [method, setMethod] = useState<HttpMethod>("GET");
  const [endpoint, setEndpoint] = useState<string>("/api/health");
  const [scenario, setScenario] = useState<SimulationScenario>("202");
  const [headersText, setHeadersText] = useState<string>(DEFAULT_HEADERS);
  const [bodyText, setBodyText] = useState<string>(SIM_PRESETS[0].body);
  const [loading, setLoading] = useState(false);
  const [responseTab, setResponseTab] = useState<ResponseTab>("headers");
  const [result, setResult] = useState<TestResult | null>(null);
  const [history, setHistory] = useState<TestResult[]>([]);
  const [copiedTarget, setCopiedTarget] = useState<"headers" | "body" | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);

  const allowedLivePaths = useMemo(
    () => new Set(LIVE_ENDPOINTS.map((p) => p.path)),
    []
  );

  const handleSelectMode = (nextMode: TesterMode) => {
    setMode(nextMode);
    setInputError(null);
    if (nextMode === "live") {
      setMethod("GET");
      if (!allowedLivePaths.has(endpoint)) {
        setEndpoint("/api/health");
      }
    } else {
      const preset = SIM_PRESETS[0];
      setMethod(preset.method);
      setEndpoint(preset.path);
      setScenario(preset.scenario);
      setBodyText(preset.body);
    }
  };

  const handleCopy = useCallback(async (target: "headers" | "body") => {
    if (!result) return;
    const text =
      target === "headers"
        ? result.headers.map(([k, v]) => `${k}: ${v}`).join("\n")
        : result.body;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      setTimeout(() => setCopiedTarget(null), 1800);
    } catch {
      // Clipboard unavailable in restricted frames
    }
  }, [result]);

  const executeRequest = useCallback(async () => {
    setInputError(null);
    setLoading(true);
    const timestamp = new Date().toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    if (mode === "live") {
      if (!allowedLivePaths.has(endpoint)) {
        setInputError("Live probes are restricted to allowlisted read-only portfolio endpoints.");
        setLoading(false);
        return;
      }

      const start = performance.now();
      try {
        const res = await fetch(endpoint, {
          method: "GET",
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        const elapsed = Math.max(1, Math.round(performance.now() - start));
        const rawText = await res.text();
        let prettyBody = rawText;
        try {
          prettyBody = JSON.stringify(JSON.parse(rawText), null, 2);
        } catch {
          // Leave raw text when response is non-JSON
        }

        const headerEntries: Array<[string, string]> = [];
        res.headers.forEach((value, key) => {
          headerEntries.push([key, value]);
        });
        headerEntries.sort((a, b) => a[0].localeCompare(b[0]));

        const sizeBytes = new TextEncoder().encode(rawText).length;
        const entry: TestResult = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          mode: "live",
          method: "GET",
          path: endpoint,
          status: res.status,
          statusText: res.statusText || (res.ok ? "OK" : "Error"),
          latencyMs: elapsed,
          sizeBytes,
          timestamp,
          headers: headerEntries,
          body: prettyBody,
          trace: [
            { code: "01 · INPUT", name: "Same-Origin Fetch", ms: 1, outcome: "ok", detail: `Issued GET ${endpoint} with Accept: application/json.` },
            { code: "02 · GUARD", name: "Express Middleware", ms: Math.max(1, Math.round(elapsed * 0.25)), outcome: "ok", detail: "CORS, security headers, and rate guard processed." },
            { code: "03 · CORE", name: "Route Handler", ms: Math.max(1, Math.round(elapsed * 0.6)), outcome: res.ok ? "ok" : "error", detail: `Responded with HTTP ${res.status}.` },
            { code: "04 · ENVELOPE", name: "Header & Payload Capture", ms: Math.max(1, elapsed - Math.round(elapsed * 0.85)), outcome: "ok", detail: `Captured ${headerEntries.length} headers and ${formatBytes(sizeBytes)}.` },
          ],
        };
        setResult(entry);
        setHistory((prev) => [entry, ...prev].slice(0, 5));
      } catch (err: any) {
        setInputError(err?.message || "Network request failed. Check dev server status.");
      } finally {
        setLoading(false);
      }
      return;
    }

    // Simulated contract mode (pure client-side, zero network mutation)
    await new Promise((resolve) => setTimeout(resolve, reduced ? 40 : 180));
    const sim = buildSimulatedResponse(method, endpoint.trim() || "/api/example", scenario, headersText, bodyText);
    const entry: TestResult = {
      ...sim,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp,
    };
    setResult(entry);
    setHistory((prev) => [entry, ...prev].slice(0, 5));
    setLoading(false);
  }, [allowedLivePaths, bodyText, endpoint, headersText, method, mode, reduced, scenario]);

  return (
    <section
      id="ecosystem-api-tester"
      aria-labelledby="ecosystem-api-tester-heading"
      className="space-y-6 pt-6 border-t border-[var(--border)]"
    >
      <EntranceMotion className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <span className="text-xs font-mono font-semibold uppercase tracking-[0.12em] text-[var(--accent)] inline-flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] badge-pulse-dot" aria-hidden="true" />
            <span>04 · Interactive API Console</span>
          </span>
          <h2
            id="ecosystem-api-tester-heading"
            className="text-2xl font-bold font-display text-[var(--text)]"
          >
            Request Simulator &amp; Real-Time Telemetry Headers
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            Probe live read-only Express endpoints or simulate contract edge cases (HITL gates, schema errors, auth checks, and rate-limit headers) directly in the browser.
          </p>
        </div>

        {/* Mode Switcher */}
        <div
          className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] p-1 self-start sm:self-auto"
          role="tablist"
          aria-label="API tester mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "live"}
            onClick={() => handleSelectMode("live")}
            className={`chip-toggle min-h-[38px] [@media(pointer:coarse)]:min-h-[44px] px-3 rounded-[4px] font-mono text-xs font-semibold uppercase tracking-wider cursor-pointer ${
              mode === "live"
                ? "bg-[var(--accent-fill)] text-[var(--accent-contrast)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            Live Endpoints
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "simulate"}
            onClick={() => handleSelectMode("simulate")}
            className={`chip-toggle min-h-[38px] [@media(pointer:coarse)]:min-h-[44px] px-3 rounded-[4px] font-mono text-xs font-semibold uppercase tracking-wider cursor-pointer ${
              mode === "simulate"
                ? "bg-[var(--accent-fill)] text-[var(--accent-contrast)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            Simulate Contract
          </button>
        </div>
      </EntranceMotion>

      {/* Preset Chips */}
      <EntranceMotion delay={0.04} className="flex flex-wrap gap-2">
        {mode === "live"
          ? LIVE_ENDPOINTS.map((preset) => {
              const active = endpoint === preset.path;
              return (
                <InteractiveMotion key={preset.id} liftY={-2} hoverScale={1.02} tapScale={0.97}>
                  <button
                    type="button"
                    onClick={() => setEndpoint(preset.path)}
                    title={preset.description}
                    className={`min-h-[38px] [@media(pointer:coarse)]:min-h-[44px] px-3 rounded-[4px] border font-mono text-xs transition-colors cursor-pointer ${
                      active
                        ? "bg-[var(--surface-3)] border-[var(--accent)] text-[var(--accent)] font-semibold"
                        : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <span className="opacity-70 mr-1.5">GET</span>
                    {preset.label}
                  </button>
                </InteractiveMotion>
              );
            })
          : SIM_PRESETS.map((preset) => {
              const active = endpoint === preset.path && scenario === preset.scenario;
              return (
                <InteractiveMotion key={preset.id} liftY={-2} hoverScale={1.02} tapScale={0.97}>
                  <button
                    type="button"
                    onClick={() => {
                      setMethod(preset.method);
                      setEndpoint(preset.path);
                      setScenario(preset.scenario);
                      setBodyText(preset.body);
                    }}
                    title={preset.description}
                    className={`min-h-[38px] [@media(pointer:coarse)]:min-h-[44px] px-3 rounded-[4px] border font-mono text-xs transition-colors cursor-pointer ${
                      active
                        ? "bg-[var(--surface-3)] border-[var(--accent)] text-[var(--accent)] font-semibold"
                        : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <span className="opacity-70 mr-1.5">{preset.method}</span>
                    {preset.label}
                  </button>
                </InteractiveMotion>
              );
            })}
      </EntranceMotion>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* REQUEST BUILDER */}
        <EntranceMotion delay={0.06} className="lg:col-span-5 card p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text)] inline-flex items-center gap-2">
              <Terminal className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
              Request Builder
            </span>
            <span className="font-mono text-[11px] text-[var(--text-muted)] uppercase">
              {mode === "live" ? "Same-Origin Read-Only" : "Local Simulation"}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <label htmlFor="api-method-select" className="sr-only">
              HTTP Method
            </label>
            <select
              id="api-method-select"
              value={method}
              disabled={mode === "live"}
              onChange={(e) => setMethod(e.target.value as HttpMethod)}
              className="sm:w-28 min-h-[44px] rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 font-mono text-xs font-bold text-[var(--text)] focus:outline-none focus:border-[var(--accent)] disabled:opacity-70"
            >
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
            </select>

            <label htmlFor="api-endpoint-input" className="sr-only">
              Endpoint path
            </label>
            {mode === "live" ? (
              <select
                id="api-endpoint-input"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                className="flex-1 min-h-[44px] rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
              >
                {LIVE_ENDPOINTS.map((p) => (
                  <option key={p.id} value={p.path}>
                    {p.path}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="api-endpoint-input"
                type="text"
                value={endpoint}
                onChange={(e) => setEndpoint(e.target.value)}
                placeholder="/api/agent/proposals"
                className="flex-1 min-h-[44px] rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--text)] placeholder-[var(--text-faint)] focus:outline-none focus:border-[var(--accent)]"
              />
            )}
          </div>

          {mode === "simulate" && (
            <>
              <div className="space-y-1.5">
                <label
                  htmlFor="api-scenario-select"
                  className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] block"
                >
                  Simulated Outcome
                </label>
                <select
                  id="api-scenario-select"
                  value={scenario}
                  onChange={(e) => setScenario(e.target.value as SimulationScenario)}
                  className="w-full min-h-[44px] rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                >
                  {(Object.keys(SCENARIO_META) as SimulationScenario[]).map((code) => (
                    <option key={code} value={code}>
                      {SCENARIO_META[code].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="api-headers-input"
                  className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] block"
                >
                  Request Headers (JSON)
                </label>
                <textarea
                  id="api-headers-input"
                  rows={4}
                  value={headersText}
                  onChange={(e) => setHeadersText(e.target.value)}
                  className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] p-3 font-mono text-[11px] leading-relaxed text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              {method !== "GET" && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="api-body-input"
                    className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] block"
                  >
                    Payload Body (JSON)
                  </label>
                  <textarea
                    id="api-body-input"
                    rows={5}
                    value={bodyText}
                    onChange={(e) => setBodyText(e.target.value)}
                    className="w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] p-3 font-mono text-[11px] leading-relaxed text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              )}
            </>
          )}

          {mode === "live" && (
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed border-l-2 border-[var(--accent)] pl-3">
              {LIVE_ENDPOINTS.find((p) => p.path === endpoint)?.description}
            </p>
          )}

          {inputError && (
            <p className="text-xs font-mono text-[var(--danger)] bg-[var(--surface-3)] border border-[var(--danger)]/40 rounded-[6px] p-2.5">
              {inputError}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <InteractiveMotion className="flex-1" liftY={-2} hoverScale={1.01} tapScale={0.98}>
              <button
                type="button"
                onClick={executeRequest}
                disabled={loading}
                className="btn btn-primary w-full !min-h-[44px] font-mono text-xs uppercase tracking-wider"
              >
                <Play className={`w-3.5 h-3.5 ${loading ? "spin-smooth" : ""}`} aria-hidden="true" />
                <span>{loading ? "Dispatching..." : mode === "live" ? "Send Live Probe" : "Run Simulation"}</span>
              </button>
            </InteractiveMotion>

            {result && (
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setInputError(null);
                }}
                className="btn btn-secondary !min-h-[44px] !px-3"
                aria-label="Reset response inspector"
                title="Reset Inspector"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {history.length > 0 && (
            <div className="pt-3 border-t border-[var(--border)] space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                <span>Recent Runs ({history.length})</span>
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="inline-flex items-center gap-1 hover:text-[var(--text)] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                  Clear
                </button>
              </div>
              <div className="space-y-1">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setResult(item)}
                    className={`w-full text-left px-2.5 py-2 rounded-[4px] border font-mono text-[11px] flex items-center justify-between gap-2 transition-colors cursor-pointer hover-surface-tint ${
                      result?.id === item.id
                        ? "border-[var(--accent)] bg-[var(--surface-3)]"
                        : "border-[var(--border)] bg-[var(--surface)]"
                    }`}
                  >
                    <span className="truncate text-[var(--text)]">
                      <span className="font-bold text-[var(--accent)] mr-1.5">{item.method}</span>
                      {item.path}
                    </span>
                    <span className="shrink-0 tabular-nums text-[var(--text-muted)]">
                      {item.status} · {item.latencyMs}ms
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </EntranceMotion>

        {/* TELEMETRY & RESPONSE INSPECTOR */}
        <EntranceMotion delay={0.1} className="lg:col-span-7 card p-5 space-y-4 min-h-[380px] flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text)] inline-flex items-center gap-2">
              <Activity className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
              Response &amp; Telemetry Headers
            </span>

            {result && (
              <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] tabular-nums">
                <span className={`px-2 py-0.5 rounded-[4px] border font-bold ${getStatusTone(result.status)}`}>
                  {result.status} {result.statusText}
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                  <Clock className="w-3 h-3 text-[var(--accent)]" aria-hidden="true" />
                  {result.latencyMs} ms
                </span>
                <span className="text-[var(--text-muted)]">{formatBytes(result.sizeBytes)}</span>
                <span className="text-[var(--text-faint)]">{result.timestamp}</span>
              </div>
            )}
          </div>

          {!result ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 px-4 space-y-3 border border-dashed border-[var(--border-strong)] rounded-[8px] bg-[var(--surface)]/60 anim-shimmer-track">
              <Terminal className="w-6 h-6 text-[var(--accent)]" aria-hidden="true" />
              <p className="font-display font-bold text-sm text-[var(--text)]">
                Ready to inspect HTTP telemetry
              </p>
              <p className="text-xs text-[var(--text-secondary)] max-w-md leading-relaxed">
                Select a live endpoint or contract simulation preset and click Send to inspect response headers, latency timing, payload size, and architectural execution trace.
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col space-y-3.5">
              {/* Sub-tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 border border-[var(--border)] rounded-[6px] p-0.5 bg-[var(--surface)]">
                  {(
                    [
                      { id: "headers", label: `Headers (${result.headers.length})` },
                      { id: "body", label: "Body (JSON)" },
                      { id: "trace", label: "Pipeline Trace" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setResponseTab(t.id)}
                      className={`chip-toggle min-h-[34px] [@media(pointer:coarse)]:min-h-[44px] px-3 rounded-[4px] font-mono text-[11px] font-semibold cursor-pointer ${
                        responseTab === t.id
                          ? "bg-[var(--accent-fill)] text-[var(--accent-contrast)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {responseTab !== "trace" && (
                  <button
                    type="button"
                    onClick={() => handleCopy(responseTab)}
                    className="inline-flex items-center gap-1.5 min-h-[34px] [@media(pointer:coarse)]:min-h-[44px] px-2.5 rounded-[4px] border border-[var(--border)] text-[11px] font-mono text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                  >
                    {copiedTarget === responseTab ? (
                      <>
                        <Check className="w-3 h-3 text-[var(--accent)]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" aria-hidden="true" />
                        <span>Copy {responseTab}</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <AnimatePresence mode="wait">
                {responseTab === "headers" && (
                  <motion.div
                    key="headers"
                    initial={reduced ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? undefined : { opacity: 0, y: -4 }}
                    transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.out }}
                    className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] overflow-x-auto max-h-[320px] overflow-y-auto"
                  >
                    <table className="w-full text-left border-collapse font-mono text-xs">
                      <thead className="sticky top-0 bg-[var(--surface-3)] border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                        <tr>
                          <th className="py-2 px-3">Header</th>
                          <th className="py-2 px-3">Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {result.headers.map(([key, value]) => (
                          <tr key={key} className="hover:bg-[var(--surface-2)]/60 transition-colors">
                            <td className="py-2 px-3 text-[var(--accent)] font-semibold whitespace-nowrap">
                              {key}
                            </td>
                            <td className="py-2 px-3 text-[var(--text-secondary)] break-all">
                              {value}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </motion.div>
                )}

                {responseTab === "body" && (
                  <motion.pre
                    key="body"
                    initial={reduced ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? undefined : { opacity: 0, y: -4 }}
                    transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.out }}
                    className="rounded-[8px] border border-[#3A4031] bg-[#171B14] text-[#F2F1E8] p-4 font-mono text-[11px] leading-relaxed overflow-auto max-h-[320px]"
                  >
                    {result.body}
                  </motion.pre>
                )}

                {responseTab === "trace" && (
                  <motion.div
                    key="trace"
                    initial={reduced ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? undefined : { opacity: 0, y: -4 }}
                    transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE.out }}
                    className="space-y-2.5"
                  >
                    {result.trace.map((step, idx) => {
                      const ratio = Math.max(8, Math.min(100, Math.round((step.ms / Math.max(1, result.latencyMs)) * 100)));
                      return (
                        <div
                          key={step.code}
                          className={`rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-3 space-y-1.5 anim-slide-up stagger-${idx + 1}`}
                        >
                          <div className="flex items-center justify-between gap-2 font-mono text-xs">
                            <span className="font-semibold text-[var(--text)]">
                              <span className="text-[var(--accent)] mr-2">{step.code}</span>
                              {step.name}
                            </span>
                            <span className="tabular-nums text-[var(--text-muted)]">
                              {step.ms} ms
                            </span>
                          </div>
                          <p className="text-xs text-[var(--text-secondary)]">{step.detail}</p>
                          <div className="h-1.5 w-full rounded-full bg-[var(--surface-3)] overflow-hidden">
                            <div
                              className="h-full rounded-full progress-bar-fill"
                              style={{
                                transform: `scaleX(${ratio / 100})`,
                                backgroundColor:
                                  step.outcome === "error"
                                    ? "var(--danger)"
                                    : step.outcome === "warn"
                                      ? "var(--warning)"
                                      : "var(--accent-fill)",
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </EntranceMotion>
      </div>
    </section>
  );
}

export default ApiTestingTool;
