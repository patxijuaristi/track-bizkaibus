# Bizkaibus Mapa

A simple Android app: choose a Bizkaibus line and see where its buses are on a map.

**Status:** in development. The app currently reads the live data and lists the lines; the map comes next.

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
| `npm run update-lines` | Regenerates `src/lines/lines.json` from the official timetable |

## Data

- The feed has been seen to update about once a minute, and positions are already a minute or two old when published.
- The line is taken from the trip id: `trp_A3411_…` is line A3411.

Source: Consorcio de Transportes de Bizkaia ([live positions](https://data.ctb.eus/en/dataset/bizkaibus-viajes-alertas-retrasos-online), [timetables](https://data.ctb.eus/en/dataset/horarios-lineas-bizkaibus)), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The data is filtered and reformatted for the app.

## Secrets

Never commit API keys. `.env` files and signing keys are ignored by Git.

## Licence

The code is under the [MIT licence](LICENSE).
