---
name: solves-data
description: Rules for recording solves, dedupe, scrambles, the timer core, statistics, settings and localStorage persistence. Use before changing or debugging AppStore, addSolve, src/lib, src/timer, useAttempt, useScramble, scrambles.ts, or any Settings/Solve field.
---

# Solves, scrambles and persistence

## Sources of solves

Recorded as `Solve.src`, all ending in `addSolve` in `store/AppStore.tsx`:

- `timer`: keyboard or touch. `gan-timer`: the device's own time. Both go through `src/timer/core.ts` and `useAttempt`. `smart-cube` exists only in old data: the cube no longer measures. The method (`Session.method`) and Smart Cube time source (`Session.clock`) are per session; see `docs/timer.md`.
- `manual`: a time typed when `Settings.entry` is `'type'`, parsed by `lib/parseTime.ts`.

The running time is drawn straight to the DOM with rAF (`TimerDisplay`); do not use `setInterval` or React state for it.

## Statistics

`summary` and `aoSeries` (`lib/stats.ts`) are linear enough for thousands of solves; don't call `ao` per row. Show averages with `fmtAvg` (rounded) and single times with `fmt` (truncated).

## Dedupe

`addSolve` returns the new id, or `null` for duplicates (`lib/dedupe.ts`, guarding against repeated device events); callers advance the scramble only when a device solve was actually saved. A duplicate has the same source and time, plus either the same non-empty scramble (no time limit) or less than 10 s between them. An empty scramble never identifies a solve, so scrambleless solves rely on the 10 s window alone. `timer` and typed (`manual`) solves skip the check: the timer core already yields one record per attempt. With a fixed scramble (`repeat`), only the 10 s window applies.

## Scrambles

`useScramble` yields scrambles for every event, with or without devices. It is empty while loading or after a failure, so a used scramble is never saved twice. A solve is saved with the scramble shown when timing started (captured by the timer core, together with the session). `EVENTS` lists the 17 WCA events plus FTO, unofficial events and 3x3 case training (`group`; ids at most 12 chars, the server limit; existing ids never change). `gen` maps to the cubing.js event (an array = relay, one line per part); `train` events come from `services/trainScrambles.ts`; Multi-Blind has no scramble in the timer (`noScramble`): the attempt is only recorded. Its `cube` flag (`usesSmartCube`) limits Smart Cube features to 3x3 puzzles (`333`, `333oh`, `333bf`, `tr_*`; in `333bf` the cube is never the time source, see `cubeClockAllowed`), in the timer and in Battles. Results that are not times (FMC moves, Multi-Blind points) go through `lib/result.ts`. Battles is separate: the host calls `generateScramble` directly.

`cubing/scramble` is imported dynamically and `vite.config.ts` has matching `build` options: without them the production build silently generates no scrambles, while dev works. After touching either, generate a scramble in the built app.

## Persistence

All app data is in localStorage under `cubing.v2` (with migration from `cubing.v1`). `store/persistence.ts` is shared by all open tabs: every change must go through `commit(f)`, which applies `f` to what is stored now, never to the tab's in-memory copy. New solves are registered with `own` so they are restored if another tab overwrites them. The selected session is per tab. Deleted session ids go to `Data.del`; without it another open tab would put the session back. Restoring gives the session a new id. Changing the event goes through `goToEvent`, which never changes the event of a session that has solves. Unreadable data is copied to `cubing.v2.ilegivel` before being replaced. `addSolve` rejects negative or non-finite times. Reading merges defaults shallowly, so a newly added `Settings` field will be `undefined` for existing users; make it optional or handle the default. Times are in ms; use `val()` from `lib/format.ts` to apply penalties (DNF = `Infinity`).

Timer settings can be global or per session (`lib/scope.ts`): read `eff`, write with `patchTimer`. Backup and import (`lib/backup.ts`) treat the file as untrusted: a new `Solve` or `Settings` field must be added to `cleanSolve`/`VALID` there or it is dropped on restore. Import only adds: solves are matched by id across all sessions, and csTimer/CubeDesk rows get stable hashed ids so re-importing never duplicates. A new per-session timer setting goes in `SCOPED`, `SessionSettings` and `VALID`.

`lib/drive.ts` stores the same backup text in the user's own Google Drive from the browser (scope `drive.file`, one new file per backup, short-lived token in `cubing.drive`, outside `cubing.v2`); it is hidden without `VITE_GOOGLE_CLIENT_ID`.

Device sync (`lib/sync.ts`, pure; `hooks/useDriveSync.ts`, in the `Shell`) merges with one Drive file, never replaces. It relies on: `Solve.m`/`Session.m` set on every edit (event or name, for sessions), `Data.gone` on every solve deletion, `Data.del` for sessions. Any new path that edits or deletes must set them, or other devices will undo it. Session `method`/`clock`/`set` and `Settings` stay per device. Nothing is applied during an attempt. The page redirects to Google only right after opening (`renewOnOpen`), never mid-use.

Deleting a solve always goes through `askDelete` (`components/Dialog.tsx`) and the undo toast in `App.tsx`.

## Tests

`tests/core.test.ts` covers averages and real `cubing.js` scramble generation for all events, typed times; `tests/training.test.ts` covers dedupe.
