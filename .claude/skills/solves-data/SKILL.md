---
name: solves-data
description: Rules for recording solves, dedupe, scrambles, the manual timer, statistics, settings and localStorage persistence. Use before changing or debugging AppStore, addSolve, src/lib, useTimer, useScramble, scrambles.ts, or any Settings/Solve field.
---

# Solves, scrambles and persistence

## Sources of solves

Recorded as `Solve.src`, all ending in `addSolve` in `store/AppStore.tsx`:

- `timer`: `useTimer`, called from `TimerView`. It draws straight to the DOM with rAF, using `performance.now()`/`event.timeStamp`; do not use `setInterval` or React state for the running time. Manual input is disabled while a GAN timer is connected. A running manual timer is lost when the view unmounts.
- `gan-timer`: the device's own time, which is the official measurement when connected. Cube moves are attached to that solve, and a cube-detected solve is then only offered, not auto-saved.
- `smart-cube`: detected by `TrainingMachine`; saved automatically only if `cubeAuto` is set and no GAN timer is connected.

## Dedupe

`addSolve` returns `false` for duplicates (`lib/dedupe.ts`, guarding against repeated device events); callers advance the scramble only when a device solve was actually saved. A duplicate has the same source and time, plus either the same non-empty scramble (no time limit) or less than 10 s between them. An empty scramble never identifies a solve, so scrambleless solves rely on the 10 s window alone. The check also applies to manual solves.

## Scrambles

`useScramble` yields scrambles only while a Smart Cube is connected and the event is trainable (`333`, `333oh`); otherwise the scramble is an empty string and manual solves are saved without one. This is intentional. Battles is separate: the host calls `generateScramble` directly for any event.

## Persistence

All app data is in localStorage under `cubing.v2` (with migration from `cubing.v1`). `load()` merges defaults shallowly, so a newly added `Settings` field will be `undefined` for existing users; make it optional or handle the default. Times are in ms; use `val()` from `lib/format.ts` to apply penalties (DNF = `Infinity`).

## Tests

`tests/core.test.ts` covers averages and real `cubing.js` scramble generation; `tests/training.test.ts` covers dedupe.
