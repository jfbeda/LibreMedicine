# Database types and a local test database

_Last updated: 17 November 2026._

This guide is for the project owner or a developer. It covers two things:

1. **Regenerating the database types** the web app uses (`web/lib/supabase/database.types.ts`).
2. **Running the migrations and security checks on your own computer**, without touching the real database.

Neither is needed to use the site. They make changes safer.

## Why the types file exists

The app tells TypeScript the exact shape of every table and database function, so a typo in a column name fails `npm run build` instead of failing for a user. The file was written by hand to match `supabase/migrations/0001` to `0008`, because generating it needs your Supabase login. Once you've done step 1 below, the generated file replaces it.

**Until then, whenever you add a migration, update `database.types.ts` to match.**

## 1. Regenerate the types from your Supabase project

1. In a terminal, from `web/`, sign in to Supabase (it opens a browser):

   ```bash
   npx supabase login
   ```

2. Find your **project reference**: it's the part of your project URL before `.supabase.co` (for example `abcdefghijkl`).
3. Generate the file:

   ```bash
   SUPABASE_PROJECT_ID=your-project-ref npm run db:types
   ```

4. Run `npm run build`. If it fails, the hand-written file had drifted from the real database: the error points at the code to fix.
5. Commit the new `database.types.ts`.

## 2. Run a local database (needs Docker)

The Supabase CLI runs a private copy of Postgres and Supabase Auth on your computer, using Docker.

1. Install **Docker Desktop** from https://www.docker.com/products/docker-desktop/ and start it.
2. From the repository root, set up the CLI's config once. It creates `supabase/config.toml` and keeps the existing `supabase/migrations/` folder:

   ```bash
   npx supabase init
   ```

3. Start the local stack (the first run downloads several images and takes a few minutes):

   ```bash
   npx supabase start
   ```

   When it finishes it prints a local **API URL**, an **anon key** and a **Studio URL**.

4. Apply every migration from scratch:

   ```bash
   npx supabase db reset
   ```

   If the CLI complains about the migration file names, rename them to its timestamp style (for example `20261117000001_profiles.sql`), keeping the same order.

5. Run the security checks: open the **Studio URL**, go to the **SQL Editor**, paste all of `supabase/tests/rls_check.sql` and click **Run**. It should return one row: `ALL CHECKS PASSED`.
6. To point the app at the local database, put the local API URL and anon key in `web/.env.local` instead of your real project's values (keep a copy of the real ones).
7. To generate types from the local database instead of the hosted one: `npm run db:types:local` (from `web/`).
8. Stop it when you're done: `npx supabase stop`.

## If something goes wrong

| Problem | Likely fix |
| --- | --- |
| "Cannot connect to the Docker daemon" | Start Docker Desktop and wait until it says it's running. |
| `db:types` says you're not logged in | Run `npx supabase login` again. |
| The build fails after regenerating types | The generated types are right; fix the code the error points to (or tell Claude). |
