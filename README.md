# Buses Bizkaia en vivo

A simple Android app: choose a Bizkaibus line and see where its buses are on a map.

- Shows the buses of one line. Search lines by number or destination; your favourites and the recent ones come first.
- Colours the buses by direction. Press a direction to see only its buses.
- Press a bus to see its details, and the route and stops it has left. Press a stop to see its name.
- Shows where you are, if you allow it. Your location is only used to draw the map: the app does not store it or send it anywhere.
- Updates by itself while the app is open.
- Available in Spanish and Basque.

It runs in Expo Go, or as an APK that you build yourself (see below).

This is an unofficial project, not affiliated with Bizkaibus or the Consorcio de Transportes de Bizkaia.

## Run it

```sh
npm install
npm start
```

Scan the QR code with Expo Go on an Android phone connected to the same network.

## Commands

| Command | What it does |
| --- | --- |
| `npm test` | Runs the tests |
| `npm run typecheck` | Checks the TypeScript types |
| `npm run update-lines` | Regenerates the line names, directions, routes and stops in `src/lines/` from the official timetable |

## Data

- The feed has been seen to update about once a minute, and positions are already a minute or two old when published.
- The app checks every 20 seconds, but only downloads the feed when it has changed.
- The line is taken from the trip id: `trp_A3411_…` is line A3411.
- The direction comes from the next number, the route variant (`trp_A3411_805_…`), looked up in the timetable. Run `npm run update-lines` when the timetable changes; until then, buses on new variants show as "unknown direction", without their route.
- Some trips skip a few stops on certain days. The map shows the usual stops of the variant.
- The route left is cut at the bus, using its position and the next stop given by the feed. Nothing is drawn for a bus more than 150 m away from its route.

Source: Consorcio de Transportes de Bizkaia ([live positions](https://data.ctb.eus/en/dataset/bizkaibus-viajes-alertas-retrasos-online), [timetables](https://data.ctb.eus/en/dataset/horarios-lineas-bizkaibus)), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The data is filtered and reformatted for the app.

## Secrets

Never commit API keys. `.env` files and signing keys are ignored by Git.

The signing certificate and the Google Maps key are kept outside the repo, in `~/.config/track-bizkaibus`. Anyone can extract the key from an APK, so it must be restricted in Google Cloud to:

- the package `com.patxijuaristi.bizkaibustracking` with the SHA-1 of the signing certificate, and also with the SHA-1 of the certificate that Google Play signs with, and
- the "Maps SDK for Android" API.

## Build the APK

You need JDK 17 or later and the Android SDK (`ANDROID_HOME`).

1. `npm run create-keystore` creates the certificate, only once, and prints its SHA-1. Back up the folder: without the certificate, installed apps cannot be updated.
2. Put the Maps key in `GOOGLE_MAPS_API_KEY=` in `~/.config/track-bizkaibus/secrets.env`.
3. `npm run build-apk` leaves the APK in `dist/`.

`npm run build-play` also leaves the bundle (`.aab`) for Google Play. The texts, images and form answers for the store are in [`store/`](store/).

For a new release, increase `version` and `android.versionCode` in `app.json`.

## Licence

The code is under the [MIT licence](LICENSE).
