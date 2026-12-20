# Solar Power Plant – 3D Telugu Explainer (Three.js, 9:16, 1080x1920, 30 fps)

One self-contained `dist/explainer.html` (code + Telugu font + your recorded voice) that plays by double-click in Chrome/Edge. Every frame is a pure function of time, so preview, Record and PNG export match. The picture is locked to the measured voice file (`assets/audio/voice_alignment.json`).

## Commands
- `npm ci` then `npm run build` -> `dist/explainer.html`
- `npm test` -> scene-graph unit test (Node)
- New voice recording? Replace `assets/audio/voice_source.wav`, run `npm run align`, then `npm run build`.
- Visual check (needs a Chrome): `CHROME=/path/to/chrome node scripts/render_stills.mjs out 540 20 60 130` then `python3 scripts/contact.py out sheet.png 4`

## Files
- `src/world.js, flows.js` – the plant seen from the air / ground (instanced panels, trackers, substation, towers, grid)
- `src/stage.js` – studio close-ups: home, panel layers, PV cell, inverter, transformer
- `src/director.js` – timeline: cameras, pills, labels, scopes, all times from `src/timing.js`
- `documentation/` – progress log and workflow notes
