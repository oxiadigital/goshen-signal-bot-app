# Goshen Signal Bot – Android APK (v1.1.1)
Your index.html is already in `www/`. Pick ONE way to build:

## Option A – No installs (GitHub, ~5 min)
1. Create a new GitHub repository and upload everything in this folder
   (including the hidden `.github` folder).
2. Open the repo's **Actions** tab -> "Build Android APK" -> **Run workflow**.
3. When it finishes, open the run and download **GoshenSignalBot-apk** (contains app-debug.apk).
4. Send the APK to your phone, allow "Install unknown apps", and install.

## Option B – Locally (needs Node 20, JDK 17, Android SDK / Android Studio)
    npm install
    npx cap add android
    npx cap sync android
    find android/app/src/main/res -name 'splash.png' -delete
    cp -r branding/res/* android/app/src/main/res/
    cd android && ./gradlew assembleDebug
APK: android/app/build/outputs/apk/debug/app-debug.apk

## Logo
`branding/logo.svg` is your logo. The generated launcher icons (standard, round,
adaptive) and the launch screen are in `branding/res/` and are copied into the
Android project automatically during the build.

## Updating the app later
1. Edit `www/index.html` (and keep `../goshen-signal-bot-html-app/index.html` in sync).
2. Add your notes at the top of `CHANGELOG.md` under a new `## [x.y.z] - YYYY-MM-DD` heading.
3. Run `npm run version:sync` (the build workflow runs it automatically too):
   it stamps that version into the app's About card, `package.json`, this README and the Android
   `versionName` / `versionCode`. `npm run version:check` verifies everything matches.
4. Re-run the build.

Current app version: 1.1.0 (journal/engine behavior matches Chrome extension v1.13.13).

## Notes
- The config allows plain http:// calls so the app can reach your relay
  (default http://localhost:3001). On a phone, "localhost" means the phone itself,
  so set the relay field in the app to your server's real address/IP.
- This is a debug-signed APK, fine for installing and testing. For Google Play
  you need a release build signed with your own keystore (AAB).
- The Google Font needs internet; offline it falls back to the system font.
