# LibreMedicine apps (Android and iPhone)

This folder is the app shell for the LibreMedicine phone apps. It's built with [Capacitor](https://capacitorjs.com): the app opens the live LibreMedicine website full-screen and adds a few things only an app can do. The plan, and why it's built this way, is in [docs/MOBILE-PLAN.md](../docs/MOBILE-PLAN.md).

Because the app shows the live site, **a website deploy updates the apps straight away**. You only need a new app release when something in this folder changes (the app icon, a native feature, the Capacitor version).

## What's here

| Path | What it is |
|---|---|
| `capacitor.config.ts` | App name and id, which address to load, and the user-agent marker the website uses to know it's in the app |
| `site-url.cjs` | Checks the address the app loads (https only, except local development) |
| `www/` | Files shipped inside the app: a placeholder page and the offline screen |
| `test/` | Tests for the small bits of logic here (`npm test`) |
| `android/` | The Android Studio project (added in task 30.1) |
| `ios/` | The Xcode project (added in task 31.1) |

The website and its Vercel deployment don't use anything in this folder (Vercel builds only `web/`).

## Getting started

You need Node.js 24 or newer.

```sh
cd mobile
npm install
npm test          # checks the address logic
npm run doctor    # shows the Capacitor versions
npm run config    # shows the settings the app will be built with
```

## Which address the app loads

By default, `https://libremedicine.vercel.app`. To build the app against another address, set `LM_SITE_URL` when syncing, for example:

```sh
LM_SITE_URL=https://your-domain.example npx cap sync
```

For development against the site running on your own computer (`npm run dev` in `web/`):

- Android emulator: `LM_SITE_URL=http://10.0.2.2:3000 npx cap sync android`
- iOS simulator: `LM_SITE_URL=http://localhost:3000 npx cap sync ios`

Plain `http://` is refused for anything else, so a release can't send logins unencrypted.

## How the website knows it's in the app

The app adds `LibreMedicineApp/android` or `LibreMedicineApp/ios` to the end of its user agent. The website reads it in `web/lib/app/native.ts` and, inside the app, hides "Continue with Google" (Google blocks it in apps) and the donation prompt (app store payment rules). Native features are called through `window.Capacitor.Plugins`, which Capacitor gives the loaded site, so the website doesn't depend on Capacitor.

## Links to other sites

Only the LibreMedicine site opens inside the app. Links anywhere else (references, GitHub, the donation page) open in the phone's own browser.
