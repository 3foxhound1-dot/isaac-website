# ISAAC handoff

**Active edit** — Codex · Clubs, globe, submitted logos and public details, audit follow-ups outside Resources · src/, public/images/, HANDOFF.md · 2026-12-30 22:42 IST

**Last change** — 2026-12-31 · Gemini redesigned `/team` into 4 unified **artwork-left / info-right** editorial bands (`src/pages/team/roster.ts`, `Team.tsx`, `Team.css`) with warm antique gold accent (`#f6d7a2`, removed `/team` from `#abc9ec` in `src/App.css:79`). Full `410px`-wide plates with museum credits & descriptions on the left: Donato Creti *Jupiter* (Core + Web-dev), cropped Étienne Léopold Trouvelot *The Great Comet of 1881* (`public/images/team/trouvelot-great-comet-1881.jpg`, 960×1276, 181 KB; Social Media & Outreach + Media Designing), Donato Creti *The Moon* (`public/images/team/creti-moon.jpg`, 960×1399, 341 KB; Newsletter & Content + Co-founders), and Johannes Vermeer *The Astronomer* moved to the left (Alumni). Updated rosters: `Sonalika Shaw` (`Celestia`, institution pending), `Shravan Dnyandev Ghuge` (role/club pending), Social Media & Outreach (Paramveer, Pranjal, Ruturaj + 2 placeholders), and Newsletter & Content (Vaibhav Rikhari at IIST, Sonalika Shaw, Sarthak Arora + 2 placeholders). Verified on `http://127.0.0.1:4174/team` across 1440×900, 773×747, 390×844, and 320×568 with 0 px overflow and zero errors (`npm.cmd run build` passed in 4.12 s). Earlier `/about` **Meet the team** CTA, `/clubs` Jamieson plate, `/home` intro line, and `AuroraLoader` preserved intact.

**Next** — Owner review of the hero credit wording (`Celestials` vs `Celestial`), the `Aniruddh` spelling (watermark says `ANIRUDDH_` while filename says `annirudh`), `@dariusdalal` Instagram URL if wanted, and the short factual captions for the 7 new APOW photos, alongside the existing review items ([Past events](http://127.0.0.1:4173/home#events), [Gallery](http://127.0.0.1:4173/gallery), [Events](http://127.0.0.1:4173/events), [club sign-in](http://127.0.0.1:4173/login?role=club)). No upcoming dates supplied.

## Check the checkout first

At handoff the current branch was `feature/events-and-login`, based on `e828c13`. The redesign is uncommitted and has moved beyond the original ZIP checkpoint. The landing, about and events branch names all pointed to the same base commit. A checkout from GitHub will lack the local redesign. Run `git status -sb` and inspect the actual files before editing.

The parent folder contains `ISAAC-redesign-2026-12-30-e828c13.zip`, a verified copy of the 62 changed website files at this point. It contains only the changes relative to that commit. For recovery, compare it in a separate copy of the base revision before applying anything to the live workspace. Later edits require their own checkpoint.

## Shared preview

- Use [Home](http://127.0.0.1:4173/home), [Opening](http://127.0.0.1:4173/?intro=1), [About](http://127.0.0.1:4173/about), [Events](http://127.0.0.1:4173/events), [Personal sign-in](http://127.0.0.1:4173/login) and [Club sign-in](http://127.0.0.1:4173/login?role=club). A returning visitor may skip the opening at `/`.
- Antigravity started the shared server on **127.0.0.1:4173**. It serves the built `dist/` directory. The editor runs `npm.cmd run build` from the repo and refreshes the page after a successful build. Check that the browser actually shows the new version.
- If 4173 is offline, check the port first. If free, build and use `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort`. Reuse a running server. A separate `npm.cmd run dev` session can provide hot reload during implementation. Use the URL Vite prints. Changes there still need a build for 4173.
- Sharing was cancelled. The temporary public tunnels were stopped. Keep previews on localhost until the owner requests otherwise.

## Where to look

| Area | Files and details |
| --- | --- |
| Opening and routing | `src/components/aurora-loader/` provides the shared `AuroraLoader` overlay, `LoadingProvider`, `useAuroraLoader`, and `AuroraSuspenseFallback`. `src/App.tsx` wires initial loading, routing, page metadata and shared wrappers. Check `src/App.css` and `src/index.css` for global styles. |
| Shared UI | `src/components/navbar/`, `footer/`, `cookie-consent/` and `media-viewer/` under `src/components/`. Home mounts its own footer and consent notice. Other routes generally mount them in App. |
| Home | `src/pages/home/Home.tsx` and `Home.css`. The APOW selection and four featured events are manually curated here. Check `/home#apow`, `/home#events` and `/home#sagan`. |
| About | `src/pages/about/About.tsx` and `About.css`. Includes the Mission Log timeline and Venus observation selector. |
| Events | `src/pages/events/Events.tsx`, `Events.css` and `programme.ts`. The programme has 15 entries from 2025–26. Dates use India time and include the final day. The two latest completed events stay searchable. Home has a separate selection. Keep overlapping facts consistent. |
| Gallery | `src/pages/gallery/`, `src/components/drift-wall/`, `public/images/gallery/`. Originals stay in the parent astrophotography folder. |
| Login | `src/pages/login/Login.tsx` and `Login.css`. Visual flows checked, live sign-in and email delivery unverified. Local development can reach production Supabase. |
| Assets | `public/landing/`, `public/images/about/`, `public/images/programme/` and `public/fonts/`. See [DESIGN.md](DESIGN.md) for sources and credit rules. |
| Other pages | Follow imports in `src/App.tsx` to the relevant `src/pages/` directory. Treat the remaining content and placeholders as needing review before reuse. |

## Review notes

- The Messier Marathon folder says 17 April. The event poster and observation timestamps support **16 April 2026**, which the archive uses.
- Gemini's earlier `../ISAAC_CONTEXT_NOTE.md` flagged first-load hero visibility, cookie overlap, footer contrast, focus rings and external requests. It predates the current header and build. Reproduce any reported behaviour on the current preview before changing it. Preserve keyboard focus indicators.
- Earlier builds warned about bundle size and mixed imports of ImageCropper. Existing lint issues in App and Login predate the latest changes. Compare with the current baseline before attributing errors to a new edit.
- `.antigravity/ISAAC_CURRENT_PROJECT_CONTEXT.md` contains historical architecture notes. `instructions.md` contains a backlog. Verify older claims against current code and the owner's brief.

## Updating this file

Use the top three lines for the current task. Example active entry — **Gemini · Home quote spacing · src/pages/home/Home.css · 14:10 IST**. On completion, replace Last change with the result and checks, set Active edit to Free and note the next decision. Refresh stale details below when they change. Keep only the current handoff.
