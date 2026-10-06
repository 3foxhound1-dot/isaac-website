# ISAAC Developer Setup & Installation Guide

This guide provides end-to-end instructions for setting up the **ISAAC** platform locally on your development machine.

---

## 📋 Prerequisites

Before proceeding, verify that you have the following installed on your operating system:

| Tool | Minimum Version | Recommended | Verification Command |
| :--- | :--- | :--- | :--- |
| **Node.js** | `v18.17.0` | `v20.x` or `v22.x` (LTS) | `node -v` |
| **npm** | `v9.0.0` | `v10.x` | `npm -v` |
| **Git** | `v2.30.0` | Latest | `git --version` |

---

## ⚡ Quickstart (4 Steps)

### Step 1: Clone the Repository
Clone the codebase to your local workspace:

```bash
git clone https://github.com/YOUR_ORGANIZATION/isaac-website.git
cd isaac-website
```

### Step 2: Install Dependencies
Install all required Node dependencies:

```bash
npm install
```

### Step 3: Configure Environment Variables
Duplicate the documented `.env.example` file into `.env`:

```bash
cp .env.example .env
```

Open `.env` in your text editor and set your active credentials:

```ini
# Supabase Project Credentials (Settings > API)
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_public_key

# MapTiler API Key (https://cloud.maptiler.com)
VITE_MAPTILER_API_KEY=your_maptiler_api_key

# Resend API Key (https://resend.com)
VITE_RESEND_API_KEY=your_resend_api_key
```

> [!TIP]
> Refer to [**SUPABASE_SETUP.md**](./SUPABASE_SETUP.md) if you are setting up a brand-new Supabase project or need instructions for configuring your keys.

### Step 4: Run the Development Server
Launch the local Vite development engine:

```bash
npm run dev
```

The application will launch at: **`http://localhost:5173`** (or your local assigned port).

---

## 🏗️ Available NPM Scripts

| Command | Action | Description |
| :--- | :--- | :--- |
| `npm run dev` | **Start Dev Engine** | Launches Vite with Hot Module Replacement (HMR). |
| `npm run build` | **Production Build** | Compiles TypeScript (`tsc -b`) and bundles optimized production assets via Vite into `/dist`. |
| `npm run preview` | **Preview Build** | Serves the production `/dist` bundle locally for pre-release testing. |
| `npx tsc --noEmit` | **Typecheck** | Runs full static analysis across all TypeScript files without generating output files. |

---

## 🔍 Validation & Sanity Checks

After launching the site locally:
1. **Public Navigation:** Visit `http://localhost:5173/` and navigate through `/about`, `/clubs`, `/events`, and `/resources`.
2. **User Gateway:** Click **LOGIN** > **PUBLIC GATEWAY** > **Continue with Google**. Verify you are directed to email OTP verification and then `/onboarding?role=user`.
3. **Club Gateway:** Click **LOGIN** > **REGISTER CHAPTER**. Verify you can navigate the multi-step club registration form and reach the document upload step.
4. **Sign Out:** Log out from any active session and confirm you are returned smoothly to `/home`.

---

## 🛠️ Common Troubleshooting

### 1. "Failed to fetch" on Supabase queries
- **Cause:** Incorrect `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` in `.env`.
- **Solution:** Verify the URL has `https://` prefix and matches the project reference in your Supabase dashboard under **Project Settings > API**.

### 2. Google OAuth Redirect Mismatch
- **Cause:** Supabase Auth is redirecting to the production URL instead of `http://localhost:5173`.
- **Solution:** Go to **Supabase Dashboard > Authentication > URL Configuration**:
  - Set **Site URL** to `http://localhost:5173` (for local development) or your production domain.
  - Add `http://localhost:5173/**` and `http://localhost:5173/login` to **Redirect URLs**.

### 3. Resend OTP emails not arriving
- **Cause:** Using default `onboarding@resend.dev` sender address on a free Resend plan will only deliver emails to the account owner's registered email address.
- **Solution:** Verify a custom domain in Resend (`resend.com/domains`) and update the `from:` address in `supabase/functions/send-email/index.ts`. For more details, consult [**SUPABASE_SETUP.md**](./SUPABASE_SETUP.md).

---

## 📞 Support & Community

For technical questions or contributions, submit an issue on the GitHub repository or contact the ISAAC technology working group.
