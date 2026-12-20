---
name: multiplayer
description: Socket.IO server and client contract for rooms, rounds, results, chat and shared cubes. Use before changing, debugging or auditing server/, useRoom, services/multiplayer.ts or BattlesView.
---

# Multiplayer

- `server/rooms.js` holds in-memory room state and rules; `server/index.js` maps socket events onto it. `server/` is plain JS and is not covered by `typecheck`.
- Room state is broadcast whole as `room:update` snapshots. Facelets are excluded from snapshots and relayed separately as `cube:state`/`cube:move`, with the last state replayed to members who join.
- The server knows nothing about Bluetooth and accepts only validated facelets/moves. Keep every new client payload validated and length-limited on the server.
- Only the host sets the scramble, which starts a new round, and each member gets one result per round.
- Client types in `src/services/multiplayer.ts` mirror the server's snapshot by hand, so change both together.
- The room `mode` (`bo3`, `ao5`…) is only a label: neither side limits rounds or computes a winner.
- In Battles the host calls `generateScramble` directly, without `useScramble`. Sharing and viewing cubes is shown only in rooms where `usesSmartCube(room.event)`; the server does not enforce it.

## Tests

`tests/server.test.mjs` starts a real Socket.IO server on a random port via `start(0)` and drives it with real clients.
