# Blockers

Purpose: things that can't be finished without the owner (accounts, keys, decisions, clinician review, or missing tools), with what is needed to unblock each.

## Open

- **Clinical review of the 20 seed questions** (from task 2.5). All questions are `draft-needs-clinical-review` and must not be published until a clinician reviews each one using `docs/clinical-review-checklist.md`. `paeds-pyloric-stenosis-001` also needs a reference. Needs: a qualified clinician reviewer.
- **Google sign-in not set up** (task 5.7). Email sign-up, confirmation and login work on the owner's Supabase project. Still to do: step 4 of `docs/SETUP-supabase.md` (Google Cloud OAuth client), then test "Continue with Google". Needs: the owner's Google account.
- **Email template change for any-device confirmation** (task 9.4). The app's `/auth/confirm` route is built, but Supabase still sends the default link until the owner edits the "Confirm signup" email template (step 3.4 of `docs/SETUP-supabase.md`). Until then, confirmation links only work in the browser used to sign up. Needs: the owner, about 2 minutes in the Supabase dashboard.
- **Run the new database migrations** (tasks 10.1, 10.4, 10.5, 12.1). `supabase/migrations/0002_attempts.sql`, `0003_ratings.sql`, `0004_difficulty.sql` and `0005_submissions.sql` are written but not yet run. Needs: the owner to paste each into the Supabase SQL Editor and run them in order, then run `supabase/tests/rls_check.sql` and confirm it returns `ALL CHECKS PASSED`. Until then, answers, ratings, difficulty votes and written questions aren't saved (the app still works and says so).
- **GitHub token for publishing written questions** (task 12.2). The code to open a pull request for an accepted submission is built and tested against a mocked GitHub. Needs: the owner to create a fine-grained token and add `GITHUB_TOKEN` and `GITHUB_REPO` to `web/.env.local` (see `docs/SETUP-github.md`). Until then, accepting a question works but opens no pull request.

## Resolved

- **Node.js is not installed** (5.1). Resolved 17 Nov 2026: the owner installed Node.js from nodejs.org (v26.13.1, npm 11.20.0). Tasks 5.1, 5.2, 5.4, 5.5, 5.6, 6.2 and 6.3 are done.
- **Profiles migration untested** (5.3). Resolved 17 Nov 2026: run on the owner's Supabase project. Logged-out access is blocked (checked over the API), and `supabase/tests/rls_check.sql` passed in the SQL Editor (sign-up trigger, own-profile-only access, role guard, admin powers).
- **Login untested live** (5.7). Partly resolved 17 Nov 2026: email sign-up, confirmation and login work. Google sign-in is still open (see above).
