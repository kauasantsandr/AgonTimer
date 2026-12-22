---
name: multiplayer
description: Socket.IO server and client contract for rooms, rounds, results, chat and shared cubes. Use before changing, debugging or auditing server/, useRoom, services/multiplayer.ts or BattlesView.
---

# Multiplayer

- `server/rooms.js` holds in-memory room state and rules; `server/index.js` maps socket events onto it. `server/` is plain JS and is not covered by `typecheck`.
- Room state is broadcast whole as `room:update` snapshots. Facelets are excluded from snapshots and relayed separately as `cube:state`/`cube:move`. Every `cube:move` carries the resulting facelets, so the server always has the current state to replay to members who join. The replay is sent before the join ack: `useRoom` must clear `cubes` before the request, not after.
- The server knows nothing about Bluetooth and accepts only validated facelets/moves. Keep every new client payload validated and length-limited on the server.
- Register client events with `on` (not `sock.on`) in `server/index.js`: it guarantees an object payload and a function ack, applies the per-connection rate limit (`LIMITS`; chat and room create/join have their own stricter buckets), and a throwing handler does not kill the process. `cube:move` shares the general bucket: keep it above fast solving TPS.
- Room codes: 6 chars from `CODE_CHARS` via `crypto.randomInt`; `MAX_ROOMS` and `MAX_MEMBERS` (players + spectators) cap memory.
- `result:submit` carries `round`, and the server rejects any round but the current one. The server cannot check which scramble was solved; the client does that in `lib/battle.ts`.
- During a round, `Shell` overrides the Timer's scramble with the room's until a solve with it exists (`battleRound`, `BattleBar`). All time sources work unchanged because they read `scr`.
- Whether a member is sharing comes from the snapshot (`member.sharing`), never from view state. A cube disconnect stops sharing.
- Only the host sets the scramble, which starts a new round, and each member gets one result per round.
- Client types in `src/services/multiplayer.ts` mirror the server's snapshot by hand, so change both together.
- Deploy: the client reads the server from `VITE_SERVER_URL` (`lib/serverUrl.ts`, which also migrates the old saved default). The server checks `ALLOWED_ORIGINS` in `allowRequest`, because CORS does not apply to WebSocket.
- The room `mode` (`bo3`, `ao5`…) is only a label: neither side limits rounds or computes a winner.
- In Battles the host calls `generateScramble` directly, without `useScramble`. Sharing and viewing cubes is shown only in rooms where `usesSmartCube(room.event)`; the server does not enforce it.

## Tests

`tests/server.test.mjs` starts a real Socket.IO server on a random port via `start(0)` and drives it with real clients. `tests/battle.test.ts` covers the round rules and ranking.
