# Implementation Playbook — Portfolio Motion System

This guide supersedes the previous one-shot implementation prompt. Use the phases in order rather than applying all phases as a single concurrent request.

**Detailed code recipes:** [docs/MOTION_CODE_RECIPES.md](./MOTION_CODE_RECIPES.md) — scoped GSAP hook, pinned heading, horizontal narrative, stacking cards, and Three.js progress bridge.

Repository: https://github.com/codesbysayam/Sayam-Mukherjee-Portfolio
Branch: main
Design specification: ../DESIGN.md

## Why phased execution matters

Attempting nine animation families across every route in one pass introduces concurrent transform conflicts and incomplete work. This playbook organizes changes into auditable vertical slices.

The repository uses React 19, TypeScript, Vite, Motion for React, Three.js, a `MotionProvider`, reduced-motion hooks, `Reveal` primitives, a procedural Three.js hero sculpture, a scroll-story chapter rail, project filters, a featured-project selector, and project card tilt. Preserve them.

The repository tracks both `bun.lock` and `package-lock.json`. Before dependency changes, inspect the scripts and CI workflow to confirm the active package manager.

## Global rules for every phase

- Work on the existing `main` branch unless a feature branch is requested.
- Read `DESIGN.md` and this file before coding.
- Inspect current files before editing. Never assume line numbers or exports.
- Preserve route composition in `src/App.tsx`, visual identity, project data, filters, links, resume actions, certificates, contact forms, analytics, theme switching, and chapter navigation.
- No fake data, fake API calls, placeholder image URLs, or invented project metrics.
- Keep a single `MotionProvider` and `SmoothScrollProvider`.
- Use Motion for React for component-level transitions.
- Use GSAP ScrollTrigger only for pinning and scroll-scrub choreography.
- Use the existing Three.js sculpture; do not create a second WebGL renderer.
- One DOM element has one transform owner. Nest wrappers when Motion and GSAP both need transforms.
- Clean up all effects on route change/unmount.
- Respect reduced motion, touch, keyboard, low capability, and WebGL fallback.
- Do not force pinned horizontal scrolling on mobile.
- Never claim tests passed unless they were executed directly.

## Required workflow for each slice

1. Inspect the exact files the slice touches.
2. Change only files needed for that slice.
3. Run `npm run lint`, `npm run validate:data`, `npx vitest run`, and `npm run build`.
4. Fix any regressions caused by the changes.
5. Record verified results accurately.

---

## Architecture Phases Summary

- **Phase 0 — Repository audit**: Verify package managers, lockfiles, route composition, existing motion tokens, and stylesheets before making edits.
- **Phase 1 — Motion foundation**: Initialize `src/motion/gsapRegistry.ts`, scoped contexts, and desktop/mobile breakpoints cleanly with `gsap.matchMedia`.
- **Phase 2 — Arc card carousel & project filters**: Integrate `ArcCardCarousel` alongside difficulty, technology stack, and project type sorting/filtering without duplicating `PROJECTS`.
- **Phase 3 — Parallax & pinned headings**: Apply layered hero parallax (`ContourBackground`, intro headline, visual stage) and pinned desktop section headings (`About`, `Skills`) with normal-flow mobile/reduced-motion fallbacks.
- **Phase 4 — Sideways narrative & stacking cards**: Coordinate `HorizontalNarrative` and `StackingCards` using measured dimensions and touch scroll-snap fallbacks.
- **Phase 5 — Focus frame, certificate viewer & sliders**: Reuse `ProjectCaseStudyModal`, `CertificateViewerModal`, and `MotionSlider` with keyboard Escape handling, focus return, and aspect-ratio preservation.
- **Phase 6 — 3D scene scroll choreography**: Drive `HeroOrbitalSculpture` rotation via scroll progress while pausing offscreen/hidden renders and disposing GPU resources on unmount.
- **Phase 7 — Final distribution, QA & documentation**: Audit all routes across `320px`–`2560px`, light/dark themes, keyboard, touch, and reduced motion, and link `DESIGN.md` and `docs/IMPLEMENTATION_PLAYBOOK.md` from `README.md`.
