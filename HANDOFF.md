# ISAAC handoff

**Active edit** — Free

**Last change** — 2026-12-31 · Fixed loop gaps, hover rendering and background animation in DriftWall and arrow navigation in MediaViewerModal. Updated Gallery (`src/pages/gallery/`, `src/components/drift-wall/`, `public/images/gallery/`): synced with forum folder (14 removed), kept 11 Paramveer captures, added 9 APOW photos reusing `/landing/...` full images, shortened all 64 descriptions to one-liners, converted thumbs to WebP (69 JPG 1,546 KB → 64 WebP 776 KB; folder 18.77 → 15.70 MB), enlarged `Gallery` h1, refreshed subtitle copy, switched phone wall to 4 rows with tighter spacing, removed dead modal CSS, and fixed DriftWall resize reset, touch-hover freeze, off-screen/reduced-motion rAF, and hit-test layout cost. Build, ESLint, `git diff --check`, and browser checks (1440×900, 773×747, 390×844, 320×568, grid, viewer modal, Escape) passed.

**Next** — Review [Publications](http://127.0.0.1:4174/publications), [Recent events](http://127.0.0.1:4174/events#recent-events), site motion and [Clubs](http://127.0.0.1:4174/clubs). Missing marks for Ad Astra at BITS Hyderabad, Ethiraj, SPIT and Loyola use initials. Review the [About timeline](http://127.0.0.1:4174/about#timeline) with horizontal scrolling on smaller screens. Pending Team details include Sonalika’s institute, Shravan’s role and club, and open Outreach and Newsletter slots. Owner review of the hero credit wording (`Celestials` vs `Celestial`), the `Aniruddh` spelling (watermark says `ANIRUDDH_` while filename says `annirudh`), `@dariusdalal` Instagram URL if wanted, and the short factual captions for the 7 new APOW photos, alongside the existing review items ([Past events](http://127.0.0.1:4174/home#events), [Gallery](http://127.0.0.1:4174/gallery), [Events](http://127.0.0.1:4174/events), [club sign-in](http://127.0.0.1:4174/login?role=club)). No upcoming dates supplied.

## Check the checkout first

Vercel publishes from `main` on the GitHub fork. Start new work on a fresh branch from the latest `origin/main`. Run `git status -sb` and `git log -1 --oneline` to see the current checkpoint.

The parent folder contains `ISAAC-redesign-2026-12-30-e828c13.zip`, a verified copy of the 62 changed website files at this point. It contains only the changes relative to that commit. For recovery, compare it in a separate copy of the base revision before applying anything to the live workspace. Later edits require their own checkpoint.

## Shared preview

- Use [Home](http://127.0.0.1:4174/home), [Opening](http://127.0.0.1:4174/?intro=1), [About](http://127.0.0.1:4174/about), [Events](http://127.0.0.1:4174/events), [Personal sign-in](http://127.0.0.1:4174/login) and [Club sign-in](http://127.0.0.1:4174/login?role=club). A returning visitor may skip the opening at `/`.
- The current shared preview runs on **127.0.0.1:4174**. It serves the built `dist/` directory. The editor runs `npm.cmd run build` from the repo and refreshes the page after a successful build. Check that the browser actually shows the new version.
- If 4174 is offline, check the port first. If free, build and use `npm.cmd run preview -- --host 127.0.0.1 --port 4174 --strictPort`. Reuse a running server. A separate `npm.cmd run dev` session can provide hot reload during implementation. Use the URL Vite prints. Changes there still need a build for 4174.
- Sharing was cancelled. The temporary public tunnels were stopped. Keep previews on localhost until the owner requests otherwise.

## Where to look

| Area | Files and details |
| --- | --- |
| Opening and routing | `src/components/aurora-loader/` provides the shared `AuroraLoader` overlay, `LoadingProvider`, `useAuroraLoader`, and `AuroraSuspenseFallback`. `src/App.tsx` wires initial loading, routing, page metadata and shared wrappers. Check `src/App.css` and `src/index.css` for global styles. |
| Shared UI | `src/components/navbar/`, `footer/`, `cookie-consent/` and `media-viewer/` under `src/components/`. Home mounts its own footer and consent notice. Other routes generally mount them in App. |
| Home | `src/pages/home/Home.tsx` and `Home.css`. The APOW selection and four featured events are manually curated here. Check `/home#apow`, `/home#events` and `/home#sagan`. |
| Clubs | `src/pages/clubs/members.ts` holds 69 clubs across 42 cities, 68 dedicated inboxes and 65 marks. Locations are approximate. The map crop covers 64–100° E and 4–38° N. Keep the private registration files outside the repository. |
| About | `src/pages/about/About.tsx` and `About.css`. Includes the Mission Log timeline and Venus observation selector. |
| Events | `src/pages/events/Events.tsx`, `RecentEvents.tsx`, `Events.css` and `programme.ts`. All 16 events from 2025–26 are searchable after their final day in India. The carousel takes the latest nine completed events with posters, ordered by end date. Cosmothon uses an Instagram copy without the contact strip. Home has a separate selection. |
| Gallery | `src/pages/gallery/`, `src/components/drift-wall/`, `public/images/gallery/`. Originals stay in the parent astrophotography folder. |
| Publications | Add finished issues newest first in `Publications.tsx` with a cover, PDF and numbered WebP pages. The edition menu appears at two issues. The reader uses page images and the download retains text and links. Only Issue 1 is complete. The Issue 2 submissions and blog drafts stay outside the site. |
| Login | `src/pages/login/Login.tsx` and `Login.css`. Visual flows checked, live sign-in and email delivery unverified. Local development can reach production Supabase. |
| Assets | `public/landing/`, `public/images/about/`, `public/images/programme/` and `public/fonts/`. See [DESIGN.md](DESIGN.md) for sources and credit rules. |
| Other pages | Follow imports in `src/App.tsx` to the relevant `src/pages/` directory. Treat the remaining content and placeholders as needing review before reuse. |

## Review notes

- The Messier Marathon folder says 17 April. The event poster and observation timestamps support **16 April 2026**, which the archive uses.
- Gemini's earlier `../ISAAC_CONTEXT_NOTE.md` flagged first-load hero visibility, cookie overlap, footer contrast, focus rings and external requests. It predates the current header and build. Reproduce any reported behaviour on the current preview before changing it. Preserve keyboard focus indicators.
- The latest build warns about bundle size. Keep the repository lint baseline at zero errors and warnings.
- `.antigravity/ISAAC_CURRENT_PROJECT_CONTEXT.md` contains historical architecture notes. `instructions.md` contains a backlog. Verify older claims against current code and the owner's brief.

## Updating this file

Use the top three lines for the current task. Example active entry — **Gemini · Home quote spacing · src/pages/home/Home.css · 14:10 IST**. On completion, replace Last change with the result and checks, set Active edit to Free and note the next decision. Refresh stale details below when they change. Keep only the current handoff.
