# Blockers

Purpose: things that can't be finished without the owner (accounts, keys, decisions or missing tools), with what is needed to unblock each.

## Open

The steps before a beta, in order, are in `docs/BETA-CHECKLIST.md`.

- **Generated database types and local database tests** (task 14.2). `web/lib/supabase/database.types.ts` is hand-written to match the migrations, and the app is type-checked against it. Generating it for real needs the owner's Supabase login; a local test database needs Docker, which isn't installed here. Needs: the owner (or a developer) to follow `docs/SETUP-local-database.md`.
- **Deploying the site** (task 14.4). The repository is public on GitHub (28 Nov 2026); push again before deploying so it's up to date. Needs: the owner to follow `docs/SETUP-vercel.md` (Vercel account, root directory `web`, environment variables, live address in Supabase).
- **Contact email address** (task 17.1). The Privacy and Account pages show a contact address for questions and deletion requests, read from `NEXT_PUBLIC_CONTACT_EMAIL`. Until it's set they say an address will be added soon. Needs: the owner to add `NEXT_PUBLIC_CONTACT_EMAIL=...` to `web/.env.local` and to the hosting settings.
- **Run migration 0013** (task 19.1, minor edits). Needs: the owner to paste `supabase/migrations/0013_minor_edits.sql` into the Supabase SQL Editor and run it, then run `supabase/tests/rls_check.sql` and check it returns `ALL CHECKS PASSED`. Until then, minor edits save as normal edits and don't keep the answer percentages.
- **Run migration 0014** (task 21.3, image clean-up). Needs: the owner to paste `supabase/migrations/0014_image_cleanup.sql` into the Supabase SQL Editor and run it, then run `supabase/tests/rls_check.sql` and check it returns `ALL CHECKS PASSED`. Until then, replacing or removing an image still works, but the old file is deleted only if it's in your own folder, and the admin "Remove image" leaves the file in storage.
- **Run migration 0015** (task 21.5, anyone signed in can restore a version). Needs: the owner to paste `supabase/migrations/0015_restore_for_all.sql` into the Supabase SQL Editor and run it (after 0014), then run `supabase/tests/rls_check.sql` and check it returns `ALL CHECKS PASSED`. Until then, "Restore this version" stays admin-only.
- **Run migration 0016** (task 20.6, merging tags). Needs: the owner to paste `supabase/migrations/0016_tag_synonyms.sql` into the Supabase SQL Editor and run it (after 0015), then run `supabase/tests/rls_check.sql` and check it returns `ALL CHECKS PASSED`. Until then, "Merge tags" on the Moderation page says the migration is needed, and nothing else changes.
- **Run migration 0017** (task 20.7, tag descriptions). Needs: the owner to run `supabase/migrations/0017_tag_descriptions.sql` in the Supabase SQL Editor (after 0016), then `supabase/tests/rls_check.sql` (expect `ALL CHECKS PASSED`). Until then, tag pages show no description and no "Add a description" button.
- **Run migration 0018** (task 20.8, following tags). Needs: the owner to run `supabase/migrations/0018_tag_follows.sql` in the Supabase SQL Editor (after 0017), then `supabase/tests/rls_check.sql` (expect `ALL CHECKS PASSED`). Until then, no Follow buttons or "Your tags" appear.
- **Run migration 0019** (task 22.1, stopping simultaneous edits overwriting each other). Needs: the owner to run `supabase/migrations/0019_edit_conflicts.sql` in the Supabase SQL Editor (after 0018; it replaces the `save_question` from 0013 and the `revert_question` from 0015, so those must have run first), then `supabase/tests/rls_check.sql` (expect `ALL CHECKS PASSED`). Until then, saving and restoring work as before, and the second of two simultaneous saves still replaces the first.
- **Run migration 0020** (task 22.2, restores move the answer counts back). Needs: the owner to run `supabase/migrations/0020_restore_renames.sql` in the Supabase SQL Editor (after 0019), then `supabase/tests/rls_check.sql` (expect `ALL CHECKS PASSED`). Until then, restores work as before, and answers given between a minor edit and a restore of the version before it drop out of the "how others answered" bars.

## Resolved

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
