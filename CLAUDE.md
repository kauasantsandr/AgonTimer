# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Speedcubing timer (React 19 + TypeScript + Vite) with GAN Smart Cube / Smart Timer support over Web Bluetooth, plus a Node + Socket.IO multiplayer server. UI text, code comments, test names and the README are in Portuguese; keep new ones in Portuguese too.

## Commands

```
npm run dev:all      # client on :5173 + server on :3001
npm run dev          # client only
npm run server       # server only (PORT env overrides 3001; GET /health)
npm run build        # tsc --noEmit && vite build
npm run typecheck
npm test             # vitest run (all)
npx vitest run tests/training.test.ts       # one file
npx vitest run -t "CubeTracker"             # by test/describe name
```

There is no linter. `server/` is plain JS and is not covered by `typecheck`. Tests run in the node environment (no DOM); React components and hooks have no tests.

## Architecture rules

- Only `src/services/gan` knows about `gan-web-bluetooth`. Everything else sees normalized events, 54-character facelet strings (Kociemba order, URFDLB) and standard move notation.
- Device, room and attempt hooks live in `Shell` (`src/App.tsx`) so connections and a running solve survive navigation. Views unmount when switching pages, so state kept in a view is lost.
- Timing rules live in `src/timer/core.ts`, a pure state machine fed by keyboard, GAN timer and cube through `useAttempt`. Don't start, stop or save a timed solve anywhere else. Decisions and conflict cases: `docs/timer.md`.
- All solves end in `addSolve` (`src/store/AppStore.tsx`), which rejects duplicates. Times are in ms.
- The running time is drawn with rAF straight to the DOM; do not use `setInterval` or React state for it.
- `server/rooms.js` snapshots and the types in `src/services/multiplayer.ts` are mirrored by hand; change both together.
- Do not mark a GAN device as supported without a hardware test (compatibility table in the README).

## Skills to load first

Always load `cubing-engineering` before working on a core CUBING feature: timer, scrambles, GAN Smart Cube or Smart Timer, cube state or 3D view, training, solve recording, multiplayer, or replacing/upgrading a library or protocol. It holds the architecture overview, what must be preserved, the validation required before declaring a task done, and the known gaps. Skip it for work that touches none of these (docs, styling, copy).

Then load the matching area skill before changing or debugging it; each holds invariants that the code does not make obvious. Don't load the other area skills.

| Area | Skill |
|---|---|
| `src/cube`, `src/services/gan`, `useSmartCube`, `useSmartTimer`, `useTraining`, `CubeView` | `smart-cube` |
| `AppStore`, `lib/`, `src/timer`, `useAttempt`, `useScramble`, scrambles, settings, localStorage | `solves-data` |
| `server/`, `useRoom`, `services/multiplayer.ts`, `BattlesView` | `multiplayer` |
| Pausing, resuming or compacting long work | `handoff` |

## Context economy

The goal is fewer tokens per finished task, never a shallower analysis. Read as many files as the problem needs.

- Search first (Grep/Glob), then read the relevant range. Source files here are short (about 100 lines at most), so reading one whole is fine once it is known to be relevant; don't read whole directories.
- `.ignore` hides `node_modules`, `dist` and `package-lock.json` from Grep, but not from Glob: scope Glob to `src/**`, `server/**` or `tests/**`. To inspect a dependency, search inside its own folder, e.g. `node_modules/gan-web-bluetooth/src`.
- Reuse what this session already established. Re-read or re-run only if the file changed, the earlier result was partial, or the evidence is in doubt.
- Run the narrowest test while iterating, and the full `npm test` plus `npm run typecheck` before finishing.
- Project subagents: `code-auditor` (bugs, code analysis), `test-engineer` (failures, coverage, new tests), `security-reviewer` (security audits). They pay off when the work is broad or noisy. For a question one or two files can answer, or just running the suite (short output), work inline. Pass them what is already known, and don't redo their investigation; check only the evidence a decision depends on.

## Compact instructions

Preserve: the goal and current step; decisions with their reasons and rejected alternatives; files changed and what changed in each; the last test/typecheck/build results, with exact errors of failures; confirmed findings as `file:line`; pending items and user constraints. Drop file contents, search output and logs that can be obtained again.

## Known gaps

Not implemented (from the README): gyroscope orientation, move animation in the 3D view, 3D preview for 4x4+, auth/database. The full list, including known bugs, is in the `cubing-engineering` skill.
