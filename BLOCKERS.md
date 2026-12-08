# Blockers

Purpose: things that can't be finished without the owner (accounts, keys, decisions or missing tools), with what is needed to unblock each.

## Open

The steps before a beta, in order, are in `docs/BETA-CHECKLIST.md`.

- **Run migration 0023** (task 26.7). `supabase/migrations/0023_feedback.sql` adds the `feedback` table behind the footer's Feedback page. Until it runs, sending feedback shows "couldn't be sent right now" and the admin Feedback page says the migration is needed. Needs: the owner to run it in the Supabase SQL Editor (after 0022), then `supabase/tests/rls_check.sql` (expect `ALL CHECKS PASSED`).
- **Run migration 0024** (task 28.4). `supabase/migrations/0024_delete_my_account.sql` adds `delete_my_account()`, behind "Delete my account" on the Account page (both app stores require it). Until it runs, the button says deleting isn't switched on yet and to email instead. Needs: the owner to run it in the Supabase SQL Editor (after 0023), then `supabase/tests/rls_check.sql` (expect `ALL CHECKS PASSED`).
- **Confirm the app's address** (task 29.1). The phone apps load `https://libremedicine.vercel.app` (the example address in docs/SETUP-vercel.md; the real one wasn't written down anywhere in the project). Needs: the owner to check it's the live address, or change `DEFAULT_SITE_URL` in `mobile/site-url.cjs` (and the test in `mobile/test/`). If the site later moves to its own domain, change it there and release a new app version.
- **Run migration 0022** (task 26.1). `supabase/migrations/0022_username_at_signup.sql` makes the sign-up trigger copy the username from the sign-up form into the profile. Until it runs, sign-up still works but new accounts start without a username, and the Account and Write a question pages prompt them to choose one. Needs: the owner to run it in the Supabase SQL Editor, then run `supabase/tests/rls_check.sql` (expect `ALL CHECKS PASSED`).
- **Generated database types and local database tests** (task 14.2). `web/lib/supabase/database.types.ts` is hand-written to match the migrations, and the app is type-checked against it. Generating it for real needs the owner's Supabase login; a local test database needs Docker, which isn't installed here. Needs: the owner (or a developer) to follow `docs/SETUP-local-database.md`.
- **Optional: measure answer speed on the live site** (task 23.1). Set `LM_TIMINGS=1` in Vercel's environment variables for a short while, answer a few questions, read the `[timing]` lines in the function logs, and remove the setting again.
- **Contact email address** (tasks 17.1 and 26.8). The Privacy, Account and Feedback-related pages show a contact address for questions and deletion requests, read from `NEXT_PUBLIC_CONTACT_EMAIL`; until it's set they say an address will be added soon. The address is now `libremedicine@gmail.com`. Claude can't edit `.env` files here (they're blocked by the project's permission rules), so it needs the owner to: (1) add `NEXT_PUBLIC_CONTACT_EMAIL=libremedicine@gmail.com` to `web/.env.local` (and, optionally, as the example value in `web/.env.example`); (2) add the same variable in Vercel (Project → Settings → Environment Variables, Production and Preview) and redeploy.
- **Old email on past commits** (task 26.8). New commits in this repository now use `libremedicine@gmail.com` (set for this repository only; the global git setting still says the old address). The 174+ earlier commits still show the old address as author. Changing them rewrites every commit id and needs a force push to GitHub, which breaks any other copies of the repository, so it was left for the owner to decide. If wanted: `git filter-repo --email-callback 'return email.replace(b"the old address", b"libremedicine@gmail.com")'` (needs `pip install git-filter-repo`), then `git push --force`. The project folder's path also contains the old address, because it's the owner's Google Drive name; that can't be changed from here.

## Resolved

- **Run migrations 0013 to 0021** (tasks 19.1 to 24.8). Resolved 8 Dec 2026: the owner ran them in the Supabase SQL Editor.
- **Deploying the site** (task 14.4) and **server region** (task 23.1). Resolved: the site is live on Vercel (owner, 8 Dec 2026), with functions in Frankfurt (`fra1`) next to the Supabase project (29 Nov 2026).

- **Official AGPL-3.0 text for `LICENSE`** (task 21.1). Resolved 28 Nov 2026: the owner saved the official text from gnu.org as `LICENSE` (661 lines, 34,523 bytes, starting "GNU AFFERO GENERAL PUBLIC LICENSE, Version 3, 19 November 2007").

- **Email sender (SMTP)** (task 17.4). Resolved 28 Nov 2026: Supabase sends auth emails through a project Gmail account (`libremedicine@gmail.com`, an app password, `smtp.gmail.com` port 465). Supabase warns that Gmail is meant for personal email, so some messages may land in spam; fine for sharing with friends. Before sharing widely, consider a project domain and a transactional sender (step 3b of `docs/SETUP-supabase.md`).
- **Email template change for any-device confirmation** (task 9.4). Resolved 28 Nov 2026: the owner changed the "Confirm signup" template to the `/auth/confirm` link. It uses the Supabase **Site URL**, which must be changed to the live address when the site is deployed.

- **Reference for `paeds-pyloric-stenosis-001`** (task 2.3). Not needed for now: on 28 Nov 2026 the owner said the 20 seed questions are test questions they'll replace with good ones during the beta. It keeps its `needs-reference` tag.

- **Owner decisions** (task 14.5). Resolved 28 Nov 2026: code licence AGPL-3.0 (task 21.1), question licence CC BY-SA 4.0 confirmed, email-only login for now (task 21.4), UKMLA only for now, tuning numbers kept until beta data. See `docs/OPEN-DECISIONS.md`.
- **Google sign-in not set up** (task 5.7). Not needed for now: on 28 Nov 2026 the owner chose email-only login, and task 21.4 hides the Google button. To switch Google on later: step 4 of `docs/SETUP-supabase.md` (Google Cloud OAuth client), then turn on the setting from 21.4 and test "Continue with Google".
- **Node.js is not installed** (5.1). Resolved 17 Nov 2026: the owner installed Node.js from nodejs.org (v26.13.1, npm 11.20.0). Tasks 5.1, 5.2, 5.4, 5.5, 5.6, 6.2 and 6.3 are done.
- **Profiles migration untested** (5.3). Resolved 17 Nov 2026: run on the owner's Supabase project. Logged-out access is blocked (checked over the API), and `supabase/tests/rls_check.sql` passed in the SQL Editor (sign-up trigger, own-profile-only access, role guard, admin powers).
- **Login untested live** (5.7). Partly resolved 17 Nov 2026: email sign-up, confirmation and login work. Google sign-in is still open (see above).
- **Run the new database migrations** (tasks 10.1 to 13.4). Resolved 17 Nov 2026: the owner ran migrations 0002 to 0008 and `supabase/tests/rls_check.sql` returned `ALL CHECKS PASSED`.
- **Run migrations 0009 to 0012** (tasks 16.2 to 16.8 and 18.3). Resolved 18 Nov 2026: the owner ran 0009 to 0012 and `supabase/tests/rls_check.sql` returned `ALL CHECKS PASSED`.
- **Clinical review of the 20 seed questions** (task 2.5). No longer needed: on 17 Nov 2026 the owner removed the review step and the CLAUDE.md rule that nothing is publishable before clinician review (task 16.1). The questions remain open to editing.
- **GitHub token for publishing written questions** (task 12.2). No longer needed: questions go straight into the bank (16.2), and `npm run export-questions` copies them into `questions/` for the owner to commit.
