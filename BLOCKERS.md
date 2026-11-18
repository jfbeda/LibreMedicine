# Blockers

Purpose: things that can't be finished without the owner (accounts, keys, decisions or missing tools), with what is needed to unblock each.

## Open

The steps before a beta, in order, are in `docs/BETA-CHECKLIST.md`.

- **Reference for `paeds-pyloric-stenosis-001`** (task 2.3). It has no reference and carries `needs-reference`. Needs: someone who can name a source they're certain of.
- **Google sign-in not set up** (task 5.7). Email sign-up, confirmation and login work on the owner's Supabase project. Still to do: step 4 of `docs/SETUP-supabase.md` (Google Cloud OAuth client), then test "Continue with Google". Needs: the owner's Google account.
- **Email template change for any-device confirmation** (task 9.4). The app's `/auth/confirm` route is built, but Supabase still sends the default link until the owner edits the "Confirm signup" email template (step 3.4 of `docs/SETUP-supabase.md`). Until then, confirmation links only work in the browser used to sign up. Needs: the owner, about 2 minutes in the Supabase dashboard.
- **Generated database types and local database tests** (task 14.2). `web/lib/supabase/database.types.ts` is hand-written to match the migrations, and the app is type-checked against it. Generating it for real needs the owner's Supabase login; a local test database needs Docker, which isn't installed here. Needs: the owner (or a developer) to follow `docs/SETUP-local-database.md`.
- **Deploying the site** (task 14.4). Needs: the owner to push to GitHub and follow `docs/SETUP-vercel.md` (Vercel account, root directory `web`, environment variables, live address in Supabase).
- **Owner decisions** (task 14.5). Code licence (MIT vs AGPL), confirming the question licence and login methods, and the next exam. Needs: the owner to read `docs/OPEN-DECISIONS.md` and decide.
- **Run migrations 0009 to 0011 (open bank, community quality, images)** (tasks 16.2 to 16.8). `supabase/migrations/0009_open_bank.sql`, `0010_community_quality.sql` and `0011_question_images.sql` are written but not yet run. Needs: the owner to run it in the Supabase SQL Editor, then run `supabase/tests/rls_check.sql` (`ALL CHECKS PASSED`). Until then, writing and editing fail politely, the bank shows only the question files, lists aren't ranked by ratings, and image uploads fail.
- **Run migration 0012 (answer choices)** (task 18.3). `supabase/migrations/0012_answer_choices.sql` adds the chosen option's text to each attempt and a totals-only function for how people answered. Needs: the owner to run it in the Supabase SQL Editor, then run `supabase/tests/rls_check.sql` (`ALL CHECKS PASSED`). Until then, answers still save and everything else works, but the "how others answered" bars don't appear.
- **Contact email address** (task 17.1). The Privacy and Account pages show a contact address for questions and deletion requests, read from `NEXT_PUBLIC_CONTACT_EMAIL`. Until it's set they say an address will be added soon. Needs: the owner to add `NEXT_PUBLIC_CONTACT_EMAIL=...` to `web/.env.local` and to the hosting settings.
- **Email sender (SMTP)** (task 17.4). Supabase's built-in sender only manages a few emails an hour, so beta sign-ups would fail. Needs: the owner to follow step 3b of `docs/SETUP-supabase.md` (an email service, a verified sending address, the SMTP details entered in Supabase).

## Resolved

- **Node.js is not installed** (5.1). Resolved 17 Nov 2026: the owner installed Node.js from nodejs.org (v26.13.1, npm 11.20.0). Tasks 5.1, 5.2, 5.4, 5.5, 5.6, 6.2 and 6.3 are done.
- **Profiles migration untested** (5.3). Resolved 17 Nov 2026: run on the owner's Supabase project. Logged-out access is blocked (checked over the API), and `supabase/tests/rls_check.sql` passed in the SQL Editor (sign-up trigger, own-profile-only access, role guard, admin powers).
- **Login untested live** (5.7). Partly resolved 17 Nov 2026: email sign-up, confirmation and login work. Google sign-in is still open (see above).
- **Run the new database migrations** (tasks 10.1 to 13.4). Resolved 17 Nov 2026: the owner ran migrations 0002 to 0008 and `supabase/tests/rls_check.sql` returned `ALL CHECKS PASSED`.
- **Clinical review of the 20 seed questions** (task 2.5). No longer needed: on 17 Nov 2026 the owner removed the review step and the CLAUDE.md rule that nothing is publishable before clinician review (task 16.1). The questions remain open to editing.
- **GitHub token for publishing written questions** (task 12.2). No longer needed: questions go straight into the bank (16.2), and `npm run export-questions` copies them into `questions/` for the owner to commit.
