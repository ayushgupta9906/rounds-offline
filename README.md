# Rounds

A React Native field log built with Codex. Each visit is saved in SQLite before the form closes. The list shows the current local calendar day, newest first.

## Run on Android

Use Node 24, npm and [Expo Go for SDK 58](https://expo.dev/go?sdkVersion=58&platform=android&device=true). From a fresh checkout in a terminal supporting && run

    npm ci && npm start

Scan the QR code on the same Wi-Fi network or press a with an Android emulator open. Later runs need only npm start. Expo Go needs access to Metro to load the development bundle. For a fully disconnected cold launch, use a standalone release build with the Android toolchain installed.

    npx expo run:android --variant release

## Check the offline flow

1. Load the app, turn on airplane mode with Wi-Fi off and wait for Offline.
2. Log a shop, pick an outcome and save. Check that the visit shows Pending.
3. In a standalone build, force-close and reopen offline. The visit should still be pending.
4. Restore connectivity. Look for Synced on the same row.

## How sync works

The visits table doubles as the queue. NetInfo gates a local fake endpoint that records a receipt in a second SQLite table. Synced means the stub acknowledged the visit. There is no remote backup. Uninstalling clears the data.

One foreground worker checks all dates every five seconds. Failures leave the row pending with a persisted retry delay starting at five seconds and doubling up to five minutes. Connectivity events and manual retry bypass the delay. Each receipt uses the visit UUID so an interrupted acknowledgement can safely be replayed.

Run **npm test** with Node 24. The tests use real SQLite in memory with a small adapter for Expo's method names. They cover a lost acknowledgement, retry timing, duplicate receipts, concurrent workers and older visits. Reopening the store in the test reuses the database connection.

## Next change

Replace the receipt stub with an authenticated API that enforces the same UUID uniqueness on the server. That would let an agent recover synced visits after losing a phone.

## Browser demo

[Open Rounds](https://rawcdn.githack.com/ayushgupta9906/rounds-offline/1e3b7d7ec4c9282723b1206b596eb402e3a12a37/docs/index.html). The same screens use browser localStorage in place of mobile SQLite. Load the page before going offline and keep it open. Use sample data only. Rebuild with npm run build:web.

