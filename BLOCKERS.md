# Blockers

Purpose: things that can't be finished without the owner (accounts, keys, decisions or missing tools), with what is needed to unblock each.

## Open

- **Reference for `paeds-pyloric-stenosis-001`** (task 2.3). It has no reference and carries `needs-reference`. Needs: someone who can name a source they're certain of.
- **Google sign-in not set up** (task 5.7). Email sign-up, confirmation and login work on the owner's Supabase project. Still to do: step 4 of `docs/SETUP-supabase.md` (Google Cloud OAuth client), then test "Continue with Google". Needs: the owner's Google account.
- **Email template change for any-device confirmation** (task 9.4). The app's `/auth/confirm` route is built, but Supabase still sends the default link until the owner edits the "Confirm signup" email template (step 3.4 of `docs/SETUP-supabase.md`). Until then, confirmation links only work in the browser used to sign up. Needs: the owner, about 2 minutes in the Supabase dashboard.
- **GitHub token for publishing written questions** (task 12.2). The code to open a pull request for an accepted submission is built and tested against a mocked GitHub. Needs: the owner to create a fine-grained token and add `GITHUB_TOKEN` and `GITHUB_REPO` to `web/.env.local` (see `docs/SETUP-github.md`). Until then, accepting a question works but opens no pull request.
- **Generated database types and local database tests** (task 14.2). `web/lib/supabase/database.types.ts` is hand-written to match the migrations, and the app is type-checked against it. Generating it for real needs the owner's Supabase login; a local test database needs Docker, which isn't installed here. Needs: the owner (or a developer) to follow `docs/SETUP-local-database.md`.
- **Deploying the site** (task 14.4). Needs: the owner to push to GitHub and follow `docs/SETUP-vercel.md` (Vercel account, root directory `web`, environment variables, live address in Supabase).
- **Owner decisions** (task 14.5). Code licence (MIT vs AGPL), confirming the question licence and login methods, and the next exam. Needs: the owner to read `docs/OPEN-DECISIONS.md` and decide.

## Resolved

- **Node.js is not installed** (5.1). Resolved 17 Nov 2026: the owner installed Node.js from nodejs.org (v26.13.1, npm 11.20.0). Tasks 5.1, 5.2, 5.4, 5.5, 5.6, 6.2 and 6.3 are done.
- **Profiles migration untested** (5.3). Resolved 17 Nov 2026: run on the owner's Supabase project. Logged-out access is blocked (checked over the API), and `supabase/tests/rls_check.sql` passed in the SQL Editor (sign-up trigger, own-profile-only access, role guard, admin powers).
- **Login untested live** (5.7). Partly resolved 17 Nov 2026: email sign-up, confirmation and login work. Google sign-in is still open (see above).
- **Run the new database migrations** (tasks 10.1 to 13.4). Resolved 17 Nov 2026: the owner ran migrations 0002 to 0008 and `supabase/tests/rls_check.sql` returned `ALL CHECKS PASSED`.
- **Clinical review of the 20 seed questions** (task 2.5). No longer needed: on 17 Nov 2026 the owner removed the review step and the CLAUDE.md rule that nothing is publishable before clinician review (task 16.1). The questions remain open to editing.
