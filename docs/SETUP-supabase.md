# Setting up Supabase

_Last updated: 17 November 2026._

This guide is for the project owner. It connects the LibreMedicine web app (in `web/`) to a free Supabase project so that sign-up and login work. It takes about 30 minutes. You do not need to write any code.

Supabase's dashboard changes from time to time. If a menu name below doesn't match exactly, look for the closest equivalent; the steps stay the same.

> **Never commit real keys.** Your keys go only in `web/.env.local`, which git ignores. `web/.env.example` must keep placeholder values.

## Before you start

You need:

- A Supabase account (free): https://supabase.com
- A Google account, only if you want "Continue with Google" (optional, step 4)
- The repository on your computer, with Node.js installed

## 1. Create a Supabase project

1. Sign in at https://supabase.com and open the dashboard.
2. Click **New project**.
3. Name it `libremedicine`. Choose a strong database password and save it in your password manager. Pick the region closest to your users (for UK students, a London or other European region).
4. Click **Create new project** and wait a minute or two while it starts.

## 2. Copy the URL and key into `web/.env.local`

1. In the project, open **Project Settings**, then **API** (it may be called **API Keys** or **Data API**).
2. Find the **Project URL**, which looks like `https://abcdefghijkl.supabase.co`.
3. Find the **anon / public** key (newer projects may call it the **publishable** key). It is safe to use in a browser. Do **not** use the `service_role` or **secret** key in the app.
4. In the repository, copy `web/.env.example` to a new file `web/.env.local`.
5. Open `web/.env.local` and fill in your values:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://abcdefghijkl.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
   ```

6. Save the file. Check that git does not list it: `git status` should not show `web/.env.local`.

## 3. Turn on email login

1. Open **Authentication**, then **Providers** (or **Sign In / Providers**).
2. Make sure **Email** is enabled.
3. Leave **Confirm email** on, so people must click a link in an email before their account works.
4. Make the confirmation link work on any device. By default, the link only works in the same browser the person signed up in. To fix that:
   1. Open **Authentication**, then **Emails** (or **Email Templates**), and choose **Confirm signup**.
   2. In the message body, find `{{ .ConfirmationURL }}` and replace it with:

      ```text
      {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email
      ```

   3. Save. The link now goes to the app's `/auth/confirm` page. This uses the **Site URL** from step 5, so keep that set to the address people actually use.
5. Do the same for the **forgot password** email. In **Emails** (or **Email Templates**), choose **Reset password** (or **Reset Password**), replace `{{ .ConfirmationURL }}` with the line below, and save:

   ```text
   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password
   ```

   The link then signs the person in and opens the page where they choose a new password. Without this change, the link still works, but only in the browser where they asked for it.

Supabase's built-in email sender only sends a few emails an hour and is meant for testing. With real testers, sign-up and confirmation emails would start failing, so set up your own email sender before inviting people:

### 3b. Set up a proper email sender (SMTP)

**Free option with no domain (what this project uses as of 28 Nov 2026):** a dedicated Gmail account. Turn on 2-Step Verification in that Google account, create an **App password** (search "App passwords" in the account settings), then in Supabase's **SMTP Settings** use host `smtp.gmail.com`, port `465`, the full Gmail address as both username and sender email, and the app password (without spaces). Supabase warns that Gmail is meant for personal email, so some messages may land in spam. That's fine for a small group. The steps below are for a transactional sender with your own domain, for when the site grows.

1. **Choose an email service** that offers SMTP, for example Resend, Postmark, Brevo or Amazon SES. Several have a free tier that's plenty for a beta.
2. **Verify a sending address.** Most services ask you to prove you own the domain you'll send from (for example `noreply@yourdomain.org`) by adding a few DNS records they give you (usually SPF and DKIM). This also stops your emails landing in spam. If you don't have a domain yet, the service's own test domain may work for a small beta; check its limits.
3. **Copy the SMTP details** the service gives you: host, port (usually 587), username and password (often an API key).
4. In Supabase, open **Authentication**, then **Emails** (or **SMTP Settings**), and turn on **Custom SMTP**.
5. Fill in the **sender email** (the verified address), a **sender name** (for example `LibreMedicine`), and the host, port, username and password. Save.
6. Optional: under **Authentication**, **Rate Limits**, you can now raise the number of emails allowed per hour.
7. **Test it:** sign up with a new email address and check the confirmation email arrives (and isn't in spam).

## 4. Turn on Google login (optional)

The site offers email and password login only, for now (owner's choice, 28 Nov 2026). "Continue with Google" stays hidden until you set `NEXT_PUBLIC_GOOGLE_LOGIN=true`. Skip this step unless you want Google login.

This has three parts: create credentials in Google Cloud, paste them into Supabase, then switch the button on.

### 4a. In Supabase: find the callback address

1. Open **Authentication**, **Providers**, **Google**.
2. Copy the **Callback URL (for OAuth)**. It looks like `https://abcdefghijkl.supabase.co/auth/v1/callback`. Keep this page open.

### 4b. In Google Cloud: create credentials

1. Go to https://console.cloud.google.com and create a new project called `LibreMedicine`.
2. Open **APIs & Services**, then **OAuth consent screen** (it may be called **Google Auth Platform**, **Branding**). Choose **External**, enter the app name `LibreMedicine`, a support email and a developer contact email, and save.
3. Open **APIs & Services**, **Credentials**, **Create credentials**, **OAuth client ID**.
4. Application type: **Web application**. Name: `LibreMedicine Supabase`.
5. Under **Authorised redirect URIs**, add the Supabase callback URL from step 4a.
6. Click **Create**. Copy the **Client ID** and **Client secret**.

### 4c. Back in Supabase

1. In the Google provider page from step 4a, turn Google **on**.
2. Paste the **Client ID** and **Client secret**, then **Save**.

### 4d. Switch on the button

1. Add `NEXT_PUBLIC_GOOGLE_LOGIN=true` to `web/.env.local`, and to the environment variables on Vercel.
2. Restart `npm run dev` (or redeploy on Vercel): the setting is read when the site is built. "Continue with Google" then appears on the login page, and the privacy notice mentions Google.

## 5. Set the redirect URLs

These tell Supabase where it may send people back to after they log in.

1. Open **Authentication**, then **URL Configuration**.
2. Set **Site URL**:
   - while testing locally: `http://localhost:3000`
   - once the site is live, change it to your real address, for example `https://libremedicine.example`
3. Under **Redirect URLs**, add both. The `**` at the end matters: the app adds `?next=/page` to the address so it can send people back to the page they were on.
   - `http://localhost:3000/auth/callback**`
   - `https://YOUR-PRODUCTION-DOMAIN/auth/callback**` (add this once you know the domain; see `docs/SETUP-vercel.md` for preview deployments. Don't use `https://*.vercel.app/**`, which would match other people's Vercel sites too)
4. Save.

## 6. Run the database migration

The migration creates the `profiles` table, which stores each user's role.

1. Open **SQL Editor** and click **New query**.
2. Open `supabase/migrations/0001_profiles.sql` from the repository, copy all of it, and paste it into the editor.
3. Click **Run**. You should see "Success. No rows returned".
4. Open **Table Editor**. A `profiles` table should be listed, with a shield or "RLS enabled" marker.

If you later install the Supabase command-line tool, `supabase db push` can run migrations for you instead, but the SQL editor is enough for now.

## 7. Test sign-up

1. In a terminal, from the repository root:

   ```bash
   cd web
   npm install
   npm run dev
   ```

2. Open http://localhost:3000/login and sign up with your own email address.
3. Click the confirmation link in the email.
4. Back in Supabase, open **Table Editor**, `profiles`. There should be one row with your user id and role `user`.
5. If you switched Google on in step 4, try **Continue with Google** as well.

## 8. Make yourself the first admin

Admins can change other people's roles. The first admin has to be set by hand.

1. Open **SQL Editor**, **New query**.
2. Paste this, replacing the email address with the one you signed up with:

   ```sql
   update public.profiles
   set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```

3. Click **Run**. It should say "1 row affected" (or similar).
4. Check in **Table Editor**, `profiles`, that your role is now `admin`.

To make someone a reviewer later, run the same query with `role = 'reviewer'` and their email address.

## 9. Allow accounts without an email (optional)

Signing up with only a username and password, signing in by username, and adding an email later (task 39.13) need Supabase's **service role key** on the server. Without it, the site works as before: email required, sign-in by email.

1. Run migration `0034_no_email_signups.sql` (the hourly sign-up limit) in the **SQL Editor**, as in step 6.
2. In Supabase, open **Project Settings**, **API Keys**, and copy the **service_role** key (on newer projects, a **secret** key, `sb_secret_…`). It bypasses every database rule: never share it, commit it or paste it anywhere public.
3. On Vercel, open the project, **Settings**, **Environment Variables**, and add `SUPABASE_SERVICE_ROLE_KEY` with that value (Production, and Preview if you use it). The name must **not** start with `NEXT_PUBLIC_`, so it's never sent to browsers.
4. For local development, add the same line to `web/.env.local`.
5. Redeploy (or restart `npm run dev`). The sign-up form then marks the email as optional, with a tick box when it's left empty, and the sign-in box reads "Username or email".
6. Test once: create an account with no email, sign out, sign back in with the username, then add an email on the Account page.

Accounts without an email are given a random address ending in `@no-email.invalid`, which can never receive mail; "Forgot your password?" skips them, and they show as "(no email)" on the People page. To find one in **Authentication**, **Users**, search for its username in the `profiles` table first, then its id.

## If something goes wrong

| Problem | Likely fix |
| --- | --- |
| "Invalid API key" | Check `web/.env.local` has the anon/publishable key (not the secret key) and no extra spaces. Restart `npm run dev` after editing it. |
| Google says "redirect_uri_mismatch" | The Supabase callback URL in Google Cloud (step 4b.5) doesn't match exactly. Copy it again. |
| After login you land on the wrong site | Check the Site URL and Redirect URLs in step 5. |
| No confirmation email | Check spam. The built-in sender has a low hourly limit; wait or set up SMTP. |
| No row in `profiles` after sign-up | The migration (step 6) wasn't run, or failed. Run it again and check for errors. |
| "Only admins can change roles" in the SQL editor | You ran it as an app user rather than in the SQL editor. Use the dashboard SQL editor. |
