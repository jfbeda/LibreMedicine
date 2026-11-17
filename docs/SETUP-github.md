# Connecting GitHub (for publishing written questions)

_Last updated: 17 November 2026._

This guide is for the project owner. When a reviewer accepts a question written on the website, the app can open a pull request that adds the question file to this repository. To do that it needs a GitHub token. Until you set one up, accepting still works, but no pull request is opened.

> **Never commit the token.** It goes only in `web/.env.local` (which git ignores) and in your hosting provider's settings. Anyone with the token can change the repository.

## Before you start

- The repository must be on GitHub, and you must be able to change its settings.

## 1. Create a fine-grained token

1. On GitHub, open your profile menu, then **Settings**, then **Developer settings**, then **Personal access tokens**, then **Fine-grained tokens**.
2. Click **Generate new token**.
3. Give it a name such as `libremedicine-questions` and choose an expiry date. Put a reminder in your calendar to renew it.
4. Under **Repository access**, choose **Only select repositories** and pick the LibreMedicine repository.
5. Under **Permissions**, then **Repository permissions**, set:
   - **Contents**: Read and write
   - **Pull requests**: Read and write
   (GitHub adds **Metadata: Read-only** automatically.)
6. Click **Generate token** and copy it. GitHub shows it only once.

## 2. Add it to the app

In `web/.env.local`, add these lines (replace the values with your own):

```bash
GITHUB_TOKEN=github_pat_your_token_here
GITHUB_REPO=your-github-name/your-repository-name
GITHUB_BASE_BRANCH=main
```

- `GITHUB_REPO` is the part of the repository's address after `github.com/`.
- Do **not** add `NEXT_PUBLIC_` to these names: that would send the token to every visitor's browser.

Restart `npm run dev` after editing the file. When the site is deployed, add the same three settings as environment variables in your hosting provider.

## 3. Check it works

1. Make yourself a reviewer or admin (see `docs/SETUP-supabase.md`, step 8).
2. Write a test question on the website, then accept it in the review queue.
3. A pull request named "Add question …" should appear in the repository. Close it if it was only a test.

## If something goes wrong

| Problem | Likely fix |
| --- | --- |
| "GitHub isn't connected yet" | One of the three settings is missing or misspelt. Restart the app after editing `.env.local`. |
| "GitHub refused the pull request" | The token has expired, lacks the two permissions above, or doesn't include this repository. |
| A branch `question/…` already exists | A pull request for that question was already started. Delete the branch on GitHub, then try again. |
