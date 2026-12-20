---
name: solves-data
description: Rules for recording solves, dedupe, scrambles, the manual timer, statistics, settings and localStorage persistence. Use before changing or debugging AppStore, addSolve, src/lib, useTimer, useScramble, scrambles.ts, or any Settings/Solve field.
---

# Solves, scrambles and persistence

## Sources of solves

Recorded as `Solve.src`, all ending in `addSolve` in `store/AppStore.tsx`:

- `timer`: `useTimer`, called from `TimerView`. It draws straight to the DOM with rAF, using `performance.now()`/`event.timeStamp`; do not use `setInterval` or React state for the running time. Manual input is disabled while a GAN timer is connected. A running manual timer is lost when the view unmounts.
- `manual`: a time typed in `TimerView` when `Settings.entry` is `'type'`, parsed by `lib/parseTime.ts`.
- `gan-timer`: the device's own time, which is the official measurement when connected. Cube moves are attached to that solve, and a cube-detected solve is then only offered, not auto-saved.
- `smart-cube`: detected by `TrainingMachine`; saved automatically only if `cubeAuto` is set, no GAN timer is connected and the manual timer is not running (then the manual time is the measurement).

## Dedupe

`addSolve` returns `false` for duplicates (`lib/dedupe.ts`, guarding against repeated device events); callers advance the scramble only when a device solve was actually saved. A duplicate has the same source and time, plus either the same non-empty scramble (no time limit) or less than 10 s between them. An empty scramble never identifies a solve, so scrambleless solves rely on the 10 s window alone. The check also applies to `timer` solves, but never to typed ones (`manual`).

## Scrambles

`useScramble` yields scrambles for every event, with or without devices. It is empty while loading or after a failure, so a used scramble is never saved twice. A solve is saved with the scramble shown when timing started (`used` in `TimerView`, `ganScramble` in `Shell`). `EVENTS` lists the 17 WCA events; its `cube` flag (`usesSmartCube`) limits Smart Cube features to 3x3 puzzles (`333`, `333oh`), in the timer and in Battles. Battles is separate: the host calls `generateScramble` directly.

`cubing/scramble` is imported dynamically and `vite.config.ts` has matching `build` options: without them the production build silently generates no scrambles, while dev works. After touching either, generate a scramble in the built app.

## Persistence

All app data is in localStorage under `cubing.v2` (with migration from `cubing.v1`). `store/persistence.ts` is shared by all open tabs: every change must go through `commit(f)`, which applies `f` to what is stored now, never to the tab's in-memory copy. New solves are registered with `own` so they are restored if another tab overwrites them. The selected session is per tab. Unreadable data is copied to `cubing.v2.ilegivel` before being replaced. `addSolve` rejects negative or non-finite times. Reading merges defaults shallowly, so a newly added `Settings` field will be `undefined` for existing users; make it optional or handle the default. Times are in ms; use `val()` from `lib/format.ts` to apply penalties (DNF = `Infinity`).

## Tests

`tests/core.test.ts` covers averages and real `cubing.js` scramble generation for all events, typed times; `tests/training.test.ts` covers dedupe.
