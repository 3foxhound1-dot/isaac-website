# ISAAC — Indian Synergy of Astronomy & Astrophysics Clubs

> The official digital ecosystem connecting collegiate astronomy clubs, research societies, student astrophysicists, and amateur stargazers across India.

[![Production Ready](https://img.shields.io/badge/status-production--ready-brightgreen.svg)]()
[![Stack](https://img.shields.io/badge/frontend-React%20%7C%20Vite%20%7C%20TypeScript-blue.svg)]()
[![Database](https://img.shields.io/badge/backend-Supabase%20%28PostgreSQL%29-3ECF8E.svg)]()
[![Deploy](https://img.shields.io/badge/deployment-Vercel-black.svg)]()

---

## 🌌 Platform Overview

**ISAAC** provides a unified national framework for collegiate space science chapters. The platform coordinates inter-college observational expeditions, open astronomical datasets, processing pipelines, club governance, and verified membership credentials.

### Key Capabilities
- **Public & Community Gateway:** Explore active astronomy clubs across India, 3D interactive celestial sphere, constellations atlas, observational field manuals, and open astrophotography data pipelines.
- **Member (User) Portal:** Seamless Google OAuth onboarding, email OTP verification, customized astronomical profiles (instruments, experience levels, research interests), personal dashboards, telemetry cards, and complete account lifecycle management.
- **Club Administration Deck:** Secure chapter registration with document proof validation, automated dual-channel email credentials delivery via Resend, mandatory first-login password rotation, chapter dashboard, member roasters, and asset management.
- **Cosmic Design Engine:** Custom Vanilla CSS glassmorphic aesthetic inspired by deep space, responsive across ultra-wide desktops and mobile devices with zero external component libraries.

---

## 🛠️ Architecture & Tech Stack

| Domain | Technology | Description |
| :--- | :--- | :--- |
| **Frontend Framework** | **React 18 + Vite + TypeScript** | High-throughput, type-safe Single Page Application (SPA). |
| **Styling Engine** | **Vanilla CSS & CSS Custom Properties** | Bespoke design system, glassmorphism, responsive micro-animations. |
| **Backend & Database** | **Supabase (PostgreSQL 15)** | Relational database with strict Row Level Security (RLS). |
| **Authentication** | **Supabase Auth + Custom OTP Services** | Google OAuth + 6-digit cryptographic email verification codes. |
| **Edge Functions** | **Deno / Supabase Edge Functions** | Serverless functions (`send-email`, `delete-club-account`). |
| **Email Delivery** | **Resend API** | High-deliverability transactional emails for OTPs and access keys. |
| **Object Storage** | **Supabase Storage** | Public buckets (`user-assets`, `club-assets`) for avatars, banners, and logos. |
| **Cartography & 3D** | **MapTiler GL & Three.js** | Interactive 3D Earth, celestial globes, and national observatory maps. |
| **Deployment Target** | **Vercel** | Edge network hosting with automated SPA routing and fast builds. |

---

## 🗺️ Route Map & Access Portals

| Route | Portal / Feature | Description |
| :--- | :--- | :--- |
| `/` or `/home` | **Primary Flight Deck** | Hero, interactive 3D celestial elements, mission overview. |
| `/about` | **About ISAAC** | History, national mission, governing council charter. |
| `/clubs` | **National Club Directory** | Interactive map and filterable registry of Indian astronomy clubs. |
| `/club/:id` | **Public Club Profile** | Public chapter profile, telescope inventory, executive board. |
| `/events` | **National Expeditions & Star Parties** | Filterable calendar of upcoming skywatching events. |
| `/resources` | **Open Observatory Resources** | Field guides, Siril/Python processing pipelines, telescope manuals. |
| `/constellations` | **Constellations Atlas** | Interactive star map and constellation catalog. |
| `/gallery` | **National Astrophotography Gallery** | High-resolution astrophotography submissions with EXIF viewer. |
| `/team` | **National Council & Working Groups** | Executive directorate, chapter coordinators, advisory board. |
| `/publications` | **Research & Preprint Archive** | *In development for v1.1 release.* |
| `/login` | **Unified Access Gateway** | Dual gateway for Public Users (OAuth) and Club Admins. |
| `/onboarding?role=user` | **User Registration & Profile Setup** | Multi-step onboarding with live progress tracker. |
| `/onboarding?role=club` | **Club Chapter Registration** | Chapter onboarding, document proof upload, credential generation. |
| `/dashboard?role=user` | **User Member Dashboard** | Profile management, telemetry stats, security settings. |
| `/club/:id?dashboard=true` | **Club Administration Deck** | Chapter settings, executive updates, asset maintenance. |

---

## 🚀 Quick Start (Development)

Getting started takes under 2 minutes:

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_ORGANIZATION/isaac-website.git
cd isaac-website

# 2. Install dependencies
npm install

# 3. Create your local environment file
cp .env.example .env

# 4. Fill in your credentials in .env, then launch:
npm run dev
```

For detailed setup instructions, visit [**SETUP.md**](./SETUP.md).

---

## 📂 Project Structure

```
isaac-website/
├── .env.example              # Documented environment variables template
├── .gitignore                # Git ignore rules (protects keys and temporary files)
├── README.md                 # Main project documentation
├── SETUP.md                  # Quickstart developer onboarding guide
├── SUPABASE_SETUP.md         # Database schema, RLS, Edge Functions & Resend guide
├── TRANSFER_GUIDE.md         # Repository, Vercel, Supabase & Resend transfer guide
├── index.html                # Application root with SEO metadata & fonts
├── package.json              # NPM dependencies & scripts
├── public/                   # Static assets (favicons, 3D models, fonts, earth textures)
│   ├── assets/               # Preprocessed astronomical textures & vectors
│   ├── earth/                # Map & celestial textures
│   ├── fonts/                # D-DIN, Cascadia Code & local typography
│   ├── models/               # 3D GLTF models
│   └── sitemap.xml           # Production sitemap
├── src/
│   ├── App.tsx               # Main routing engine, route guards & session sync
│   ├── supabase.ts           # Type-safe Supabase client initialization
│   ├── components/           # Reusable UI components (Navbar, Footer, 3D Logo, Modals)
│   ├── pages/                # Page views & feature routes
│   │   ├── home/             # Landing flight deck
│   │   ├── login/            # Dual user / club authentication gateway
│   │   ├── onboarding/       # Multi-step User & Club onboarding with progress bar
│   │   ├── dashboard/        # Member & Club administration dashboards
│   │   ├── clubs/            # National club registry & map
│   │   ├── events/           # Events & star parties
│   │   ├── resources/        # Open resources & data pipelines
│   │   └── publications/     # Preprints archive (v1.1)
│   ├── services/             # Core business logic (Email OTP, Auth, Supabase sync)
│   │   └── emailAuthService.ts
│   └── types/                # TypeScript interfaces and database schemas
└── supabase/
    ├── functions/            # Edge Functions deployed on Supabase Deno runtime
    │   ├── send-email/       # Transactional email dispatcher via Resend API
    │   └── delete-club-account/ # Secure club data & storage purge handler
    └── migrations/           # Versioned SQL migrations for schema and RLS policies
```

---

## 📚 Essential Documentation

- [**SETUP.md**](./SETUP.md) — Prerequisites, environment variables, local server, and production builds.
- [**SUPABASE_SETUP.md**](./SUPABASE_SETUP.md) — Schema definitions, RLS policies, Storage buckets, Edge Function deployment, and Resend setup.
- [**TRANSFER_GUIDE.md**](./TRANSFER_GUIDE.md) — Complete guide for transferring GitHub, Vercel, Supabase, and domain ownership to a new maintainer.

---

## 📄 License & Maintainer

Maintained by the **Indian Synergy of Astronomy & Astrophysics Clubs (ISAAC)** engineering working group.
Released under the **MIT License**.
