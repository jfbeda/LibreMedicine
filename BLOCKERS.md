# Blockers

Purpose: things that can't be finished without the owner (accounts, keys, decisions or missing tools), with what is needed to unblock each.

## Open

The steps before a beta, in order, are in `docs/BETA-CHECKLIST.md`.

- **Service role key for accounts without an email** (task 39.13). Signing up without an email, signing in by username and adding an email later need Supabase's service role key on the server, which only the owner can copy and set. Progress: on 10 Dec 2026 the owner made a secret key (`sb_secret_…`, named vercel_website) and saved it on Vercel as `SUPABASE_SERVICE_ROLE_KEY` (type "Secret"). Still needed: redeploy, then one test sign-up without an email on the live site; optionally the same key in `web/.env.local` for local testing (step 9 of `docs/SETUP-supabase.md`). Also add a line `SUPABASE_SERVICE_ROLE_KEY=` (empty) to `web/.env.example`, which Claude isn't allowed to edit. Until then the site works as before (email required, sign-in by email). If Supabase refuses the `@no-email.invalid` placeholder address in the test, tell Claude: the domain is one setting (`NO_EMAIL_DOMAIN` in `web/lib/auth/no-email.ts`).
- **Build and try the Android app** (task 30.2). This Mac has Java 16 and no Android SDK, and installing the SDK means accepting Google's SDK licence, so the app hasn't been built here. Needs: the owner to install Android Studio (it includes Java 21 and asks for the licence), then follow "Building the Android app" in `mobile/README.md` (`npm run build:android`) and try the listed things on a phone or emulator. Note: `cap add android` already downloaded Gradle 9.8.2 (about 570 MB) into `~/.gradle`.
- **Make the Android upload key** (task 30.3). Release builds are signed with an upload key that only the owner should hold. Needs: the owner to create it with `keytool` and fill in `mobile/android/keystore.properties` (from the `.example` next to it), as in "Releasing on Google Play" in `mobile/README.md`. Keep the key outside the project folder and backed up.
- **Publish on Google Play** (task 30.4). Needs: the owner to register a Google Play developer account (one-off fee and identity check), create the app, fill in the listing, content rating and Data safety form from `docs/store/google-play.md`, create a reviewer test account, take phone screenshots, and go through internal then closed testing. A terms of use page is a follow-up in TODO.md.
- **Build and try the iPhone app** (tasks 31.2 and 31.3). Xcode isn't installed on this Mac, so the iPhone app hasn't been built or run (the Swift change in 31.2 only passed a syntax check). Needs: the owner to install Xcode from the Mac App Store, then follow "Building the iPhone app" in `mobile/README.md` and try the listed things in the simulator (swipe back, notch and home bar, dark mode, reminder, offline screen).
- **Apple Developer Program and signing** (task 31.3). Putting the app on a phone for more than 7 days, TestFlight and the App Store all need a paid Apple Developer account (yearly fee). Needs: the owner to enrol, choose the team under Signing & Capabilities in Xcode, and create the app in App Store Connect, as in "Releasing on the App Store" in `mobile/README.md`.
- **Publish on the App Store** (task 31.3). Needs: the owner to fill in the listing, age rating and App Privacy answers from `docs/store/app-store.md`, create a **reviewer account** on the live site (email and password, a few questions answered) for App Review, take screenshots in the simulator, and submit. Apple asks apps with user content for terms of use and a way to block abusive users: both now exist (`/terms`, task 32.3, a draft to check; suspending on the People page, task 32.4, after migration 0025).
- **Generated database types and local database tests** (task 14.2). `web/lib/supabase/database.types.ts` is hand-written to match the migrations, and the app is type-checked against it. Generating it for real needs the owner's Supabase login; a local test database needs Docker, which isn't installed here. Needs: the owner (or a developer) to follow `docs/SETUP-local-database.md`.
- **Optional: measure answer and start speed on the live site** (tasks 23.1 and 42.4). Set `LM_TIMINGS=1` in Vercel's environment variables for a short while, start a practice session with the usual choices and answer a few questions, read the `[timing]` lines in the function logs (`startPractice` shows how long choosing took, and whether the difficulty replay was needed), and remove the setting again.

- **Clinical review of the practice tools** (tasks 43.1 to 43.3). The ABG, APGAR and Bishop's score tools say "Draft, awaiting clinical review", like the questions. Needs: a clinician to check the rules each one uses (listed in DECISIONS.md under 43.1, 43.2 and 43.3, and at the top of `web/lib/tools/abg.ts`, `apgar.ts` and `bishop.ts`) and add references they're sure of; then the draft notice can come off.

## Resolved

- **Run migrations 0036 and 0037** (tasks 41.7 and 42.3, drafts and the default exam). Resolved 23 Dec 2026: the owner ran them, then `supabase/tests/rls_check.sql`.
- **Which sites go on the Resources page** (task 41.2). Resolved 23 Dec 2026: the owner wants LibreMedicine's own tools there, not outside links (Phase 43; the ABG tool is done).
- **Run migration 0035** (removing the no-email sign-up limit). Resolved 10 Dec 2026: the owner ran it, then `supabase/tests/rls_check.sql`.
- **Run migrations 0030 to 0034** (tasks 39.3 to 39.13). Resolved 10 Dec 2026: the owner ran them.
- **Run migration 0029** (task 37.3). Resolved 10 Dec 2026: the owner ran it, then `supabase/tests/rls_check.sql`.
- **Password reset email template** (task 37.1). Resolved 10 Dec 2026: the owner chose to keep Supabase's default template, so a reset link works only in the browser where the reset was asked for. The change in step 3, item 5 of `docs/SETUP-supabase.md` stays available if that becomes a problem.
- **Old email on past commits** (task 26.8). Resolved 9 Dec 2026, at the owner's request: every past commit was rewritten to use libremedicine@gmail.com (author, committer and file text) and the owner force-pushed it to GitHub. All commit ids changed; a backup from before is in `~/LibreMedicine-before-email-rewrite.bundle`.
- **Save the moved option explanations on the site** (task 36.9). Resolved 9 Dec 2026: the owner ran `supabase/one-off/2026-12-09_move_option_reasons.sql`.
- **Confirm the app's address** (task 29.1). Resolved 9 Dec 2026: the owner confirmed the live address is `https://libremedicine.vercel.app`, which is what the apps already use.
- **Check the terms of use** (task 32.3). Resolved 9 Dec 2026: the owner has checked `/terms`.
- **Contact email address** (tasks 17.1 and 26.8). Resolved 9 Dec 2026: the owner set `NEXT_PUBLIC_CONTACT_EMAIL` locally and on Vercel.
- **Run migration 0028** (task 35.1). Resolved 9 Dec 2026: the owner ran it, then `supabase/tests/rls_check.sql`.
- **Run migrations 0026 and 0027** (tasks 33.1 and 33.6). Resolved 9 Dec 2026: the owner ran them. The security check then stopped at a mistake in the check itself (it counted admin-only version rows as a normal user), fixed the same day; the rest of the check still needs a full run (see "Run migration 0028").
- **Run migrations 0022 to 0025** (tasks 26.1, 26.7, 28.4 and 32.4). Resolved 9 Dec 2026: the owner ran them in the Supabase SQL Editor. The security check then stopped at the tag follows block (see "Run migration 0026").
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
