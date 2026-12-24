# Bizkaibus Mapa

A simple Android app: choose a Bizkaibus line and see where its buses are on a map.

- Shows the buses of one line and remembers your choice.
- Colours the buses by direction and shows where each one is going.
- Updates by itself while the app is open.
- Available in Spanish and Basque.

**Status:** in development. It runs in Expo Go; there is no installable APK yet.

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
| `npm run update-lines` | Regenerates the line names, destinations and directions in `src/lines/` from the official timetable |

## Data

- The feed has been seen to update about once a minute, and positions are already a minute or two old when published.
- The app checks every 20 seconds, but only downloads the feed when it has changed.
- The line is taken from the trip id: `trp_A3411_…` is line A3411.
- The direction comes from the next number, the route variant (`trp_A3411_805_…`), looked up in the timetable. Run `npm run update-lines` when the timetable changes; until then, buses on new variants show as "unknown direction".

Source: Consorcio de Transportes de Bizkaia ([live positions](https://data.ctb.eus/en/dataset/bizkaibus-viajes-alertas-retrasos-online), [timetables](https://data.ctb.eus/en/dataset/horarios-lineas-bizkaibus)), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The data is filtered and reformatted for the app.

## Secrets

Never commit API keys. `.env` files and signing keys are ignored by Git.

The APK needs a Google Maps key, stored in EAS as `GOOGLE_MAPS_API_KEY` in the `preview` environment. Anyone can extract the key from an APK, so it must be restricted in Google Cloud to:

- the package `com.patxijuaristi.bizkaibustracking` with the SHA-1 of its signing certificate, and
- the "Maps SDK for Android" API.

## Build the APK

```sh
npx eas-cli@latest build -p android --profile preview
```

## Licence

The code is under the [MIT licence](LICENSE).
