# ISAAC Website — Post-Launch Implementation Backlog & Instructions

This document tracks items from the production checklist deferred for future integration, along with implementation guides and environment requirements.

---

## 1. Item 9: Web Analytics & Traffic Telemetry

### Current Status
Deferred pending selection of provider credentials and privacy compliance alignment.

### Integration Options

#### Option A: Vercel Web Analytics & Speed Insights (Recommended for Vercel Deployments)
- **Why**: Zero-cookie, privacy-friendly, zero external tracker script overhead, and native integration with the Vercel dashboard.
- **Steps**:
  1. Install packages:
     ```bash
     npm install @vercel/analytics @vercel/speed-insights
     ```
  2. Inject into `src/App.tsx`:
     ```tsx
     import { Analytics } from '@vercel/analytics/react'
     import { SpeedInsights } from '@vercel/speed-insights/react'

     // Inside App return:
     <Analytics />
     <SpeedInsights />
     ```
  3. Enable Analytics in the Vercel project console under **Settings > Analytics**.

#### Option B: Google Analytics (GA4)
- **Steps**:
  1. Obtain a Measurement ID (`G-XXXXXXXXXX`) from Google Analytics console.
  2. Store in environment variables (`.env.local` and `.env.production`):
     ```env
     VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX
     ```
  3. Add conditional GA script loading in `index.html` or through a custom hook respecting the user's cookie consent selection (`isaac_cookie_consent === 'all'`).

#### Option C: Supabase Logs & Realtime Analytics
- **Steps**:
  1. Monitor traffic, queries, and auth events directly in the Supabase Dashboard (`Logs & Analytics`).
  2. Track custom events with RPC or audit log tables.

---

## 2. Item 12: Custom OpenGraph & Social Share Preview Images

### Current Status
Global OpenGraph and Twitter card meta tags are configured in `index.html` and dynamically synchronized per route in `src/App.tsx`. The current fallback preview image points to `/logo/ISAAC logo.png`.

### Next Steps: Dedicated 1200×630 High-Resolution OG Asset
1. **Design Specifications**:
   - Resolution: `1200 × 630 px` (Standard 1.91:1 ratio)
   - Color Scheme: Deep space `#050508` background, glowing celestial orbits, ISAAC monogram in `#fcfeed`, and subtitle *"Indian Synergy of Astronomy & Astrophysics Clubs"*.
   - File formats: PNG/WebP placed at `public/images/isaac-og-card.png`.
2. **Configuration in `index.html`**:
   ```html
   <meta property="og:image" content="https://isaac.space/images/isaac-og-card.png" />
   <meta property="og:image:width" content="1200" />
   <meta property="og:image:height" content="630" />
   <meta name="twitter:image" content="https://isaac.space/images/isaac-og-card.png" />
   ```
3. **Route-Specific Dynamic Previews**:
   - For `/clubs`, `/events`, and `/gallery`, custom previews can be generated or selected dynamically in the `routeMeta` record in `src/App.tsx`.

---

## 3. Item 19: Broken Link & Placeholder Content Audit

### Current Status
All internal core routes (`/`, `/about`, `/clubs`, `/events`, `/resources`, `/gallery`, `/constellations`, `/team`, `/publications`, `/faq`, `/privacy`, `/terms`, `/login`, `/dashboard`) are wired to components with 404 fallback routing.

### Areas for Final Review & Content Expansion
1. **External Social Handles**:
   - In `src/components/footer/footer.tsx`:
     - `https://instagram.com/isaac`
     - `https://linkedin.com/company/isaac`
     - `https://youtube.com/@isaac`
     - `https://x.com/isaac`
   - Update these URLs once the official registered ISAAC national handles are claimed.
2. **Team Directory (`/team`)**:
   - Populate actual council members, collegiate advisors, and working group chairs once confirmed by the steering committee.
3. **Publications (`/publications`)**:
   - Transition placeholder arXiv/bulletin cards to live Firestore query fetching approved student research preprints.
4. **Automated Broken Link CI Check**:
   - Run broken link checker before production release:
     ```bash
     npx broken-link-checker https://isaac.space -ro
     ```
