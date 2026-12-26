# Mudtopia Clubhouse
## Play with a friend

Open [Mudtopia on Swamp Dock](https://www.theswampdock.com/mudtopia/) in desktop Chrome. Online characters and room rewards are temporary. Your solo saves stay separate.

1. Pick a dragon on the title screen. Choose **Play with a friend** and **Host a room**. Enter a name and create the room. The invite button copies a join link or offers selectable text. Click the six-character code to copy just the code.
2. Send the invite privately. The link opens the join screen with your code filled in. Your friend can also select **Join a friend** and enter the code manually. Anyone with the code can take an open seat.
3. Meet in Lantern Mire. **WASD** moves, dragging turns the camera, **T** locks on, **1** fires and **F** dodges on foot. Try **2** to open the fight. Alternate hits within two seconds for a Twin Strike bonus. Evade the Bellguard's expanding shockwave or fly above it. Each contributor earns one room win. The guardian returns after 12 seconds.
4. **R** mounts your selected dragon. **Space** climbs, **W** flies, **A/D** bank, **Shift** surges, **S** brakes, **C** descends and **R** dismounts near ground. Fly in the same direction 4–24 m behind a moving rider at a similar height for extra stamina. Straight flight gently separates close, parallel riders. Use the flag to mark a rendezvous for 22 seconds. The hand sends a greeting.
5. Hunt 86 roaming enemies together. On foot, choose **Co-op vaults** to invite your partner into one of four dungeons. Defeat the sentinels, light one shrine each and take down the warden. A vault waits up to 30 seconds for a dropped player.
6. Select **Duel** when both riders are on foot. Your partner must accept. Win two rounds in Tidecourt by knockout, ring-out or a health lead at the bell. You return to the world after the match.
7. Choose **Last stand** when both riders are on foot to defend the Last Bell. Foes walk to the bell from every side for ten waves. Hits push them back, and striking a foe your partner just hit adds a Twin strike. Step out of the marked circles. The bell recovers a little between waves. Holding all ten earns each player a room win. The stand waits up to 30 seconds for a dropped player.
8. A dropped connection gets a 90-second reservation. A short interruption resumes automatically. Reloading the same tab attempts to reclaim its seat and win count but restarts the temporary character at the bell. **Leave room** immediately frees the seat. The other player can stay and invite someone else.

The [Chrome playtest](test/duo-chrome.mjs) checks invites, joint combat, flight and reconnects. The [adventure test](test/duo-adventures.mjs) covers a shared hunt, duel and dungeon. The [last stand test](test/duo-stand.test.js) plays all ten waves against the room rules.

### Current limits

- Two seats per room. A server restart or redeployment can end a session. Start a fresh room if the old one expires.
- The room server tracks party membership, patrols, shared enemy health, vault runs and duel scoring. Movement and adventure damage depend on browser reports. Use friendly play. Patrols can occasionally clip scenery.
- Remote allies wear starter gear and display their dragon while mounted. Inventory, construction, campaign quests and other encounters stay local.

### Movement timing

Each browser estimates the room clock from the least delayed messages it has received ([duo-clock.js](duo-clock.js)). Your partner is drawn slightly in the past from time-stamped frames. That delay grows on an uneven connection and shrinks again when it settles.

### Development and verification

Run `npm ci` then `node serve.js` and open http://127.0.0.1:4173/ in two profiles. For trusted LAN play only, `HOST=0.0.0.0 node serve.js` exposes the development server on your network. Swamp Dock uses the same-origin /api/mudtopia/ WebSocket and existing server-side Dock Realtime settings to forward seats across instances.

Run `node --test test/duo*.test.js server/duo-smoke.mjs`. Use `node test/duo-chrome.mjs` for invites and flight and `node test/duo-adventures.mjs` for the accelerated local encounter route. Set PUPPETEER_CORE to the installed Puppeteer Core module path. For a deployed release, `node tools/check-duo-live.mjs` creates and leaves a private test room.

---

## A private world for five to ten friends

The rest of this document describes the proposed larger beta. Its persistence, guest permissions and ten-seat policy are future work.

**Recommendation** — Keep Three.js and the current solo campaign. Add **Play with friends** as a separate mode. Each crew gets a saved world with ten simultaneous seats, including the organizer. Members can return without waiting for the creator. Start by proving that two people can fly side by side, fight together and reconnect without losing progress.


Open the HTML from this checkout to try the flows. Invite a guest, take the flight route, join the Hollow Sun expedition, interrupt Reed’s connection, finish the landing deck and challenge a friend. Reset starts over. The concept uses existing game stills and scripted responses. The code, guests, outcomes and timers are illustrative. It does not connect to a server, send invites or touch a save. The rules, performance targets and effort below are proposals.

### What a night with five friends feels like

| Moment | What the player sees | What makes it work |
|---|---|---|
| Arrive | Reed sends a private link. The card shows Reedwater, who invited you, available seats and where you'll arrive. | Preload the ferry bell before spawning. Orient the camera toward the nearest friend. A short wave plays when both are ready. |
| Split up | Nix marks the next gate. Two players fly, one fishes, two race back from the woods. | Everyone shares dusk and the storm front. Compact party plates show distance, altitude and activity. Opening a menu never stops the others. |
| Regroup | A bell sounds once. Three join the vault while two opt into a duel. | Players accept the rally individually. Only those who opt in change zones. Both groups still count toward the same ten seats. |
| Fight | A guardian catches a strike while a friend revives the rider. A harpoon sets up an ally’s lightning. | The boss telegraph remains visible through spell effects. Support actions count. Each participant sees their own loot and quest outcome. |
| Come home | The crew lands at Cypress Rise and spends the last two logs on a shared deck. | The next member to return sees who finished it. Personal gear, story choices and pets remain personal. |

### Decisions to build around

- **One saved world, several activities.** A world can have more than ten approved members over time. Ten seats can be occupied or held at once. A crew can travel as one party of ten or split into smaller parties. A player belongs to one active party and one simulation zone at a time. A party leader sets a destination, never another player’s controls.
- **Separate online progression per world.** Keep all three solo slots and backups intact. Offer a familiar appearance on a new online character. XP, skill trees, abilities, gear, mounts, inventory and quest flags come from online play. Give newcomers a loaner dragon for guided travel with no combat assists until they tame a companion. No inheriting a local crown, moving loot between worlds or importing edited saves.
- **Lasting places, personal stories.** Buildings, project logs, membership, world clock and resource timers persist. Monsters and weather are shared while playing. Restore at a safe checkpoint after the world sleeps. No offline deaths or unattended farming. Save bosses at encounter boundaries for the first release.
- **Co-op by default.** No open-world friendly damage, allied body blocking, theft or surprise PvP. Separate duels for people who want competition. No public matchmaking, ranked ladder, trading, paid entry, unrestricted chat or voice service in the first beta.

## The player journeys

### Invites and returning home

1. Choose **Play with friends → Create clubhouse** or **Return to world**. Show world name, owner, last visit, friends already inside, region and connection quality. A member may wake a sleeping world. The organizer’s browser never runs the shared simulation.
2. **Invite a friend** opens a private link, a six-character fallback code and a list of pending invitations. Start with single-use invitations that expire after 15 minutes. Support revoke and copy feedback. Keep invitation secrets out of analytics. A typed code requests organizer approval. Rate-limit attempts. A preview of a link cannot consume the seat.
3. The guest sees the inviter, access, online character policy and entry point before joining. Resolve membership and capacity together at acceptance. A joining player gets a short load reservation. On failure release it and show a retry. For expired, revoked, incompatible or full rooms, give the specific recovery action. Never silently move a player to another world.
4. Arrive on safe ground at the nearest unlocked bell, outside active fights. For a first visit use Lantern Mire. Offer **Show route** or **Meet at bell** if both sides are safe and the bell is unlocked. Friends in another instance show as “In the Choir · 3 fighting”. Do not reveal unreached story details by default.
5. Keep the HUD quiet. Display up to four nearby or pinned party members, then a compact count. The expanded roster lists all ten, with status text and icons beyond color. One radial menu covers rally, danger, treasure, help, wait and emotes. Give every action a keyboard equivalent. Allow muting a player, declining all duels and reducing particle intensity.

**Authority and guest rights** — An owner controls membership and permanent removals. A steward may issue or revoke invites and remove disruptive visitors. A member can return, lead a party and contribute. A visitor gets one session with a reconnect grace period. Show that limitation before entry. Link the same guest identity to a Dock profile or equivalent account and have a steward promote it for return access. Preserve earned progress on promotion. Avoid a wallet requirement. Builder is an independent permission. Block repeated invite or challenge spam on the server.

**If someone leaves** — Keep a dropped player’s seat for 90 seconds. Show the actual countdown, including “9 online · 1 returning” at capacity. A returning session replaces its old connection. A deliberate exit releases the seat. Hand party leadership to a connected member after a short grace period without transferring property permissions. After the last reservation expires, checkpoint and suspend. Time-limited invites still expire by wall clock. A fresh server can wake that same world.

### Co-op quests and bosses

**First playable expedition** — Meet at the ferry bell, fly to Snowbell, enter the Drowned Choir, activate Breath and Echo, then fight Eira, the Last Alto. Let players split to activate the shrines or do them sequentially when alone. A player can call for help at either shrine. Show a two-part objective strip and a distinct bell note on activation. Give eligible first clears their Choir pearl once. A returning player can guide a newcomer without earning the permanent bonus twice.

**Mixed-level example in the preview** — You and Reed qualify for the Hollow Sun. Nix still needs two embers. The readiness card shows **Story**, **Helper** or **Spectator**, and what each will earn. At least one eligible member must lead a story attempt. Nix can fight Razz and earn scaled helper loot. Nix cannot bypass the crown, village or ember requirements. Each qualifying player chooses their own ending with Sage. Advance no absent player’s journal. Let players hide spoilers or decline the trip.

| Situation | Proposed rule |
|---|---|
| Preparing | Ready check lists participants, missing conditions and roles. Leave unready friends in the world. Recheck before starting. A second party can start its own copy of a vault. |
| Pull | Lock the participant IDs and difficulty at the first hostile action. Keep the fight stable through disconnects. Newcomers wait outside or spectate until retry. Keep a solo path through every required mechanic. |
| Scaling | Start trials with boss HP × (1 + 0.55 × additional fighters), giving 3.2× at five and 5.95× at ten. Keep single-hit damage readable. Adjust simultaneous targets, add count and stagger resistance before increasing damage. Compare against solo clear times per build. |
| Downed | Trial a 15-second rescue window and a two-second interruptible revive. Give short recovery protection. On wipe, regroup at the gate with an immediate retry. No loss of permanent gear. |
| Credit | Count effective damage, intercepted attacks, useful healing, revives and objectives. Award participating players individually, including a disconnected contributor still in grace. Spectating or standing idle earns nothing. Show the reason on the result card. |
| Disconnect | Neutralize input immediately. Keep the body vulnerable during a short combat grace, then mark it absent or downed. Never undo damage or refresh cooldowns by reconnecting. Restore the same attempt if active, otherwise show the result and safe return. |
| World events | One shared enemy per spawn. Lock a boss attempt to its participants. Ordinary encounters accept nearby contributors. Make drops personal and disallow last-hit ownership. Cutscenes and journal choices are local. |

**Combat that rewards coordination** — Keep each ape’s own 8/9 art pairing, including the three-second window and common target checks in `art-pairs.js`. A teammate cannot spend another player’s opening. Add separate team reactions. Start with Harpoon applying Soak and another player’s Storm Relay consuming it for one visible arc. Credit both. Limit one trigger per application and apply a target cooldown. Keep the source and expiry on the server. Disable team reactions in duels.

| Build | First co-op identity to test | What allies should read |
|---|---|---|
| Stormcaller | Conduct through a wet enemy | A thin arc linking targets, away from ground danger outlines |
| Iron Guardian | Protect a rescue with timed guard | Shield-facing arc that closes on impact |
| Blood Ape | Break guard during a risky low-health push | Brief fracture mark and an opening for allies |
| Sky Reaper | Dive onto an exposed enemy | Landing silhouette distinct from hostile telegraphs |
| Shadow Wizard | Mark a priority target for a companion strike | Small timed mark with the caster’s emblem |

### Flying in formation

Invite nearby riders to a three-marker route from the ferry bell, over the spires and down to the Eclipse gate. Highlight the lead rider with wing sparks. Show the next gate’s vertical offset, distance and bank direction. Catching the wake can restore a little travel stamina outside combat. No tether, forced camera, collision shoves or mandatory matching speed. A rider can peel off, rejoin or nominate a new lead. If the leader drops, keep the destination.

Keep the local rider’s grip, lean and dive response immediate. Remote dragons should begin a bank before they turn, transition through a glide and flare before landing. Drive the rider and mount from one timestamped root and seat attachment. Reserve separate touchdown spots. Fade other wings near the camera. If a player drops in flight, level out briefly, then steer to a validated safe landing or return to a bell. Reconnecting shows the landing destination. Use the same ownership model for Mosshorn, Tideback and Lantern Owl once the dragon path works.

### Friendly fights at Tidecourt

Choose a nearby player from the roster. Show arena, rules and opponent. Declining changes nothing. Rate-limit repeated challenges. On acceptance verify both players are safe and grounded, record return points and isolate the duel from the overworld. Hold a three-count after both clients finish loading. Start with **1v1, first to two rounds**. Normalize health, damage budget, defenses and consumables. Retain chosen unlocked moves within equal loadout slots. Suppress dragon assists, outside buffs and attacks. Show clear ring limits and a short warning before a ring-out loss.

Reset both sides between rounds. Yield ends the match. A dropped connection interrupts the friendly bout with no ranked result. Restore both players’ pre-duel resources and safe return locations even after a server restart. No item stakes or repeatable XP. Offer an explicit rematch. Spectators use an existing seat, cannot target or reveal hidden opponents, and leave independently. Add 2v2 and a build-testing mode after the five builds have fair 1v1 matchups.

### Shared work and downtime

At Cypress Rise show **8 / 10 logs** and preview the deck before confirming a two-log pledge. Atomically debit logs, record the donor and finish the deck once. If another player completes it first, refresh without charging. Only builders place pieces on approved plots. Validate collision, protected paths and project revision. A stale placement gets a new preview. Keep owner-approved undo with an audit log and no double refunds.

Give fishing personal catch rolls and contested trees one shared depletion timer with credit for active helpers. Cooking can produce a shared meal at camp with one serving per player and a visible buff timer. Keep personal storage private. Use one shared weather clock. Let a rest vote skip time only when every affected active player accepts and no fight is live.

## How to build it in this project

**Keep Three.js.** The largest change is separating game rules from the local camera, frame loop and browser save. A dedicated, long-running Node process can host many independent room simulations as load allows. Start with one region, one server process and a durable database. Keep the static game client. Use a separate versioned WebSocket route for Mudtopia. A player can lead the party without their connection deciding what a hit, item or quest is worth.

### Current code and proposed boundaries

| Current source | Work for online mode |
|---|---|
| [main.js](main.js), [menu.js](menu.js), [ui.js](ui.js) | One active save and browser persistence drive the current loop. Keep that path intact. Select solo or online at boot. Put online commands, local presentation and received state behind a session interface. Menus stop local input. Hit-stop, camera shake and training overlays only affect the viewer. A hidden tab sends neutral input and takes a fresh snapshot on return. |
| [calendar.js](calendar.js), [world.js](world.js), [terrain-grid.js](terrain-grid.js), [terrain-ready.js](terrain-ready.js), [parkour.js](parkour.js) | Preserve 40 seconds per game hour and the 16-minute day. Share a clock origin and weather seed. Extract a versioned collision grid and static collider list independent of Three.js. Compare authoritative heights against rendered ground at cliff edges, water, vault entrances and landing sites. |
| [flight.js](flight.js), [aerial.js](aerial.js), [hero.js](hero.js), [hero-motion.js](hero-motion.js), [dragon.js](dragon.js), [dragon-companion.js](dragon-companion.js) | Run the same movement rules for server validation and local prediction. Reuse the existing flight ceiling, acceleration and steering. Separate remote renderers from input, companion AI and local sounds. Replicate a mount ID, pose state, root transform, velocity, cast timing and wing phase. Never transmit a skeleton every frame. |
| [realm.js](realm.js), [ecology.js](ecology.js), [encounters.js](encounters.js), [combat.js](combat.js), [fighting.js](fighting.js), [battlecraft.js](battlecraft.js), [art-pairs.js](art-pairs.js) | Move enemy state out of scene objects. Give players, monsters, projectiles, casts and encounters stable IDs. Share pure damage and cooldown rules. Server owns aggro, hit tests, phases, per-target hit limits, RNG and effects. Keep [branch-motion.js](branch-motion.js) and [stylefx.js](stylefx.js) driven by confirmed events and locally predicted starts. |
| [depths.js](depths.js), [saga.js](saga.js), [chronicle.js](chronicle.js), [rewards.js](rewards.js) | Give overworld, vault, duel and spectator views explicit zone and instance IDs. Existing local vault visibility cannot enforce isolation. Split quest eligibility, shared objectives, personal decisions and reward grants. Reject stale zone messages on transfer. |
| [settlement.js](settlement.js), [cypress.js](cypress.js), [tidecourt.js](tidecourt.js), [boss-trials.js](boss-trials.js) | Shared building commands need plot ownership and revisions. Reuse arena visuals and test fixtures. Replace local trial opponents with independent player actors and separate PvP rules. Never let debug or training loadouts write to the online character. |
| [serve.js](serve.js), [tools/stage-dock.mjs](tools/stage-dock.mjs) | The local server and Dock endpoint both serve WebSocket rooms. Package new client and shared modules explicitly in Dock staging. Keep server code, credentials and tests out of that bundle. Verify standalone and embedded boots. Keep solo available if the multiplayer service is down. |

### Existing Dock work to reuse

The [Dock repository](https://github.com/NGBShpendDev/bored-of-the-deep) already contains good starting points. Inspect compatibility before depending on any live service.

- [ApeKart sockets](https://github.com/NGBShpendDev/bored-of-the-deep/blob/main/server/socket.js), [rooms](https://github.com/NGBShpendDev/bored-of-the-deep/blob/main/server/rooms.js), [lobby](https://github.com/NGBShpendDev/bored-of-the-deep/blob/main/server/lobby.js) and [room snapshots](https://github.com/NGBShpendDev/bored-of-the-deep/blob/main/server/room-state.js) demonstrate WebSocket upgrades, codes, reconnect, leadership and restoration. Reuse tested connection patterns with a separate protocol and state schema. A race ending is very different from a world surviving for months.
- [ApeKart client](https://github.com/NGBShpendDev/bored-of-the-deep/blob/main/apekart/online.js) and [protocol](https://github.com/NGBShpendDev/bored-of-the-deep/blob/main/apekart/protocol.js) provide examples for connection state and message boundaries. [Little Lives](https://github.com/NGBShpendDev/bored-of-the-deep/blob/main/little-lives/rooms.js) is useful for guest access and contributions. Review [Dock profile](https://github.com/NGBShpendDev/bored-of-the-deep/blob/main/api/dock-profile.js) for verified identity handoff. Prove guest recovery, compatibility and isolation before sharing authentication.
- New Mudtopia work includes terrain and mount validation, many simultaneous fights, durable characters and projects, independent story eligibility and a room that can outlive its creator. Keep other games’ routes, tables and deployment unchanged.

### Network and persistence design

| Direction | Examples | Handling |
|---|---|---|
| Client → server | Join or resume, numbered movement inputs, yaw, buttons, target ID, skill slot, ready, revive, pledge | Bind actor to the connection. Validate schema, time window, permissions, position, resources and cooldowns. Ignore duplicate or stale commands. Never accept a client’s final damage, position, XP or loot. |
| Server → client | World snapshot, actor updates, last processed input, boss windup, cast confirmation, damage, role and zone changes | Stamp simulation tick, connection epoch and zone. Send complete state at join, on version mismatch recovery where compatible, and after a gap. Coalesce obsolete transforms before enqueueing. If a slow socket falls behind, resync instead of replaying a long queue. |
| Durable outcomes | Inventory changes, project completion, first clear, story advance, duel return | Use a unique operation ID and transaction. Acknowledge after commit. Replay missed receipts by cursor. Visual effects can expire without losing the corresponding item. |

**Starting targets to measure** — Fixed 30 Hz simulation with 15–20 Hz nearby snapshots. Predict your own walk, dodge and flight immediately, then replay unacknowledged input after correction. Smooth small errors and snap only for invalid positions or transitions. Render remote actors roughly 80–120 ms behind the shared clock, adjusting for jitter. Extrapolate only briefly, then ease to a hold. Broadcast boss windups with future impact ticks so players see the same dodge opportunity. Trial a bounded 100 ms position history for duel hit checks. Never rewind through walls, zone changes, death or a later authoritative invulnerability state. Record disputed hits.

**Keep ten dragons affordable** — Prioritize nearby riders, relevant enemies and incoming hazards. Distant friends need low-rate map positions. Other vaults need roster updates only. Pool animation mixers, share mesh and texture data, reduce remote skeletal update rates with distance and cap lights, shadows, trails and particles. Preserve enemy tells and team rescue markers before decorative effects, including in `?low=1`. Do not construct nine full copies of the local controller.

**Sizing example** — Nine visible peers × 80 bytes per combined rider/mount update × 20 updates/s is 14.4 kB/s per client, or 144 kB/s outbound per full room. That is about 0.52 GB per occupied hour for peer motion alone. Enemies, events, overhead, asset delivery, joins and retries are extra. Measure bytes, CPU and memory at peak before selecting capacity. Monthly running cost depends on occupied room-hours, peak simultaneous worlds, database, backups and asset traffic. No hosting quote or credit purchase is implied.

**Storage** — Start with PostgreSQL or the existing equivalent if compatible. Use worlds, memberships, invites, world characters, inventory, encounter participants, claims, projects, contributions and checkpoint records. One simulation writer per world holds a renewable lease with an increasing epoch. Reject writes from a stale process. Commit valuable changes immediately. Checkpoint position, clock and respawn timers periodically and at sleep. On crash recover at the last safe point. Cancel incomplete arena attempts and restore their return states. Do not silently repeat grants.

**Three cases that must survive retries**

1. Two guests try for the tenth seat. Atomically count active seats plus reservations, claim one slot, consume only the successful invite and tell the other guest to retry. A reconnect reclaims its own reservation.
2. Eira dies while a player reconnects. Persist the result and eligible recipients together. Unique keys by character, encounter and reward prevent repeat payouts. First-time relics also use a permanent character/relic key across attempts. A repeated request returns the original receipt.
3. Two people pledge the final logs. Check project revision, remaining need and inventory in the same transaction. Only the winner is charged. The other client sees the completed deck. No invisible partial spend.

## Delivery and validation

These are planning ranges in **engineer-weeks**, assuming familiarity with this codebase, reuse of current art, one initial region, an available identity service and part-time design/QA support. They are not measured velocity, a dollar quote or a commitment to full campaign parity.

| Stage | Effort | Playable result and decision gate |
|---|---:|---|
| 1 · Two browsers | 2–3 | Local dedicated room, create and join by code, two independent characters, movement, formation flight, one shared enemy, one reward and resume. Use test identities. Disconnect the creator while the other flies. Fix jitter, terrain disagreement and duplicate grants before adding content. |
| 2 · Five friends | 4–7 | Durable membership, invitation lifecycle, safe arrivals, group HUD and pings. Drowned Choir, Eira, rescues, personal quest credit, one team reaction, guest promotion and rejoin. Prove two parties can split without pausing the world. |
| 3 · Ten-seat beta features | 5–8 | Ten riders and remote effects budgets, Hollow Sun mixed-level run, one Cypress project, 1v1 Tidecourt, permissions, moderation and accessibility. Test duels while a different group fights a boss. |
| 4 · Beta hardening | 4–7 | Profile low and normal settings, tune five builds, regional latency tests, crash recovery, backup restore, compatibility and save migration tests, telemetry, access controls and controlled rollout. |
| **Total** | **15–25** | **Focused private beta.** With two experienced engineers dividing simulation/backend and client/gameplay, allow roughly 10–16 calendar weeks including integration and feedback. Re-estimate after stage 1. |

If time is tight, keep the five-player expedition, invitations, flight, reconnects and personal rewards. Defer the second boss, full construction and spectator polish before cutting save integrity or combat responsiveness. Later work includes the remaining campaign and skill interactions, sea and land mount parity, 2v2, broader settlements, world transfer and additional regions. Unsupported activities should clearly say “Solo only” before interaction.

### Playtest gates

| Test | Proposed pass condition |
|---|---|
| Boot and invitations | Clean Chrome profiles at 1, 2, 5, 10 and an eleventh join. One-use, expired, revoked and full-room cases behave correctly. Warm invite acceptance to control under 10 seconds at p95 on agreed hardware and connection. Track cold art downloads separately. |
| Movement and connection | Exercise 30, 100 and 180 ms round-trip, jitter, 1–3% packet loss and a 10-second outage. At 100 ms aim for p95 local correction below 0.5 m on foot and 1.5 m in flight, excluding teleports. At 180 ms preserve correctness and signal a weak connection. Test seat expiry both sides of 90 seconds. |
| Rendering and server | Ten dragons taking off, crossing the camera and diving into a spell-heavy encounter. Aim for p95 frame time under 33.3 ms on the chosen low device and 16.7 ms on the target desktop. Compare against solo first. Server p95 simulation step under 20 ms at 30 Hz. Log draw calls, GPU memory, queue size and bytes per client. |
| Combat and progression | Extend [the Chrome boss harness](test/build-bosses.mjs) with independent browser contexts and server assertions. Run each of five builds solo and in mixed parties. Track clear time, rescues, damage, mitigation and missed telegraphs. Compare all ten distinct 1v1 build pairings, swap sides and latency. No cross-zone hit, skipped story gate or duplicate grant. |
| Recovery | Test host departure, hidden tab, menu open, airborne drop, disconnect during revive or duel, duplicate tab and process kill just after a grant. Reopen the world after sleep. Exactly one actor, correct result and no offline save differences. |
| Endurance | Run a two-hour ten-client session with repeated joins and zone switches. Load clients exercise simulation. Use real devices for GPU and feel tests. Require stable memory after warm-up, no stuck sessions or unbounded queues, and a successful isolated restore. |

**Prototype checkpoint** — Two independent Chrome contexts met at Lantern Mire, defeated the Bellguard, received one win apiece, flew together, reconnected and landed. The next gate is real-device latency and server-load measurement, followed by authoritative movement, character persistence and a five-player expedition.
