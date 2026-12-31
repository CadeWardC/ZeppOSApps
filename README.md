# Zepp OS apps for the Amazfit Bip Max

- **`timers-app/`** – Timers. Run up to 10 at once, each showing the time it will finish. Scroll to set a length, or tap a recent or quick timer.
- **`watchface/`** – Daily Face. A digital face with weather, heart rate, a step goal, three tiles you can change, and a button for Timers.

![Simulated screens](docs/screens.png)

*These are drawn by a stand-in on a computer, not photos of a watch, so fonts may differ slightly.*

## Put them on your watch

You need a computer with [Node.js](https://nodejs.org) 22.15 or newer, and the watch paired with the Zepp app on your phone.

1. **Turn on developer mode.** In the Zepp app, open Profile > Settings > About and tap the Zepp icon 7 times.
2. **Set up the computer** (first time only), in this folder:
   ```sh
   npm install
   npm run login
   ```
   Sign in with your Zepp account.
3. **Get a QR code** for each one:
   ```sh
   npm run install:face
   npm run install:app
   ```
4. **Scan it.** In the Zepp app, go to Profile > your watch > Developer Mode > Scan.

## Quick and recent timers

- **Add a quick timer:** tap **+ Add**, scroll to a length and tap **Save**. You can have up to 11.
- **Remove one:** hold it.
- **Recent** shows the last three lengths you started that aren't quick timers. Hold one to save it as a quick timer.

## Add things to the watch face

**On the watch:** long-press the face, tap the pencil, then tap the BioCharge, sleep score or sunrise/sunset tile. Choose from sleep score, sleep time, BioCharge, readiness, HRV, PAI, steps, heart rate, calories, distance, stress, blood oxygen, humidity, UV, sunrise, sunset (or whichever is next) or next alarm.

**In the code:**
- A new choice for the tiles: add a line to `choices()` in `watchface/watchface/parts/slots.js`, and an icon in `tools/make_assets.py`.
- A new fixed item: add a file in `watchface/watchface/parts/` and add it to `PARTS` in `watchface/watchface/index.js`.

## Working on it

| Command | What it does |
| --- | --- |
| `npm test` | Runs the timer logic and the real screens against a fake watch |
| `npm run build` | Builds both into their `dist/` folders |
| `python3 tools/make_assets.py [font folder]` | Redraws all images (needs Pillow and the Inter font) |

The `appId` values in each `app.json` are placeholders. To publish in the Zepp store, replace them with IDs from the Zepp developer console.
