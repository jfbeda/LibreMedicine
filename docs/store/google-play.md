# Google Play listing pack

_Drafted 9 December 2026 (task 30.4). Everything here is a draft for the owner to check before pasting into the Play Console. Store rules change; where this says "check", look at what the Play Console asks at the time._

## Before you start

- A **Google Play developer account** (one-off registration fee, identity check). Personal accounts created recently must run a **closed test** with a minimum number of testers for a couple of weeks before the app can go to production; the Play Console shows the exact current numbers.
- A signed **App Bundle**: see "Releasing on Google Play" in `mobile/README.md`.
- Migrations **0022 to 0025** run on the live database (account deletion, 0024, is required by Play).
- The live address confirmed (BLOCKERS.md, "Confirm the app's address").

## Store listing

**App name** (30 characters max): `LibreMedicine`

**Short description** (80 max):

> Free, open medical exam questions, written and improved by the community.

**Full description** (4000 max):

> LibreMedicine is a free, open-source question bank for medical students, written and improved by the people who use it. It's starting with the UKMLA.
>
> • Practise single-best-answer questions by topic, or in quick sessions
> • See why each answer is right or wrong, with references
> • See how other people answered, and how hard each question really is
> • Track your progress across the whole bank
> • Spot a mistake? Report it, or fix it yourself: anyone can improve a question, and every change is kept in its history
> • Write your own questions and share them with everyone
> • A daily reminder to practise, if you'd like one
> • Practise offline: questions are saved on your phone for when there's no signal
>
> Free for good: no subscription, no adverts, no tracking. The questions are released under CC BY-SA 4.0 and the code under the AGPL, so the bank can never be locked away.
>
> Questions are written and edited by the community and may contain errors. LibreMedicine is a study aid, not clinical advice.

**Category:** Education. (Medical would also fit, but the app is for exam revision, not patient care; Education describes it better and keeps it clear of the health-app rules meant for medical devices and patient data.)

**Tags:** choose from Play's list, for example "Exam preparation" and "Medicine" if offered.

**Contact email:** libremedicine@gmail.com
**Website:** the live address
**Privacy policy URL:** `<live address>/privacy`

## Graphics

| Asset | Size | File |
|---|---|---|
| App icon | 512 × 512 PNG | `docs/store/images/play-icon-512.png` (made by `npm run assets:source` in `mobile/`) |
| Feature graphic | 1024 × 500 PNG | `docs/store/images/play-feature-1024x500.png` (same script) |
| Phone screenshots | 2 to 8, portrait, at least 1080 px on the short side | **To take** on a phone or emulator once the app builds |

Suggested screenshots, in order: the home page; a question before answering; the same question after answering (reasons under each option and the answer bars); the Practise page; the progress page; the Account page with the daily reminder. Use a test account, and make sure no real email address shows.

## App content (the "Policy" section)

**Privacy policy:** `<live address>/privacy`.

**Ads:** No, the app has no adverts.

**App access:** Most of the app needs an account. Give reviewers a test account (email and password) that you've created for them, with a note: "Sign in with email and password. Google sign-in isn't offered in the app."

**Target audience and content:** 18 and over (medical students and doctors). Not designed for children.

**Content rating questionnaire (IARC):** category "Reference, news or educational". Answer honestly; points that matter:
- **User-generated content:** yes. Users write and edit questions and upload images. There's moderation: "Report an error" on every question, three reports take a question out of rotation, anyone signed in can restore an earlier version, and admins can delete questions and suspend abusive users.
- **Users can interact or exchange content with each other:** check what the questionnaire means by this. There's no chat or messaging; questions and edits are public.
- **Medical images:** clinical images may appear in questions (for example, a rash or an X-ray).
- No violence, gambling, purchases, location sharing or unrestricted web browsing (links open in the phone's browser).

**News app:** No. **Government app:** No. **Financial features:** None. **Health apps declaration:** if asked, the app is medical education for students, not a medical device, and doesn't collect health data about the user.

**Data safety:** see below.

**User-generated content policy:** Play expects apps with user content to have terms people agree to, a way to report content, and moderation. Reporting and moderation exist, and the terms of use are at `<live address>/terms` (people agree to them when creating an account). Check the terms before publishing: they're a draft.

## Data safety form

Based on what the site actually stores (see `web/app/privacy/page.tsx` and the database migrations). Data is sent over HTTPS ("encrypted in transit": yes). Nothing is sold, and nothing is shared with third parties: Supabase (database and logins) and the hosting provider process data on the project's behalf, which Play counts as service providers, not sharing.

| Play data type | Collected? | Required? | Why | Notes |
|---|---|---|---|---|
| Personal info: **Email address** | Yes | Yes | Account management | For signing in; never shown publicly |
| Personal info: **Name** | Yes | Optional | Account management, app functionality | The username people choose; shown only if they credit themselves on a question |
| Personal info: **User IDs** | Yes | Yes | Account management | The account's internal id |
| Photos and videos: **Photos** | Yes | Optional | App functionality | Only images people choose to upload to a question; location and camera data are removed in the browser before upload |
| App activity: **App interactions** | Yes | Yes (answers), optional (ratings, votes, tags followed) | App functionality, analytics (difficulty and ranking) | Answers are private; only totals are public |
| App activity: **Other user-generated content** | Yes | Optional | App functionality | Questions, edits, error reports, feedback |
| Location, contacts, financial, health, messages, audio, files, calendar, web history, device IDs | No | | | |
| App info and performance: **Crash logs / diagnostics** | No | | | The app collects none. (The hosting provider keeps short-lived server logs.) |

**Account deletion:** in the app (Account, then "Delete my account"), and on the web at `<live address>/account` after signing in, or by emailing libremedicine@gmail.com. Questions people wrote stay (CC BY-SA), credited "Anonymous". Play asks for a deletion web link: use `<live address>/privacy` (it explains both routes).

**Kept only on the phone:** the daily reminder time, and questions saved for offline practice. Answers given offline wait on the phone and are then saved to the account like any other answer (already covered by App interactions above).

## Testing and release

1. Create the app in the Play Console: name LibreMedicine, app (not game), free.
2. Fill in the App content sections above, and the store listing.
3. **Internal testing** first: upload the `.aab`, add yourself and a few testers by email, install from the Play link, and try the checklist in "Building the Android app" in `mobile/README.md`.
4. **Closed testing** with the required number of testers for the required time (new personal accounts).
5. Apply for **production**, then roll out.
