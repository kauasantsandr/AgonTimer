---
name: smart-cube
description: Invariants of the GAN Smart Cube / Smart Timer pipeline, facelets engine, scramble tracking and training state machine. Use before changing or debugging src/cube, src/services/gan, useSmartCube, useSmartTimer, useTraining or CubeView.
---

# Smart Cube pipeline

Wired in `Shell`, `src/App.tsx`:

`connectCube` → `useSmartCube` → `CubeTracker` → `CubeUpdate` → `room.forward` (multiplayer relay) and `useAttempt.onCube` → `useTraining`

`src/services/gan` emits normalized events: `CubeEvent` in `normalize.ts`, `TimerEvent` in `timer.ts`. The 3D view, training logic and multiplayer see only those.

## Invariants

- `cube/tracker.ts` rebuilds state from moves numbered with a circular 0-255 serial. It drops duplicate/stale events and flags missed moves, upon which the hook requests a FACELETS resync. Downstream code can assume events are already validated and carry the resulting state.
- `cube/scrambleTracker.ts` compares *states*, not move sequences, so `R2` matches `R R` or `R' R'`. Like the ONCUBE Timer, the scramble always starts from SOLVED (the target is the official state). `TrainingMachine.hist` keeps the moves since the cube was last solved (null when unknown; a resync up to 2 moves off is bridged). Off the path: merged wrong moves and `undo`; with more than `UNDO_MAX` (2), or a cube off the path with known history, `useTraining` asks `routeTo` (cubing.js search) for a new path from the current state, which replaces the shown tokens automatically; returning to a state of the original scramble resumes it. Unknown history: the user must solve the cube first.
- `cube/training.ts` is the phase machine `idle → scrambling → ready → solving → solved`. A solved cube only counts as a solve in `solving`, i.e. after a validated scramble.
- `applyMove` (`cube/facelets.ts`) supports only outer face turns (`URFDLB` with `2`/`'`). Wide moves, slices and rotations return `null`, which makes `ScrambleTracker.supported` false and leaves training in `idle`.
- These classes are mutable and live in refs; `useTraining` forces re-renders with `tick()` after mutating them. Device callbacks read the latest props through refs (`P_`, `cb`) to avoid stale closures.

- A scramble may exist before the cube connects. `useTraining` uses the cube state as the scramble base only after the first FACELETS of the connection (`synced`).

- Solve time comes from `lib/moveTimes.ts`. Cube and browser clocks are never mixed; if the first or last move has no timestamp, `SolveResult.ms` is `null` and must not be saved. Missing timestamps in the middle are interpolated.

## Which device owns the solve

- `useTraining` only follows the cube; `src/timer/core.ts` decides who measures and `useAttempt` saves. See `docs/timer.md`.
- The cube measures time only with the Cubo Smart source `cube` (core event `cube`: first move after `ready` starts, solved stops, `SolveResult.ms`; without it the core uses the browser time from first move to solve and always flags the attempt, `flag: 'time'`, for the user to confirm). Otherwise, in the Cubo Smart method it gates the start, records the solve moves and sets the penalty from the final state (`cube/judge.ts`); the time comes from the chosen source (keyboard or GAN timer).
- `TrainingMachine.gated` (Cubo Smart): in `ready`, a move is a deviation from the scramble, not a solve start. `start()` is called when the timer starts (or when the GAN timer is armed, because its start packet may arrive after the first move); `unstart()` undoes it if no move happened.
- On stop, `useAttempt` requests one FACELETS and judges the reply. A disconnected cube, a pending resync after 1.5 s or an impossible state flag the attempt instead of guessing a penalty.
- `SolveResult.ms` (cube clock) is used for saving only with the `cube` source.
- `cube/cfop.ts`: CFOP analysis of a saved solve (stages, OLL/PLL case names, recognition/execution, TPS) from `Solve.f0` (start state, saved by `useAttempt`) and `Solve.mv`. Its OLL/PLL algorithm tables are verified by `tests/cfop.test.ts`.

## Hardware

- Web Bluetooth only works in Chrome/Edge on localhost or HTTPS. The dev server listens on `0.0.0.0`, but Bluetooth will not work from another machine over plain HTTP.
- The README has the compatibility table, separating models tested on hardware from those only listed by the library. GAN356 i4 and GAN16 ui Max are not listed by the library and may fail to connect. Do not mark a device as supported without a hardware test.
- Nothing here exercises real Bluetooth. After touching `services/gan` or the device hooks, say that a hardware check is still needed.

## Tests

`tests/training.test.ts` covers the tracker, scramble tracker, training machine, GAN timer event sequence and dedupe. `tests/core.test.ts` covers the facelets engine.
