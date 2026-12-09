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

## The offline screen

When the site can't be reached (no signal, or the site is down), the app shows `www/offline.html` instead of a browser error: the logo, "You're offline", and a **Try again** button. It also tries again by itself when the phone comes back online. It's a single file with everything inline (nothing can be downloaded while offline), in the website's colours, light and dark. `npm run a11y` in `web/` checks it along with the website's pages.

"Try again" goes to the site's address, which it reads from `www/site.js`. That file is written by `capacitor.config.ts` whenever any `cap` command runs (so it always matches `LM_SITE_URL`), and isn't committed.

## App icon and splash screen

The source art is in `assets/`, drawn from the website's "LM" logo by `npm run assets:source` (`scripts/make-assets.mjs`). Only rerun it if the logo changes.

| File | Used for |
|---|---|
| `icon-only.png` | iPhone icon (a full square: iOS rounds the corners itself) |
| `icon-foreground.png` + `icon-background.png` | Android's adaptive icon (the letters stay inside the circle Android may cut it to) |
| `splash.png`, `splash-dark.png` | The splash screen in light and dark mode |

`npm run assets` (the official `@capacitor/assets` tool) makes every size each platform needs inside `android/` and `ios/`. Run it after adding a platform and whenever the art changes.

## Native touches

| What | How |
|---|---|
| Android back button | Goes back a page, and leaves the app from the first page. This is `@capacitor/app`'s built-in handling, kept on purpose. |
| Status bar | Capacitor's built-in SystemBars: edge to edge on Android (the site pads itself with `env(safe-area-inset-*)`), icons follow the phone's light or dark theme. |
| Splash screen | `@capacitor/splash-screen`, shown for 1.5 s while the first page loads. |
| Share | "Share" on every question page. In the app it opens the phone's share sheet (`@capacitor/share`, called by `web/app/questions/[id]/ShareButton.tsx`); on the website it uses the browser's share sheet, or copies the link. |
| Links to other sites | Open in the phone's browser (Capacitor's default for addresses outside the app's own). |

The website reaches the plugins through `window.Capacitor.Plugins`, which the app creates for every installed plugin on both Android (`JSExport.java`) and iOS (`JSExport.swift`), so the website doesn't need Capacitor installed.

## Daily practice reminder

Inside the app only, the Account page shows **Daily reminder**: "Remind me to practise each day" and a time (7 pm to start with). It uses `@capacitor/local-notifications`: the reminder is set on the phone itself, with no server and no push service. The phone asks for notification permission only when the person turns it on. Tapping the reminder opens Practise (`web/components/NotificationOpener.tsx`). The logic is in `web/lib/app/reminder.ts`, with tests.

## Offline practice

With no connection, the offline screen offers **Practise offline**: about 30 saved questions (ones you haven't answered first, best-rated first; questions with images are left out, since the image couldn't load). Answers are marked straight away and queued on the phone; the next time the app opens online, they're sent and marked again on the server against the live question, then a new set of questions is saved.

| Part | Where |
|---|---|
| Choosing and saving the questions, sending the answers | `web/components/OfflineSync.tsx` (runs in the app when the site loads), `web/app/practice/offline-actions.ts` |
| The saved format and its tests | `web/lib/app/offline-pack.ts` |
| The offline player | `www/offline.html` (plain JavaScript; text only, never HTML) |
| Storage shared by the site and the offline screen | `@capacitor/preferences` (native storage, so both can read it although they're different web addresses) |

The saved questions include their answers, so they can be marked offline. The bank is open (every answer is public in the repository), so this gives nothing away; online, the answer still reaches the phone only after choosing. The queue only sends answers for the account that saved the questions, and deleting an account clears both (the goodbye page).

To check on a phone: open the app online and signed in, wait a few seconds, turn on airplane mode, reopen the app, choose **Practise offline**, answer a few, turn airplane mode off, reopen the app, and see the answers on the Progress page.

## Android project (`android/`)

Created with `npm run add:android` (task 30.1). Settings worth knowing:

| Setting | Value | Where |
|---|---|---|
| App id | `org.libremedicine.app` | `capacitor.config.ts`, `android/app/build.gradle` |
| Version | `versionCode 1`, `versionName "1.0.0"`. Raise `versionCode` by 1 for every upload to Google Play, and change `versionName` to match the release. | `android/app/build.gradle` |
| Android versions | 8.0 (API 26) and newer; built against API 37 | `android/variables.gradle` |
| Permissions | Internet, plus notifications for the daily reminder. The exact-alarm permission the notifications plugin asks for is removed (not needed, and Google Play restricts it). | `AndroidManifest.xml` |
| Backup | Off, so the login session isn't copied into cloud backups | `AndroidManifest.xml` |
| Icons and splash | Made by `npm run assets -- --android` from `assets/`; the notification icon is `res/drawable/ic_stat_lm.xml` | `android/app/src/main/res/` |

After changing `capacitor.config.ts` or adding a plugin, run `npm run sync:android`.

## Building the Android app

This Mac doesn't have the tools yet (it has Java 16; the build needs Java 21 and the Android SDK). Installing the SDK means accepting Google's Android SDK licence, which only you can do. The easiest way to get everything:

1. **Install Android Studio** from <https://developer.android.com/studio> (pick the Mac with Apple chip download), open it, and follow the setup wizard with the **Standard** options. It downloads the Android SDK and asks you to accept the licences. It also includes Java 21.
2. **Tell the build where they are.** In Terminal:
   ```sh
   export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
   export ANDROID_HOME="$HOME/Library/Android/sdk"
   ```
   (Add those two lines to `~/.zshrc` to keep them.)
3. **Build a test version** (a "debug APK"):
   ```sh
   cd mobile
   npm install
   npm run build:android
   ```
   The app appears at `android/app/build/outputs/apk/debug/app-debug.apk`.
4. **Try it.** Either open the `mobile/android` folder in Android Studio and press **Run** (it starts an emulator or uses a phone plugged in by USB with developer options on), or copy the APK to an Android phone and open it.

What to check on a phone: the icon and splash screen, signing in with email and password, answering a question, the back button, Share on a question, turning on the daily reminder on the Account page (and that tapping it opens Practise), and the offline screen (turn on airplane mode and reopen the app).

**Google Drive note:** this project folder syncs to Google Drive, and an Android build writes a few hundred MB into `android/app/build/` and `android/.gradle/` (both are ignored by git). Run `cd android && ./gradlew clean` after building to remove them, or keep a copy of the project outside Google Drive for building.

## Releasing on Google Play

Google Play needs an **Android App Bundle** (`.aab`) signed with your **upload key**. With Play App Signing (the default for new apps), Google keeps the key that signs what people download; your upload key only proves uploads come from you, and Google can reset it if it's lost. Still, treat it like a password.

**Once: make the upload key.** With Java 21 set up as in "Building the Android app":

```sh
mkdir -p ~/keys
keytool -genkeypair -v -keystore ~/keys/libremedicine-upload.jks -alias upload \
  -keyalg RSA -keysize 2048 -validity 10000
```

It asks for a password and your name. Keep the `.jks` file **outside this project folder** (it syncs to Google Drive and is a git repository), and save the file and password in your password manager.

**Once: tell the build about it.** Copy `android/keystore.properties.example` to `android/keystore.properties` and fill in the path and passwords. That file is ignored by git; never commit it.

**Each release:**

1. Raise `versionCode` by 1 (and set `versionName`, such as `1.0.1`) in `android/app/build.gradle`.
2. Build the bundle:
   ```sh
   cd mobile
   npx cap sync android
   cd android && ./gradlew bundleRelease
   ```
3. Upload `android/app/build/outputs/bundle/release/app-release.aab` in the Play Console (start with **Internal testing**; see `docs/store/google-play.md`).

Without `keystore.properties`, release builds come out unsigned and Play refuses them; debug builds don't need it.

## iPhone project (`ios/`)

Created with `npm run add:ios` (task 31.1). It uses Swift Package Manager, not CocoaPods, so there's no `pod install`: Xcode fetches the plugins itself from `node_modules/` (via `ios/App/CapApp-SPM/Package.swift`, which Capacitor manages). Run `npm install` in `mobile/` before opening it.

| Setting | Value | Where |
|---|---|---|
| Bundle id | `org.libremedicine.app` | Xcode project (`PRODUCT_BUNDLE_IDENTIFIER`) |
| Name on the home screen | LibreMedicine | `Info.plist` (`CFBundleDisplayName`) |
| Version | `1.0.0` (build `1`). Raise the build number for every upload to App Store Connect. | Xcode project (`MARKETING_VERSION`, `CURRENT_PROJECT_VERSION`) |
| iOS versions | 16 and newer | Xcode project |
| Devices | iPhone only for now (it still runs on iPads, in iPhone mode) | Xcode project (`TARGETED_DEVICE_FAMILY`) |
| Encryption | Only standard HTTPS, so `ITSAppUsesNonExemptEncryption` is false and App Store Connect doesn't ask about export rules each time | `Info.plist` |
| Icon and splash | Made by `npm run assets -- --ios` from `assets/` | `ios/App/App/Assets.xcassets/` |

Notifications need no `Info.plist` text: iOS asks "Allow notifications?" itself when someone turns on the daily reminder. After changing `capacitor.config.ts` or adding a plugin, run `npm run sync:ios`.

### iPhone details

| What | How |
|---|---|
| Swipe from the left edge to go back | `allowsBackForwardNavigationGestures`, set in `ios/App/App/CapacitorView.swift` |
| Notch and home bar | The site pads itself (`viewport-fit=cover`), so the web view adds no insets (`ios.contentInset: "never"`) |
| Pulling past the top or bottom | Shows the page's own background colour (iOS does this by itself), so no white flash in dark mode |
| Links to other sites, including ones that open a new tab | Open in Safari (Capacitor's default) |
| Long-press link previews | Off (`ios.allowsLinkPreview: false`) |

These need checking in Xcode's simulator or on an iPhone: see "Building the iPhone app".

## Building the iPhone app

iPhone apps can only be built on a Mac with **Xcode**, which isn't installed on this Mac yet.

1. **Install Xcode** from the Mac App Store (it's large, around 10 GB or more). Open it once, accept Apple's licence, and let it install the iOS platform and a simulator when it asks.
2. **Install the app's packages and copy the settings in:**
   ```sh
   cd mobile
   npm install
   npm run sync:ios
   ```
3. **Open the project:** in Xcode, File → Open, and choose `mobile/ios/App/App.xcodeproj`. The first time, Xcode spends a minute fetching the plugins (Swift packages); wait for it to finish (top of the window).
4. **Run it in the simulator:** choose an iPhone (for example "iPhone 17") in the device menu at the top, then press **Run** (▶). No Apple account is needed for the simulator.
5. **Run it on your own iPhone:** sign in with your Apple ID in Xcode → Settings → Accounts. Click the **App** project in the left sidebar, then the **App** target → **Signing & Capabilities**, tick "Automatically manage signing", and choose your team. Plug in the iPhone, turn on **Developer Mode** on the phone when asked (Settings → Privacy & Security), choose it in the device menu, and press Run. With a free Apple ID the app stops opening after 7 days; with the Apple Developer Program it doesn't.

What to check (simulator or phone): the icon and splash screen, light and dark mode, signing in with email and password, answering a question, **swiping from the left edge to go back**, nothing hidden under the notch, status bar or home bar, pulling past the top of a page (no white band in dark mode), Share on a question, a link to another site (opens in Safari), the daily reminder on the Account page (iOS asks to allow notifications; tapping the reminder opens Practise), and the offline screen (airplane mode, then reopen).

## Releasing on the App Store

Needs the **Apple Developer Program** (a yearly fee, enrolled at <https://developer.apple.com/programs/>). The listing text and answers are in `docs/store/app-store.md`.

**Once:**

1. In **App Store Connect** (<https://appstoreconnect.apple.com>), My Apps → **+** → New App: platform iOS, name LibreMedicine, primary language English (UK), bundle id `org.libremedicine.app` (register it under Certificates, Identifiers & Profiles first if it isn't offered), SKU `libremedicine`.
2. In Xcode, choose your paid team under Signing & Capabilities (step 5 above). Automatic signing makes the certificates and profiles itself.

**Each release:**

1. Raise the **Build** number (and set the **Version**, such as `1.0.1`, for a new release) in the App target's **General** tab. Every upload needs a new build number.
2. Choose **Any iOS Device (arm64)** in the device menu, then **Product → Archive**.
3. When the Organizer window opens, choose the archive → **Distribute App** → **App Store Connect** → Upload.
4. After a few minutes of processing it appears in App Store Connect under **TestFlight**. Add yourself (and up to 100 people in your team) as internal testers and install it through the TestFlight app; external testers need a short beta review first.
5. When it's ready: on the App Store tab, fill in the listing from `docs/store/app-store.md`, pick the build, and **Submit for Review**.
