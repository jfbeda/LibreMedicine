# App Store listing pack

_Drafted 9 December 2026 (task 31.3). Everything here is a draft for the owner to check before pasting into App Store Connect. Apple's rules and forms change; where this says "check", look at what App Store Connect asks at the time. How to build and upload is in "Releasing on the App Store" in `mobile/README.md`._

## Before you start

- The **Apple Developer Program** (yearly fee; an individual account shows your own name as the seller, and an organisation account needs a D-U-N-S number).
- Migrations **0022 to 0025** run on the live database (0025 lets admins suspend abusive users). Account deletion (0024) is required: apps that let people create an account must let them delete it in the app.
- The live address confirmed (BLOCKERS.md, "Confirm the app's address").
- A **reviewer account** (see "Review notes").

## Listing

**Name** (30 characters max): `LibreMedicine`

**Subtitle** (30 max): `Free, open medical exam Qs` (or `Open medical question bank`)

**Promotional text** (170 max, can be changed without a new review):

> Free, open-source exam questions for medical students, written and improved by the community. Starting with the UKMLA.

**Description** (4000 max):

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

**Keywords** (100 characters, commas, no spaces needed; the name is already searched):

`UKMLA,medical,medicine,exam,revision,question bank,MCQ,SBA,finals,doctor,student,MLA,quiz`

**Primary category:** Education. **Secondary:** Medical (optional; see the Google Play pack for why Education is the main one).

**Support URL:** the live address (or `<live address>/feedback`). **Marketing URL:** the live address. **Copyright:** e.g. `2026 LibreMedicine contributors`.

**Privacy policy URL:** `<live address>/privacy`

**Price:** Free. **Availability:** all countries, or start with the UK.

## Age rating

Answer the questionnaire honestly; the points that matter:

- **User-generated content:** yes (questions, edits and uploaded images are public).
- **Medical or treatment information:** yes, it's medical education. (Apple's form has a question about medical information; it isn't the same as the app giving treatment advice.)
- **Mature or suggestive themes, violence, profanity, gambling, contests, alcohol and drugs:** none intended, though questions may mention drugs, alcohol or injuries in a clinical way. Choose "infrequent/mild" where a clinical mention fits, rather than "none", if the form asks.
- **Unrestricted web access:** no (links to other sites open in Safari, outside the app).
- **Messaging or chat between users:** no.

Expect a rating of around 16+ or 18+ because of user content and medical topics; that suits the audience (medical students).

## App Privacy ("nutrition label")

Based on what the site actually stores (see `web/app/privacy/page.tsx` and the migrations). Nothing is used for **tracking** (no adverts, no data brokers, no linking with other companies' data), so the answer to "Do you or your third-party partners use data for tracking?" is **No**. Supabase and the hosting provider process data on the project's behalf.

| Apple data type | Collected | Linked to the user | Purpose |
|---|---|---|---|
| Contact info: **Email address** | Yes | Yes | App functionality (signing in) |
| Identifiers: **User ID** | Yes | Yes | App functionality |
| User content: **Photos or videos** | Yes (only images people choose to upload to a question) | Yes | App functionality |
| User content: **Other user content** | Yes (questions, edits, error reports, feedback, the chosen username) | Yes | App functionality |
| Usage data: **Product interaction** | Yes (answers, ratings, votes, tags followed) | Yes | App functionality, analytics (question difficulty and ranking) |
| Location, health, financial, contacts, browsing history, search history, diagnostics, sensitive info | No | | |

The daily reminder time and the questions saved for offline practice stay on the phone and aren't collected. Answers given offline are sent later and counted under Product interaction, like any other answer.

## Review notes (App Review Information)

**Sign-in required:** yes. Create a reviewer account on the live site first (email and password, with a username), answer a few questions with it so the progress page has something to show, and put the email and password in App Store Connect. Don't use your own account.

**Notes** (paste and adjust):

> LibreMedicine is a free, open-source question bank for medical students. Sign in with the email and password above.
>
> Features that use the phone: offline practice (with no connection, the app offers about 30 saved questions; answers are added to your progress when back online), a daily practice reminder (local notification; Account → Daily reminder; tapping it opens Practise), the iOS share sheet on every question (Share button), swipe back between pages, an offline screen when there's no connection, and light and dark mode following the system.
>
> Sign-in is by email and password only. The app offers no third-party or social login, so Sign in with Apple isn't required.
>
> User-generated content: every question has "Report an error"; three reports take a question out of rotation until it's fixed; every edit is kept in a public history and anyone signed in can restore an earlier version; admins can delete questions and suspend abusive users. Contact: libremedicine@gmail.com.
>
> Terms of use, which people agree to when creating an account: <live address>/terms
>
> Account deletion: Account → Delete my account.

**Contact:** your name, phone number and email (App Review uses them only if they need to reach you).

## Things App Review may raise

- **"Just a website" (guideline 4.2, minimum functionality).** Apps that only wrap a website are often rejected. The app adds reminders, the share sheet, swipe navigation, an offline screen and a phone-shaped layout, and the review note lists them. Offline practice (task 32.5) is the strongest of these; mention it first if asked.
- **User-generated content (guideline 1.2).** Apple asks apps with user content for a way to filter objectionable material, a way to report it, **a way to block abusive users**, and published contact details. Reporting, moderation and the contact address exist; the terms of use are at `<live address>/terms` (a draft to check; people agree to them when creating an account). Admins can suspend abusive users from the People page (migration 0025).
- **Medical apps (guideline 1.4.1).** The app gives no diagnosis or treatment advice to patients; the description says it's a study aid. If asked, explain it's exam revision for students.

## Screenshots

Take them in the simulator (File → Save Screen, or ⌘S) once the app builds. App Store Connect asks for the largest iPhone size it currently requires (check the "iPhone" section when uploading; at the time of writing it's the 6.9-inch display, for example iPhone 17 Pro Max) and scales them down for smaller phones. Portrait, 3 to 10 images.

Suggested, in order: the home page; a question before answering; the same question after answering (reasons and answer bars); the Practise page; the progress page; dark mode. Use the reviewer account so no real email address shows. No iPad screenshots are needed while the app is iPhone only.

**App icon:** taken from the app itself (made by `npm run assets -- --ios`); no separate upload.
