# Workflow: how the film is built

The film is one deterministic timeline. All sentence times come from the measured voice file (`assets/audio/voice_alignment.json`, 37 sentences, 220.46 s) through `src/timing.js` (`A(i)` start, `E(i)` end, `at(i, word)` the moment a word is spoken, snapped to the nearest pause). Silent intro `INTRO = 1.2 s`, `TAIL = 2.5 s`.

## Levels (outer -> inner)
1. HOME / sources (sentences 1-3, stage): ceiling fan + lights switch on when spoken; coal, hydro and sun are shown one by one with a cable to the house.
2. PLANT (sentences 4-8, world): aerial -> fixed-tilt tables -> single-axis trackers following the sun (sun angle `alphaAt`).
3. PANEL (9-10, stage): exploded layers (glass, EVA, cells, backsheet, frame).
4. CELL (11-15, stage): P and N layers merge -> depletion region + fixed ions -> photons -> electron-hole pairs -> internal field separates them -> external circuit lights a lamp.
5. PANEL -> STRING -> COMBINER BOX (16-21, stage + world): cells combine, DC dots leave the panel, strings, DC cables, fuses and SPD (a surge is stopped).
6. INVERTER (22-27, stage): DC bus + capacitors, 4 IGBT switches alternating, AC filter, AC out; MPPT controller sweeps (not a storage device).
7. TRANSFORMER, SWITCHYARD, GRID (28-33): step-up transformer (6 vs 18 turns), 220 kV line, grid substation, city lights.
8. OUTRO (34-37): sun-to-grid recap, no coal / no direct CO2, pull-back, Like / Subscribe / bell end card.

## Tunable constants
- `src/stage.js` `ST`: `SCP` (panel scale in the close-up), `PHOTON_PERIOD`, `N_PAIRS`, `SWITCH_HZ`, `SMOKE_N`.
- `src/director.js` `K`: sun angles and time-lapse padding; `T.*` cut times (all derived from sentence times).
- Colour language: DC amber, AC cyan, high voltage violet, electrons blue, holes red, sunlight warm white.

## Adding or re-timing
Change the voice -> `npm run align` -> `npm run build`. Nothing else holds times.
