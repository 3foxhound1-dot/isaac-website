# ISAAC Platform Transfer & Handover Guide

This document outlines the step-by-step procedures for transferring ownership of the **ISAAC** ecosystem — including the **GitHub repository**, **Vercel deployment**, **Supabase backend**, and third-party APIs — to a new developer, organization, or maintainer.

---

## 🗂️ Checklist Overview

- [ ] **GitHub Repository:** Transfer ownership or invite new admin with owner privileges.
- [ ] **Supabase Organization & Project:** Transfer project ownership or re-link local repo to the new organization.
- [ ] **Vercel Deployment:** Transfer project or import repository to the new Vercel account.
- [ ] **Resend Transactional Email:** Add team member or rotate API keys on custom domain.
- [ ] **MapTiler Cartography:** Update `VITE_MAPTILER_API_KEY` to the new account.
- [ ] **DNS & Custom Domain:** Point domain records to Vercel.

---

## 🐙 1. GitHub Repository Transfer

There are two recommended ways to hand over the GitHub repository:

### Method A: Direct Repository Transfer (Preserves URL redirects & history)
1. Go to your GitHub repository: `https://github.com/CURRENT_OWNER/isaac-website`.
2. Click **Settings** (tab on the top right).
3. Scroll to the bottom to the **Danger Zone**.
4. Click **Transfer ownership**.
5. Enter the username or organization name of the new owner.
6. Type the repository name to confirm, and click **I understand, transfer this repository**.
7. The new owner will receive an email invitation to accept the transfer.

### Method B: Push to a Fresh Remote
If the recipient wants the repository under their personal account without a formal transfer:
```bash
# 1. Add their remote
git remote add new-origin https://github.com/NEW_OWNER/isaac-website.git

# 2. Push all branches and tags
git push new-origin main --tags
```

---

## ⚡ 2. Supabase Project Transfer

### Option A: Transferring the Existing Supabase Project (Zero Downtime)
If you want to transfer the existing live database and Edge Functions directly:

1. Log into your [Supabase Dashboard](https://supabase.com/dashboard).
2. Open the ISAAC project.
3. In the left navigation, go to **Project Settings** > **General**.
4. Scroll down to the **Transfer Project** section.
5. Select the destination **Organization** (the recipient must have invited you to their organization as an Owner or Administrator first).
6. Click **Transfer Project**.
7. All database records, storage buckets, Auth users, and Edge Functions transfer immediately with no change in endpoint URLs.

### Option B: Deploying on a New Fresh Supabase Project
If the new maintainer wants to spin up an independent Supabase project:

1. Create a new project on [Supabase](https://supabase.com/dashboard).
2. Note the new **Project URL** and **Anon Public Key**.
3. Apply the SQL migrations in order from the `supabase/migrations/` directory using the **SQL Editor** in the Supabase Dashboard, or link locally:
   ```bash
   npx supabase login
   npx supabase link --project-ref <NEW_PROJECT_REF>
   npx supabase db push
   ```
4. Create the storage buckets (`user-assets` and `club-assets`) following [**SUPABASE_SETUP.md**](./SUPABASE_SETUP.md).
5. Deploy Edge Functions:
   ```bash
   npx supabase secrets set RESEND_API_KEY="re_xxxxxx"
   npx supabase functions deploy send-email --no-verify-jwt
   npx supabase functions deploy delete-club-account --no-verify-jwt
   ```

---

## ▲ 3. Vercel Hosting Transfer

### Method A: Transferring Within Vercel
1. Log into [Vercel](https://vercel.com/dashboard).
2. Select the `isaac-website` project.
3. Navigate to **Settings** > **General**.
4. Scroll to **Transfer Project**.
5. Enter the target Vercel account username or Team slug.
6. Click **Transfer**.

### Method B: New Vercel Project Import (Recommended if repo was moved)
1. On the recipient's Vercel dashboard, click **Add New...** > **Project**.
2. Select the transferred GitHub repository (`isaac-website`).
3. Framework Preset: **Vite** (auto-detected).
4. Build Command: `npm run build` (auto-detected).
5. Output Directory: `dist` (auto-detected).
6. In **Environment Variables**, add the 4 production keys:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_MAPTILER_API_KEY`
   - `VITE_RESEND_API_KEY`
7. Click **Deploy**.

---

## ✉️ 4. Resend & Third-Party APIs

### Resend API (Transactional Email)
1. In [Resend](https://resend.com/team), go to **Settings > Team**.
2. Invite the new owner's email address as an **Admin**.
3. Once accepted, transfer ownership under **Organization Settings**.
4. If setting up fresh, the new maintainer adds their sending domain, updates DNS records, and updates `VITE_RESEND_API_KEY` in Vercel and Supabase secrets.

### MapTiler (Cartography & 3D Globe)
1. The new maintainer can create a free account at [MapTiler Cloud](https://cloud.maptiler.com/).
2. Under **Account > API Keys**, create a new key and add allowed origins (`https://your-domain.vercel.app`, `http://localhost:5173`).
3. Set the key in Vercel as `VITE_MAPTILER_API_KEY`.

---

## 🌐 5. Custom Domain Configuration (Vercel)

To link an official production domain (e.g. `isaac.space`):

1. Go to your Vercel Project > **Settings** > **Domains**.
2. Type `isaac.space` and click **Add**.
3. Choose the recommended redirection: redirect `isaac.space` to `www.isaac.space` (or vice-versa).
4. Configure your domain registrar's DNS records according to the Vercel prompt:
   - **A Record:** `@` points to `76.76.21.21`
   - **CNAME Record:** `www` points to `cname.vercel-dns.com`
5. Once DNS propagates, SSL certificates are issued automatically by Let's Encrypt.
6. Update **Google Cloud Console** and **Supabase Auth** Authorized URLs with the new custom domain:
   - Supabase Auth > URL Configuration > Site URL: `https://isaac.space`
   - Add `https://isaac.space/**` and `https://isaac.space/login` to Redirect URLs.
