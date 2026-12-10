# Getting LibreMedicine online

_Last updated: 28 November 2026._

The goal: put the website online and send friends a link. The website, the database and logins (Supabase) and the code on GitHub are already done.

## To get a link you can share

1. **Put it online with Vercel.** Sign in to vercel.com with your GitHub account, import the LibreMedicine repository, and paste in your settings. The full steps are in [SETUP-vercel.md](SETUP-vercel.md). Include `NEXT_PUBLIC_CONTACT_EMAIL` with the contact address, `libremedicine@gmail.com`. Vercel gives you an address like `libremedicine.vercel.app`.
2. **Tell Supabase the new address,** so logging in works on the live site: set the **Site URL** and redirect URLs (also in [SETUP-vercel.md](SETUP-vercel.md)). The confirmation email link uses the Site URL, so this step is what makes sign-up links work.
3. **Have a quick click around the live site:** sign up, set a username under **Account**, answer a few questions, and write one.
4. **Send your friends the link.** Tell them two things:
   - The confirmation email comes from `libremedicine@gmail.com`; check spam if it doesn't arrive.
   - Questions are written by the community and may contain mistakes: use **Report an error** or **Edit** when something's wrong.

Emails are sent through the project Gmail account (set up 28 Nov 2026). If someone's confirmation email never arrives, you can create their account yourself: **Authentication**, **Users**, **Add user**, with auto-confirm ticked, then send them the password to change.

## When you have a minute

- **Run new database updates.** When the to-do list adds features that change the database, BLOCKERS.md lists a "Run migration 00NN" line. Paste each file into the Supabase **SQL Editor** in number order and run it, then run [`supabase/tests/rls_check.sql`](../supabase/tests/rls_check.sql) once: it should say `ALL CHECKS PASSED`. The site keeps working without them; only the new feature waits.
- **Send updates to the live site.** Run `git push`. Vercel rebuilds the site automatically.

## Once friends are using it

### Keep an eye on Moderation

Open **Moderation** (in the header when you're an admin) every few days:

- **Error reports:** fix the question (or let someone else), then click **Fixed**, or **Dismiss** if there's nothing wrong. Your note is shown to the reporter.
- **Out of rotation:** 3 or more people reported it. Fix it, then close the reports to bring it back.
- **Hidden by low ratings / shown less often:** worth rewriting. **Keep visible** overrides the hiding if you disagree.

### Undo vandalism

Open the question, click **History**, and use **Restore this version** on the last good version, with a short note on why (it starts as "Restored the version from …"). Anyone signed in can do this once migration 0015 has run; until then, only admins. Nothing is lost: the restore is saved as a new version, credited to whoever restored it, and counts towards the 30-saves-an-hour limit.

### Suspend someone abusive

Once migration 0025 has run, open **People** (admin menu) and click **Suspend** next to the person. They can still sign in and practise, but can't write, edit, restore, rate, report, upload images, change their username or send feedback, and their Account page says so (with the contact address). Undo their changes as above. **Unsuspend** reverses it. Admins can't be suspended (change their role first), and you can't suspend yourself. To remove someone completely, delete them in Supabase (**Authentication**, **Users**); their credits become "Anonymous" automatically (migration 0032).

### Handle a deletion request

Once migration 0024 has run, people delete their own account from the **Account** page ("Delete my account", typing DELETE to confirm), and their question credits change to "Anonymous" automatically. If someone emails instead, first suggest the Account page; if they can't log in, do it for them in one step, below.

Reply within one month. Check the request comes from the account's own email address.

1. In Supabase, open **Authentication**, then **Users**, find the person and delete them. Once migration 0032 has run, their question credits change to "Anonymous" automatically (in every stored version too), their profile, answers, ratings, votes, comments and reports are removed, and their edits show as "A user". (Before 0032, the credits had to be changed by hand first: see this file's history.)
2. If you've already exported their questions into `questions/` (below), change `author:` to `Anonymous` in those files and commit.
3. Reply to say it's done.

### Copy site questions into the repository

Every so often, from `web/`: `npm run export-questions`, then run the validator and commit the changes in `questions/` (including `questions/images/`). This keeps the repository a complete, forkable copy of the bank: each question's image is copied into `questions/images/` and the file points at it (`image.file`), and copies no question uses any more are removed.

## Later (before sharing widely)

- **Your own domain and a proper email sender (optional).** Emails currently go through a Gmail account, which works but may land in spam. If the site grows, buy one domain for the project and use it for both the website address and email, with a sender such as Resend (step 3b of [SETUP-supabase.md](SETUP-supabase.md)).
- **Make error reports harder to abuse** and review the tuning numbers in [OPEN-DECISIONS.md](OPEN-DECISIONS.md) (both in TODO.md's Parked list).
- Google sign-in: not planned for now (email only). To add it later, step 4 of [SETUP-supabase.md](SETUP-supabase.md).
- Generated database types ([SETUP-local-database.md](SETUP-local-database.md)).
- Everything else in the Parked list in [TODO.md](../TODO.md).
