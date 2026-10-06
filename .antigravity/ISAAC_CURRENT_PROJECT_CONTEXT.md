# ISAAC Web Platform — Current Project Context

**Purpose:** Comprehensive architecture and state document for Shravan, incoming engineers, and Antigravity. This document records the exact state of the ISAAC platform, active technology stack, completed production systems, database models, and future roadmap.

---

## 1. Project Identity & Mission

**ISAAC** = **Indian Synergy of Astronomy & Astrophysics Clubs**

ISAAC is the national digital ecosystem connecting collegiate astronomy clubs, research societies, student astrophysicists, and amateur stargazers across India.

### Core Ecosystem Pillars
1. **Public Gateway & Observatories Directory:** Public directory of verified collegiate clubs across India, 3D interactive celestial sphere, 88 constellations atlas, open astrophotography data pipelines, and field manuals.
2. **Member (Public User) Portal:** Seamless Google OAuth onboarding, 6-digit email OTP verification, customized astronomical profiles (instruments, experience levels, research interests), personal dashboards, telemetry cards, and complete account lifecycle management.
3. **Club Administration Deck:** Chapter registration with document proof upload, automated dual-channel email credentials delivery via Resend, mandatory first-login password rotation, chapter dashboard, member roasters, and asset management.
4. **Research & Publications Archive (v1.1):** National open-access research repository for student astrophysics preprints, collegiate observational bulletins, and computational astronomy workflows.

---

## 2. Active Technology Stack

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Frontend Framework** | **React 18 + Vite 8 + TypeScript** | Strict static typing, ES modules, fast HMR. |
| **Styling & Design System** | **Vanilla CSS (Custom Tokens)** | Deep-space dark aesthetics, glassmorphism, responsive micro-animations, zero UI bloat libraries. |
| **Backend & Database** | **Supabase (PostgreSQL 15)** | Row Level Security (RLS), ACID compliance, relational foreign keys. |
| **Authentication** | **Supabase Auth + Custom OTP Services** | Google OAuth + 6-digit cryptographic email verification codes + Argon2/hash passwords. |
| **Serverless Functions** | **Supabase Edge Functions (Deno)** | `send-email` (Resend integration), `delete-club-account` (secure purge). |
| **Transactional Email** | **Resend API** | High-deliverability transactional emails for OTPs and access keys. |
| **Object Storage** | **Supabase Storage** | Public buckets (`user-assets`, `club-assets`) for avatars, banners, and documents. |
| **Cartography & 3D** | **MapTiler GL & Three.js** | Interactive 3D Earth, celestial globes, and national observatory maps. |
| **Hosting & Deployment** | **Vercel** | Edge Network deployment, automatic preview builds, and clean SPA route rewriting. |

> [!NOTE]
> **Firebase Deprecation:** The project has been **completely migrated from Firebase/Firestore to Supabase (PostgreSQL)**. All authentication, database persistence, and file storage now execute through Supabase.

---

## 3. Database Schema & Architecture

Managed in Supabase under the `public` schema with RLS enforced:

### 1. `public.profiles` (User Accounts)
- Primary Key: `id` (UUID references `auth.users.id`).
- Profile Identity: `username` (unique), `email`, `fullname`, `first_name`, `middle_name`, `last_name`, `dob`, `gender`, `contact`, `whatsapp`.
- Academic & Role Context: `is_student`, `institution`, `degree`, `major`, `current_year`, `passing_year`, `state`, `bio`, `role` (`Member`, `Student`, `Researcher`).
- Media & State: `avatar`, `banner`, `status` (`active`, `completed`), `onboarded` (boolean).
- Telescopes & Preferences: `preferences` (JSONB: equipment inventory, astronomical interests, experience level).
- Security Policies: Public read (`SELECT true`), Authenticated user insert/update/delete (`auth.uid() = id`).

### 2. `public.clubs` (Collegiate Chapters)
- Primary Key: `id` (UUID default `gen_random_uuid()`).
- Chapter Identity: `username` (unique), `club_name`, `institution`, `est_year`.
- Authentication & Credentials: `password_hash`, `first_login_required` (boolean default `true`).
- Contact & Executive: `club_email`, `rep_email`, `rep_phone`, `rep_first_name`, `rep_last_name`, `rep_designation`.
- Media & Verification: `logo`, `banner`, `proof_club_doc_url`, `proof_rep_doc_url`, `status` (`verified`, `pending`).
- Coordinates & Socials: `latitude`, `longitude`, `socials` (JSONB: Instagram, LinkedIn, YouTube, X, GitHub).
- Security Policies: Public read, unauthenticated registration insert, authenticated club update/delete.

### 3. `public.email_verifications` (OTP Verification)
- Columns: `id`, `email`, `code` (6-digit), `expires_at`, `verified`, `created_at`.
- Lifecycle: Temporary storage for 10-minute validity OTP codes during onboarding and password resets.

### 4. `public.newsletter_subscribers` (Circulars)
- Columns: `id`, `email`, `created_at`.

### 5. Storage Buckets (`user-assets` & `club-assets`)
- `user-assets`: Public bucket for avatars and custom profile banners.
- `club-assets`: Public bucket for logos, chapter banners, and verification proof PDFs/images.

---

## 4. Completed Systems & Production Flows

### A. Member Authentication & Onboarding
1. User clicks **"Continue with Google"** on `/login`.
2. Supabase OAuth returns active session:
   - If user already exists in `public.profiles` with `onboarded === true` -> immediately routes to `/dashboard?role=user`.
   - If new user -> Supabase session established, generates 6-digit OTP to user's Google email, and opens the verification card on `/login`.
3. User enters 6-digit code in the glassmorphic `CodeSlots` component:
   - Validates against `public.email_verifications`.
   - Marks `isaac_email_verified = 'true'`.
   - Routes immediately to `/onboarding?role=user`.
4. User completes the multi-step onboarding form (Avatar, Banner, Personal Details, Academic Profile, Astronomical Interests, Telescope Gear).
5. User clicks **"Complete Onboarding"**:
   - In-button animated progress bar reflects real-time stages (28% Avatar, 52% Banner, 92% Database, 100% Complete).
   - Upserts complete record to `public.profiles`.
   - Navigates directly to `/dashboard?role=user` with **zero intermediate success dialogs**.

### B. Club Chapter Registration & Credentials Dispatch
1. Club representative clicks **"Register Chapter"** on `/login` and fills the multi-step form on `/onboarding?role=club`.
2. Uploads 1:1 square club logo, 16:9 banner, institutional registration proof, and representative authorization document.
3. Submitting the form:
   - Real-time in-button progress bar tracks asset uploads and database insertion into `public.clubs`.
   - Generates a secure temporary password.
   - Triggers Supabase Edge Function `send-email` via Resend to dispatch official credentials to **both** the club official email and the representative personal email.
   - Displays prominent notice on `/login?role=club` alerting the admin that credentials were sent to their inboxes.
4. Club logs in using their username and temporary password:
   - Prompted immediately to set a permanent encrypted password before accessing the club dashboard.

### C. Dashboards & Profile Management
- **User Dashboard (`/dashboard?role=user`):**
  - Fetches real data dynamically from `public.profiles` using authenticated session.
  - Profile Settings tab allows modifying all fields (Name, Academic, Bio, Role, Degree, State, Interests).
  - Account deletion modal executes complete deletion across `public.profiles`, signs out Supabase session, clears storage, and redirects to `/home`.
- **Club Dashboard (`/club/:username?dashboard=true`):**
  - Live chapter administration deck for managing profile, equipment, executive board, and club assets.

### D. Session & Cookie Management
- Both User and Club logouts call `supabase.auth.signOut()`, clear user session keys, and route cleanly to `/home`.
- Cookie consent (`isaac_cookie_consent`) is persisted in both `localStorage` and a 1-year persistent HTTP cookie, protected from session resets.

### E. Work-in-Progress Transparency
- `/publications` features an astronomical glassmorphism status card:
  - **Badge:** `✦ IN DEVELOPMENT • LAUNCHING IN v1.1`
  - **Title:** `RESEARCH & PUBLICATIONS ARCHIVE`
  - **Action:** `Return to Orbit` button taking visitors back to `/home`.

---

## 5. Development & Transfer Documentation Suite

The repository contains complete developer documentation:
- [**`README.md`**](../README.md): High-level overview, architecture, route map, and folder structure.
- [**`SETUP.md`**](../SETUP.md): 4-step quickstart developer setup and environment configuration.
- [**`SUPABASE_SETUP.md`**](../SUPABASE_SETUP.md): Database schemas, RLS policies, Storage buckets, Edge Function deployment, and Resend setup.
- [**`TRANSFER_GUIDE.md`**](../TRANSFER_GUIDE.md): Complete instructions for transferring GitHub, Vercel, Supabase, and Resend projects.
- [**`.env.example`**](../.env.example): Documented template for all 4 external environment variables.

---

## 6. Future Roadmap (v1.1+)

1. **Publications Engine:** Peer-reviewed student astrophysics preprint submission, arXiv bibtex indexing, and automated PDF preview viewer.
2. **National Expeditions & Star Parties:** Community submission workflow allowing verified clubs to submit telescope meetups and star parties for national calendar publication.
3. **National Astrophotography Gallery Pipeline:** Direct upload pipeline allowing clubs to submit FITS/processed astrophotography with automated EXIF plate-solving.
4. **Admin Review Console:** Dedicated national steering committee console for reviewing and verifying pending collegiate club applications.

---

**Last Updated:** October 2026  
**Status:** Stable Production Handoff Ready (`0 Errors`, `Build Time: 6.8s`)
