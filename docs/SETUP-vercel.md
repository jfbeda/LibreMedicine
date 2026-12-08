# Putting the site online (Vercel)

_Last updated: 17 November 2026._

This guide is for the project owner. It puts the web app in `web/` online with Vercel, which has a free plan for projects like this. It takes about 20 minutes. Do `docs/SETUP-supabase.md` first.

> **Before a public launch:** the project's rules (`.claude/CLAUDE.md`) say no question is publishable until a clinician has reviewed it, and all 20 seed questions are still unreviewed. You can deploy to test the site privately, but don't announce it to students until the questions are reviewed.

Vercel's dashboard changes from time to time. If a menu name doesn't match exactly, look for the closest one.

## 1. Push the code to GitHub

The repository's GitHub address is set up as `origin`. From the repository root:

```bash
git push origin main
```

This also starts the automatic checks in `.github/workflows/ci.yml` (shown under the **Actions** tab on GitHub).

## 2. Create the Vercel project

1. Sign in at https://vercel.com with your GitHub account.
2. Click **Add New…**, then **Project**, and import the LibreMedicine repository.
3. Set **Root Directory** to `web`. Vercel should detect **Next.js** by itself.
4. The app reads the question files in `questions/` and the schema in `schema/`, which sit **outside** `web/`. Make sure the setting **Include files outside the Root Directory in the Build Step** is **on** (under **Settings**, then **Build and Deployment**, next to Root Directory). If it's off, the build fails with an error about the questions folder.
5. Under **Node.js Version**, choose **24.x**.
6. **Run the server code near the database.** Vercel runs it in Washington DC (`iad1`) unless you change it, and the Supabase project is in Europe, so every database call would cross the Atlantic and answering a question would feel slow. In Supabase, open **Project Settings**, then **General**, and note the **Region**. In Vercel, open the project's **Settings**, then **Functions**, then **Function Regions**, and choose the closest one: **London (`lhr1`)** for eu-west-2 (London), **Dublin (`dub1`)** for eu-west-1 (Ireland), or **Frankfurt (`fra1`)** for eu-central-1 (Frankfurt). The free plan allows one region, which is all the site needs.

## 3. Add the environment variables

Under **Environment Variables**, add these for **Production** and **Preview**:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL (as in `web/.env.local`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon / publishable key |
| `NEXT_PUBLIC_CONTACT_EMAIL` | The address shown on the Privacy and Account pages: `libremedicine@gmail.com` |

Never add the Supabase `service_role` / secret key: the app doesn't use it.

Then click **Deploy**. When it finishes, Vercel shows your address, such as `https://libremedicine.vercel.app` (or your own domain if you add one under **Domains**).

## 4. Tell Supabase about the new address

In Supabase, open **Authentication**, then **URL Configuration**:

1. Set **Site URL** to your live address, for example `https://libremedicine.vercel.app`. The confirmation email link uses this (see step 3.4 of `docs/SETUP-supabase.md`).
2. Under **Redirect URLs**, add:
   - `https://YOUR-LIVE-ADDRESS/auth/callback**`
   - Keep `http://localhost:3000/auth/callback**` for local testing.
3. Optional, for Vercel preview deployments: add a pattern that only matches **your** project's preview addresses, for example `https://libremedicine-*-YOUR-VERCEL-TEAM.vercel.app/auth/callback**` (copy the start and end from a real preview address). **Don't** use `https://*.vercel.app/**`: that would let any Vercel site, including other people's, receive your users' login redirects.
4. Save.

Google sign-in needs no change: Google sends people back to Supabase, not to your site.

## 5. Run the database migrations

If you haven't already, run every file in `supabase/migrations/` in order in the Supabase **SQL Editor**, then run `supabase/tests/rls_check.sql` and check it says `ALL CHECKS PASSED` (see `BLOCKERS.md`).

## 6. Check it works

1. Open your live address and sign up with a new email address.
2. Click the confirmation link in the email: you should land on the practice page, signed in.
3. Answer a question, then open **My progress**: the answer should be listed.

## If something goes wrong

| Problem | Likely fix |
| --- | --- |
| Build error mentioning `questions` or `schema` | Turn on **Include files outside the Root Directory** (step 2.4) and redeploy. |
| "Login is not set up yet" on the live site | The two `NEXT_PUBLIC_SUPABASE_…` variables are missing. Add them and redeploy (they're read at build time). |
| After logging in you land on localhost | **Site URL** in Supabase still says localhost (step 4.1). |
| "Your answer couldn't be saved" | The migrations haven't been run (step 5). |
