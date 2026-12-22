# Production Security Deployment Checklist

These items **cannot** be activated automatically from application code and require manual configuration in your hosting, DNS/CDN, Firebase, and GitHub dashboards.

## 1. Edge Protection & DNS (Cloudflare Recommended)
- [ ] Route `sayammukherjee.in` and `www.sayammukherjee.in` through Cloudflare (proxied / orange cloud).
- [ ] Enable **SSL/TLS Full (Strict)** and **Always Use HTTPS**.
- [ ] Enable Managed WAF rulesets and Bot Fight Mode.
- [ ] Configure edge rate-limiting rules for `/api/contact`, `/api/newsletter/subscribe`, `/api/testimonials`, and `/api/assistant*`.
- [ ] Enable DDoS mitigation defaults at the edge.
- [ ] Confirm how many trusted reverse proxies sit in front of the Node/Express server before setting `TRUST_PROXY_HOPS` (`0` if direct; `1` on standard single-proxy setups such as Vercel/Cloudflare; verify `req.ip` matches real client IP in staging).

## 2. Cloudflare Turnstile (Public Form Protection)
- [ ] Create a Turnstile widget in Cloudflare restricted to `sayammukherjee.in` and `www.sayammukherjee.in`.
- [ ] Add the site key to the frontend form components and pass `turnstileToken` on submit.
- [ ] Set `TURNSTILE_SECRET_KEY` as a server-side environment variable (never `VITE_`).
- [ ] Set `TURNSTILE_ENFORCE=true` only after the frontend widget is live and tested.

## 3. Firebase & Firestore Hardening
- [ ] Register the web app in **Firebase App Check** (reCAPTCHA Enterprise or reCAPTCHA v3) and start in **Monitoring** mode.
- [ ] Once valid frontend App Check tokens appear in logs, set `APP_CHECK_ENFORCE=true` and enable enforcement for Firestore in the Firebase console.
- [ ] Restrict the Firebase Web API key in Google Cloud Console to authorized HTTP referrers (`https://sayammukherjee.in/*`, `https://www.sayammukherjee.in/*`, preview origin if needed).
- [ ] Restrict any server-side keys (`YOUTUBE_API_KEY`, etc.) by API scope and server origin/IP where applicable.
- [ ] Confirm `firestore.rules` is deployed and test unauthorized reads/writes in the Firebase Rules Playground.
- [ ] Optionally set `FIREBASE_CHECK_REVOKED=true` if immediate admin session revocation is required.
- [ ] Configure scheduled Firestore exports / backups and document restore steps.

## 4. Hosting / Vercel & Environment Variables
- [ ] Verify all server secrets exist only in hosting secret stores (never committed to Git, never prefixed with `VITE_`).
- [ ] Set `APP_URL=https://sayammukherjee.in`.
- [ ] Set `CORS_ALLOWED_ORIGINS` only if an additional trusted HTTPS frontend origin is required.
- [ ] Confirm Vercel/host header rules (`vercel.json`) remain aligned with Express production security headers (`SAMEORIGIN`, `HSTS`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`).
- [ ] For multi-instance rate limiting, provision Redis/Upstash or rely on Cloudflare edge rate limiting in addition to Express counters.

## 5. GitHub & Supply Chain Security
- [ ] Enable mandatory 2FA on GitHub, Google Cloud/Firebase, Vercel, and Cloudflare accounts.
- [ ] Enable branch protection on `main` (require PR checks: lint, build, `vitest`).
- [ ] Enable GitHub secret scanning, push protection, and Dependabot alerts.
- [ ] Run `npm audit` periodically and update vulnerable dependencies safely in PRs.

## 6. Monitoring, Alerting & Rollback
- [ ] Configure uptime monitoring against `GET /api/health` (expected `200`, `Cache-Control: no-store`).
- [ ] Alert on elevated `401`/`403`/`429`/`500`/`503` rates and unexpected `admin_audit` events.
- [ ] Confirm rollback procedure in Vercel/hosting dashboard and verify a prior known-good deployment can be restored quickly.
