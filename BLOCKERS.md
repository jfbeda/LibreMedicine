# Blockers

Purpose: things that can't be finished without the owner (accounts, keys, decisions, clinician review, or missing tools), with what is needed to unblock each.

## Open

- **Clinical review of the 20 seed questions** (from task 2.5). All questions are `draft-needs-clinical-review` and must not be published until a clinician reviews each one using `docs/clinical-review-checklist.md`. `paeds-pyloric-stenosis-001` also needs a reference. Needs: a qualified clinician reviewer.
- **Profiles migration: signed-in checks still to do** (task 5.3). Run on the owner's Supabase project on 17 Nov 2026. Checked so far: logged-out visitors cannot read, insert, update or delete profiles. Still to check once the owner has signed up: a profile is created on sign-up, users see only their own profile, users cannot change their own role, and an admin can change roles. Needs: the owner to sign up and make the first admin.
- **Login not yet tested end to end** (task 5.7). Done: Supabase project created, keys in `web/.env.local`, migration run. Still to do (`docs/SETUP-supabase.md`): sign up and confirm by email, make the first admin, and set up Google sign-in.

## Resolved

- **Node.js is not installed** (5.1). Resolved 17 Nov 2026: the owner installed Node.js from nodejs.org (v26.13.1, npm 11.20.0). Tasks 5.1, 5.2, 5.4, 5.5, 5.6, 6.2 and 6.3 are done.
