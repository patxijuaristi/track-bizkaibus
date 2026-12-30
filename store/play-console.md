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
2. In the app signing page, copy the SHA-1 of the **app signing key certificate**, not the one of the upload key.
3. In Google Cloud, open the Maps key and add another Android restriction: the same package with that SHA-1. Keep the existing one, which the APK uses.
4. Install the app from the internal test link and check the map.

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
