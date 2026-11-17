# Blockers

Purpose: things that can't be finished without the owner (accounts, keys, decisions, clinician review, or missing tools), with what is needed to unblock each.

## Open

- **Clinical review of the 20 seed questions** (from task 2.5). All questions are `draft-needs-clinical-review` and must not be published until a clinician reviews each one using `docs/clinical-review-checklist.md`. `paeds-pyloric-stenosis-001` also needs a reference. Needs: a qualified clinician reviewer.
- **Node.js is not installed** (found during task 5.1). `node` and `npm` are missing, so the Next.js app cannot be scaffolded, built, linted or tested. Blocks 5.1, 5.2, 5.4, 5.5, 5.6, 6.2 and 6.3. Needs: the owner to install Node.js LTS (for example `brew install node`), then re-run the loop.
- **Profiles migration not run** (task 5.3). `supabase/migrations/0001_profiles.sql` has not been run against a real database, so it is untested. Needs: a Supabase project (see task 5.7 guide), then run the migration and test sign-up and role changes.
- **Login cannot be tested live** (task 5.7). Needs: the owner to complete `docs/SETUP-supabase.md` (create the Supabase project, add keys to `web/.env.local`, enable email and Google, set redirect URLs, run the migration, make the first admin).
