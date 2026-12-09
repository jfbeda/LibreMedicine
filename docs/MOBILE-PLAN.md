# Android and iPhone apps: the plan

_Written 8 December 2026, before starting Phases 28 to 32 of TODO.md._

## What we're building

One app shell, built with [Capacitor](https://capacitorjs.com), that shows the live LibreMedicine website full-screen and adds a few things only a phone app can do. The same shell produces the Android app and the iPhone app. The shell lives in a new top-level `mobile/` folder, next to `web/`, so the website and its Vercel deployment are untouched.

```
LibreMedicine/
  web/        the website (unchanged, still deployed by Vercel)
  mobile/     the app shell
    capacitor.config.ts   which address to load, app id, name
    www/                  the offline screen, shipped inside the app
    android/              the Android Studio project (Phase 30)
    ios/                  the Xcode project (Phase 31)
```

## Why a shell around the website, not a separate app

- **One codebase.** The website does a lot: questions, practice sessions, community editing, ratings, moderation, admin. A separate React Native app would have to rebuild all of it and would drift out of step with every change. With a shell, a website deploy updates the apps straight away, with no store review.
- **The answer stays secret.** Answers are checked on the server (server actions), so the correct answer never reaches the phone before you choose. A separate app would need a new API to keep that guarantee. (Since 33.8 the answer key is fetched while a question is read, so results show instantly; the server still marks and saves every answer. The bank is open, so this gives nothing away that GitHub doesn't.)
- **Cost.** It's a few weeks of careful work instead of months.

Alternatives considered: React Native or Expo, a full rewrite (rejected for the reasons above); an Android-only Trusted Web Activity (simple, but there's no iPhone equivalent, so we'd still need Capacitor for iOS).

## The risks, and how the plan deals with them

| Risk | What we do |
|---|---|
| Apple rejects apps that are "just a website" (App Review Guideline 4.2) | Add real app features: an offline screen, a daily practice reminder (local notifications), the native share sheet, the Android back button, app icon and splash screen. Write review notes that explain them. |
| Google blocks its sign-in inside app web views ("disallowed_useragent") | Hide the Google button inside the apps for now. Email and password sign-in works. Google sign-in through the phone's browser is a later task. |
| Apple requires "Sign in with Apple" whenever Google sign-in is offered (Guideline 4.8) | Another reason to leave Google sign-in out of the apps at first. The owner decides later whether to add both. |
| Both stores require that people can delete their account inside the app | Build self-service account deletion on the Account page (task 28.4). It's also useful on the website. |
| Store rules on donation links (Apple 3.1.1, Google Play payments) | Don't show the donation popup inside the apps; the website keeps it. The owner can revisit this. |
| Links to other sites would trap people inside the app | Only the LibreMedicine site opens inside the app. Everything else (references, GitHub, donation page) opens in the phone's browser. |
| Notches and rounded corners | Respect the phone's safe areas in the site's CSS. |
| The site's address isn't fixed yet (it may move from vercel.app to a custom domain) | Read the address from one setting in `mobile/capacitor.config.ts`, with a default. |

## How the website knows it's inside the app

The shell adds `LibreMedicineApp/<platform>` to the web view's user agent. A small, unit-tested function in `web/lib/app/` reads it in the browser, and client components use it to hide the Google button and the donation popup, and to show app-only settings such as the reminder. Native features are called through `window.Capacitor.Plugins`, which Capacitor provides to the loaded page, so the website doesn't need Capacitor as a dependency.

## What only the owner can do

These go in BLOCKERS.md as they come up:

- **Google Play developer account** (one-off fee) to publish the Android app.
- **Apple Developer Program** (yearly fee) and **Xcode** (free, from the Mac App Store; needs an Apple ID) to build and publish the iPhone app. Xcode isn't installed on this Mac, so the iPhone app can be prepared but not built here.
- **Signing keys**: the Android upload key and Apple certificates belong to the owner and must never be committed.
- **A reviewer account**: Apple asks for a demo login for App Review.
- **Store listings**: screenshots, final description and age rating answers (drafts are in `docs/store/`).
- **Migrations**: account deletion needs a new migration.

## Order of work

1. Phase 27: the donation popup on the website.
2. Phase 28: get the website ready (detect the app, manifest, safe areas, account deletion).
3. Phase 29: the shared shell (config, offline screen, icon and splash, native touches, reminder).
4. Phase 30: Android (project, a debug build if the build tools can be installed, release signing, Play listing).
5. Phase 31: iPhone (project, iOS details, build and App Store instructions).
6. Phase 32: check everything and list follow-ups.

Each task is committed on its own, so nothing is lost if work stops part-way.

## How it turned out (9 December 2026)

Built as planned, with these differences and details:

- **Neither app has been built yet.** The Android build needs the Android SDK, and installing it means accepting Google's licence, which is the owner's call; the iPhone build needs Xcode. Both projects are committed and ready, with step-by-step instructions in `mobile/README.md`.
- **iPhone project uses Swift Package Manager**, not CocoaPods (Capacitor's default now), so there's no `pod install`.
- **Swipe-back on iPhone** needed a few lines of Swift (`ios/App/App/CapacitorView.swift`), since Capacitor has no setting for it.
- **Android drops the exact-alarm permission**: the daily reminder doesn't need to fire to the second, and Google Play restricts that permission.
- **The donation popup** is hidden inside the apps, as planned; it only appears on the website.
- **Offline practice** was added after the first version (task 32.5): questions saved through the Preferences plugin, which the website and the offline screen can both read, answered on the offline screen and sent when back online.
- **New things the stores expect** that came up along the way: a terms of use page (Google Play and Apple, for user content) and a way to block abusive users (Apple). Both were added afterwards (tasks 32.3 and 32.4).
