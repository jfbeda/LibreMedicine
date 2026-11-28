# Beta launch checklist

_Last updated: 17 November 2026._

Your steps before inviting testers to a small, invite-only beta, in order. Each links to the guide with the details. The code side is done; these need your accounts or decisions.

## Before inviting anyone

1. **Run the newest database migration.** 0001 to 0012 were done by 18 Nov 2026 (checks passed). Still to run: `supabase/migrations/0013_minor_edits.sql` (minor edits, task 19.1). Paste it into the Supabase SQL Editor and run it, then run [`supabase/tests/rls_check.sql`](../supabase/tests/rls_check.sql): it should return `ALL CHECKS PASSED`.
2. **Set the contact address** people write to about privacy and deletion: add `NEXT_PUBLIC_CONTACT_EMAIL=you@yourdomain.org` to `web/.env.local` (and later to Vercel). Check it appears on the [privacy page](../web/app/privacy/page.tsx) at `/privacy`.
3. **Set up a proper email sender** so sign-up emails don't fail: step 3b of [SETUP-supabase.md](SETUP-supabase.md).
4. **Make confirmation links work on any device:** change the "Confirm signup" email template, step 3.4 of [SETUP-supabase.md](SETUP-supabase.md).
5. **Finish the manifesto** (`web/content/manifesto.md`). Worth a last look: the "review" wording (there's no formal review step; "community review" would be clearer), the claim that other banks have "dubious review processes", and whether you want your full name on the page.
6. **Click through the site, signed in** (`npm run dev` in `web/`):
   - set a username under **Account**
   - write a question with an image, then open it from **My questions**
   - edit it, and check its **History**
   - do a practice session to the end, rating a question when asked
   - report an error, then close the report on **Moderation**
   - with a second account (`youraddress+test@gmail.com` works with Gmail), edit the first account's question, then restore the old version as admin
7. ~~**If the manifesto says the code is open,** make the GitHub repository public (or change the wording).~~ Done 28 Nov 2026: https://github.com/jfbeda/LibreMedicine is public. Push from time to time (`git push`) so it stays up to date.
8. **Deploy:** follow [SETUP-vercel.md](SETUP-vercel.md). Add `NEXT_PUBLIC_CONTACT_EMAIL` to the environment variables, and set the Supabase **Site URL** and redirect URLs to the live address.
9. **Invite testers.** Tell them it's a beta, that questions are community-written and may contain errors, and to use **Report an error** or **Edit** when something's wrong.

## During the beta

### Keep an eye on Moderation

Open **Moderation** (in the header when you're an admin) every few days:

- **Error reports:** fix the question (or let someone else), then click **Fixed**, or **Dismiss** if there's nothing wrong. Your note is shown to the reporter.
- **Out of rotation:** 3 or more people reported it. Fix it, then close the reports to bring it back.
- **Hidden by low ratings / shown less often:** worth rewriting. **Keep visible** overrides the hiding if you disagree.

### Undo vandalism

Open the question, click **History**, and use **Restore this version** on the last good version (admins only). Nothing is lost: the restore is saved as a new version.

### Handle a deletion request

Reply within one month. Check the request comes from the account's own email address.

1. In Supabase, open **Authentication**, then **Users**, find the person, and copy their **User UID** and username.
2. **First**, change the credit on their questions to "Anonymous" (this has to happen before step 3). In the **SQL Editor**, replace the two values and run:

   ```sql
   -- Their questions on the site, and the stored versions of them
   update public.bank_questions
   set content = jsonb_set(content, '{author}', '"Anonymous"')
   where created_by = 'USER-UID-HERE' and content->>'author' = 'THEIR-USERNAME';

   update public.question_versions
   set content = jsonb_set(content, '{author}', '"Anonymous"')
   where content->>'author' = 'THEIR-USERNAME'
     and question_id in (select id from public.bank_questions where created_by = 'USER-UID-HERE');
   ```

3. Back in **Authentication**, **Users**, delete the user. Their profile, answers, ratings, votes and reports are removed automatically, and their edits show as "A user".
4. If you've already exported their questions into `questions/` (below), change `author:` to `Anonymous` in those files and commit.
5. Reply to say it's done.

### Copy site questions into the repository

Every so often, from `web/`: `npm run export-questions`, then run the validator and commit the changes in `questions/`. This keeps the repository a complete, forkable copy of the bank.

## Fine to leave for later

- Google sign-in: not planned for now (email only, decided 28 Nov 2026). To add it later, step 4 of [SETUP-supabase.md](SETUP-supabase.md)
- Reviewing the tuning numbers in [OPEN-DECISIONS.md](OPEN-DECISIONS.md), once the beta has produced real data
- Generated database types ([SETUP-local-database.md](SETUP-local-database.md))
- Everything in the Parked list in [TODO.md](../TODO.md)
