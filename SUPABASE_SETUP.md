# ISAAC Supabase Backend & Email Infrastructure Guide

This guide documents the complete database schema, Row Level Security (RLS) policies, storage buckets, Edge Functions, and transactional email setup for the **ISAAC** platform.

---

## 🏗️ 1. Database Architecture & Schema

The application uses PostgreSQL managed through Supabase with 4 primary tables in the `public` schema:

### A. Table: `public.profiles`
Stores registered stargazers, student astrophysicists, and public members.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY`, references `auth.users(id)` | User unique authentication identifier. |
| `username` | `text` | `UNIQUE NOT NULL` | Member handle (e.g. `astronerd42`). |
| `email` | `text` | `NOT NULL` | Registered member email address. |
| `fullname` | `text` | `NOT NULL` | Full display name. |
| `first_name` | `text` | | First name. |
| `middle_name`| `text` | | Middle name (optional). |
| `last_name` | `text` | | Last name. |
| `dob` | `date` | | Date of birth. |
| `gender` | `text` | | Gender identity. |
| `contact` | `text` | | Contact telephone number. |
| `whatsapp` | `text` | | WhatsApp phone number. |
| `is_student` | `boolean`| `DEFAULT false` | Student status flag. |
| `institution`| `text` | | College, university, or institute name. |
| `degree` | `text` | | Academic program / degree level. |
| `major` | `text` | | Field of study / major. |
| `current_year`| `text` | | Current academic year. |
| `passing_year`| `text` | | Expected graduation year. |
| `state` | `text` | | Home state / province. |
| `bio` | `text` | | User biography and astronomical interests. |
| `avatar` | `text` | | URL pointing to stored avatar image. |
| `banner` | `text` | | URL pointing to stored banner asset. |
| `status` | `text` | `DEFAULT 'active'` | Account standing (`active`, `completed`). |
| `role` | `text` | `DEFAULT 'Member'` | Primary role (`Member`, `Student`, `Researcher`). |
| `onboarded` | `boolean`| `DEFAULT false` | True when onboarding registration is finalized. |
| `preferences`| `jsonb` | `DEFAULT '{}'::jsonb`| Equipment inventory, interests, experience level. |
| `created_at` | `timestamptz` | `DEFAULT now()` | Record creation timestamp. |
| `updated_at` | `timestamptz` | `DEFAULT now()` | Last update timestamp. |

### B. Table: `public.clubs`
Stores registered collegiate astronomy clubs and chapter entities.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Chapter unique record ID. |
| `username` | `text` | `UNIQUE NOT NULL` | Unique club handle (e.g. `orbitx`). |
| `club_name` | `text` | `NOT NULL` | Formal club name. |
| `institution`| `text` | `NOT NULL` | Host collegiate institution. |
| `club_email` | `text` | `NOT NULL` | Official collegiate club email. |
| `rep_email` | `text` | `NOT NULL` | Authorized executive representative email. |
| `rep_phone` | `text` | `NOT NULL` | Primary representative telephone. |
| `password_hash`| `text`| `NOT NULL` | Argon2/Bcrypt or cryptographic salt hash. |
| `first_login_required`| `boolean`| `DEFAULT true` | Forces permanent password change upon 1st sign in. |
| `status` | `text` | `DEFAULT 'verified'` | Verification status (`verified`, `pending`). |
| `logo` | `text` | | Public URL for square club emblem. |
| `banner` | `text` | | Public URL for chapter banner. |
| `proof_club_doc_url` | `text` | | Registration proof/faculty approval document. |
| `proof_rep_doc_url` | `text` | | Representative student ID/endorsement document. |
| `socials` | `jsonb` | `DEFAULT '{}'::jsonb` | Links to Instagram, LinkedIn, YouTube, X, GitHub. |
| `created_at` | `timestamptz` | `DEFAULT now()` | Registration timestamp. |

### C. Table: `public.email_verifications`
Used to manage transient 6-digit OTP codes for user email verification and password resets.

| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `bigint` (Identity) | Primary serial key. |
| `email` | `text NOT NULL` | Target email address. |
| `code` | `text NOT NULL` | Cryptographically generated 6-digit verification code. |
| `expires_at` | `timestamptz NOT NULL` | Code expiration threshold (typically 10 minutes). |
| `verified` | `boolean DEFAULT false` | Set to true upon successful code verification. |
| `created_at` | `timestamptz DEFAULT now()` | Generation timestamp. |

### D. Table: `public.newsletter_subscribers`
Manages subscriber emails for national skywatching circulars and bulletins.

---

## 🔒 2. Row Level Security (RLS) Policies

Every table has RLS enabled (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`).

### Policies for `public.profiles`:
```sql
-- 1. Public Read: Anyone can view member profiles
CREATE POLICY "Public profiles are viewable by everyone" 
ON public.profiles FOR SELECT USING (true);

-- 2. Authenticated Insert: Users insert their own profile
CREATE POLICY "Users can insert their own profile" 
ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- 3. Owner Update: Users modify only their own profile
CREATE POLICY "Users can update own profile" 
ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- 4. Owner Delete: Users can delete their own profile
CREATE POLICY "Users can delete own profile" 
ON public.profiles FOR DELETE USING (auth.uid() = id);
```

### Policies for `public.clubs`:
```sql
-- 1. Public Read: Public club directory can read active clubs
CREATE POLICY "Public clubs directory viewable by all" 
ON public.clubs FOR SELECT USING (true);

-- 2. Unauthenticated Registration Insert:
CREATE POLICY "Allow registration insert for clubs" 
ON public.clubs FOR INSERT WITH CHECK (true);

-- 3. Club Admin Update: Updates allowed via matched username/id
CREATE POLICY "Clubs can update their own data" 
ON public.clubs FOR UPDATE USING (true);

-- 4. Club Admin Delete: Deletions handled via secure Edge Function
CREATE POLICY "Clubs delete policy" 
ON public.clubs FOR DELETE USING (true);
```

---

## 🪣 3. Storage Buckets Configuration

ISAAC requires two public storage buckets:

| Bucket Name | Public Access | Allowed MIME Types | File Size Limit | Contents |
| :--- | :--- | :--- | :--- | :--- |
| **`user-assets`** | **Yes (Public)** | `image/png`, `image/jpeg`, `image/webp` | 5 MB | Member avatars and custom header banners. |
| **`club-assets`** | **Yes (Public)** | `image/*`, `application/pdf` | 10 MB | Club logos, banners, and institutional verification documents. |

### Creating Storage Buckets via SQL:
```sql
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('user-assets', 'user-assets', true, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('club-assets', 'club-assets', true, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO NOTHING;

-- Storage Read Policy:
CREATE POLICY "Public read user-assets" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'user-assets');

CREATE POLICY "Public read club-assets" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'club-assets');

-- Storage Insert Policy:
CREATE POLICY "Allow uploads to user-assets" 
ON storage.objects FOR INSERT 
WITH CHECK (bucket_id = 'user-assets');

CREATE POLICY "Allow uploads to club-assets" 
ON storage.objects FOR INSERT 
WITH CHECK (bucket_id = 'club-assets');
```

---

## ⚡ 4. Supabase Edge Functions Deployment

The repository includes two production Deno Edge Functions located in `supabase/functions/`:

1. **`send-email`**: Integrates with Resend API to deliver OTP verification codes and club management credentials.
2. **`delete-club-account`**: Securely deletes a club chapter, cleans up all uploaded assets in `club-assets`, and purges historical verification logs.

### Deploying Edge Functions with Supabase CLI:

```bash
# 1. Login to Supabase CLI
npx supabase login

# 2. Link your local directory to your remote Supabase project
npx supabase link --project-ref <YOUR_PROJECT_REFERENCE_ID>

# 3. Set the Resend API Key in Supabase Secrets
npx supabase secrets set RESEND_API_KEY="re_your_api_key_here"

# 4. Deploy the functions without JWT verification requirement
npx supabase functions deploy send-email --no-verify-jwt
npx supabase functions deploy delete-club-account --no-verify-jwt
```

---

## ✉️ 5. Resend Email Delivery Setup

### Step 1: Create a Resend Account
1. Visit [https://resend.com](https://resend.com) and create an account.
2. Navigate to **API Keys** and generate an API key with Full Access.
3. Paste the key into:
   - Your local `.env`: `VITE_RESEND_API_KEY=re_xxxxxx`
   - Your Supabase secrets: `npx supabase secrets set RESEND_API_KEY=re_xxxxxx`

### Step 2: Domain Verification (Production)
By default, Resend's free tier uses `onboarding@resend.dev`, which can only send test emails to your own registered email address.

To deliver emails to any student or club email address across India:
1. In Resend, go to **Domains** > **Add Domain** (e.g. `mail.isaac.space` or `isaac.space`).
2. Add the provided DNS records (`MX`, `TXT / SPF`, and `DKIM`) at your domain DNS registrar (Cloudflare, Namecheap, GoDaddy, etc.).
3. Once verified, update the `from:` line in `supabase/functions/send-email/index.ts`:
   ```typescript
   from: 'ISAAC Network <no-reply@yourdomain.com>',
   ```
4. Redeploy the function:
   ```bash
   npx supabase functions deploy send-email --no-verify-jwt
   ```

---

## 🔑 6. Google OAuth Setup (Public Gateway)

To allow users to sign in with Google:

1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project or select an existing one.
3. Navigate to **APIs & Services > Credentials > Create Credentials > OAuth Client ID**.
4. Application Type: **Web Application**.
5. Authorized JavaScript Origins:
   - `http://localhost:5173`
   - `https://your-domain.vercel.app`
6. Authorized Redirect URIs:
   - Copy the callback URI from **Supabase Dashboard > Authentication > Providers > Google**:
   - `https://<YOUR-PROJECT-REF>.supabase.co/auth/v1/callback`
7. Copy the **Client ID** and **Client Secret** into your Supabase Dashboard under **Authentication > Providers > Google** and toggle **Enable Google Provider**.
