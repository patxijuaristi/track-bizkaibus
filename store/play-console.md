# Publishing on Google Play

Play Console changes often, so names and places may differ a little.

## 1. Before starting

- Publish the section in [`privacy-policy-section.md`](privacy-policy-section.md) on the website. Google checks that the policy names the app.
- Build with `npm run build-play`. Upload the `.aab` file in `dist/`, not the `.apk`.

## 2. Create the app

- Name: Buses Bizkaia en vivo. Default language: Spanish (Spain). App, free.
- The package name `com.patxijuaristi.bizkaibustracking` can never change after the first upload.
- An app published as free cannot become paid later.

## 3. Let the map work in the Play version

Google Play signs the app again with its own certificate, so **without this step the map is blank for everyone who installs it from Google Play**.

1. Upload the `.aab` to internal testing. Accept Play App Signing.
2. In the app bundle explorer, open the version, go to downloads and get the signed, universal APK.
3. List all its certificates: `apksigner verify --print-certs -v <file>.apk` (in the Android SDK, `build-tools/37.0.0` or later). The app signing page may not show all of them.
4. In Google Cloud, open the Maps key and add an Android restriction for each SHA-1 below, all with the package `com.patxijuaristi.bizkaibustracking`. Save.
5. Wait 5 to 10 minutes, force stop the app installed from the internal test link, open it and check the map.

The key needs these four entries:

| Certificate | Used by | SHA-1 |
| --- | --- | --- |
| Ours (upload key) | The APK built here | `2D:2A:5A:BC:D0:7E:02:36:03:FD:81:0D:53:B5:A7:F0:0D:DC:22:79` |
| Google, v3.0 signer | Google Play, Android 16 and earlier | `D3:23:B2:23:12:87:84:D6:E7:26:82:C8:D3:E1:A3:5C:8C:97:CD:21` |
| Google, classic | Google Play, Android 17 and later | `42:5E:97:02:75:BF:C5:8D:0E:A3:DD:1F:FE:99:7E:5E:17:CC:99:97` |
| Google, post-quantum | Google Play, Android 17 and later | `DB:B5:B6:3A:59:87:73:5A:48:1A:83:9F:0B:90:DC:6D:F5:AD:36:0A` |

Certificate fingerprints are not secret. If the map is blank only in the Google Play version, check these entries first.

## 4. App content forms

| Form | Answer |
| --- | --- |
| Privacy policy | https://juaristech.com/politica-de-privacidad |
| App access | All functionality is available without special access |
| Ads | No |
| Content rating | Utility. "No" to violence, sex, language, drugs, gambling, user interaction and purchases. If it asks whether the app shares the user's location with other users: no |
| Target audience | 13 and over. Including children adds many more requirements |
| News app | No |
| Government app | No: it is not made by or for a government. The description has the disclaimer and the source links that Google asks for |
| Financial features, health | None |
| Advertising ID | No |

### Data safety

The developer is responsible for these answers. They follow [what Google says the Maps SDK collects](https://developers.google.com/maps/documentation/android-sdk/play-data-disclosure). Check that page again when updating the maps library.

- Does the app collect or share any of the required data types? **Yes**, because of the Maps SDK.
- Is all of it encrypted in transit? **Yes**.
- Account creation: the app has no accounts.

| Data type | Collected | Shared | Required or optional | Purpose |
| --- | --- | --- | --- | --- |
| App activity: app interactions (moving and zooming the map) | Yes | No | Required | Analytics |
| App info and performance: crash logs and diagnostics | Yes | No | Required | Analytics |
| Device or other IDs (pseudonymous Maps SDK identifier) | Yes | No | Required | Analytics |

- Precise and approximate location: **not collected**. The app uses it only on the device, and Google's rules do not count that as collecting. Google's list for the Maps SDK does not include it either.

## 5. Store listing

- Texts: [`listing.md`](listing.md), in Spanish and Basque.
- Icon: `icon-512.png`. Feature graphic: `feature-graphic.png`.
- Screenshots: `screenshots/es-ES` and `screenshots/eu-ES`, in order. Upload the same five images as phone, 7-inch tablet and 10-inch tablet screenshots (1440 × 2560).
- Category: Maps & Navigation.
- A public contact email is required. Personal accounts also show the developer's legal name and country.
- EU trader status: Google asks for it. The developer has to decide; a trader's contact details are public.

## 6. Publish

1. Test with internal testing first, on a phone and a tablet.
2. Countries: Spain is enough to start.
3. Create the production release with the same bundle and send it for review.

## Later

- Every upload needs a higher `android.versionCode` in `app.json`.
- Before 20 February 2027, when the bundled timetable ends, run `npm run update-lines` and publish an update.
