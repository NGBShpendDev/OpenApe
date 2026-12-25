# Mudtopia inventory

Open **I** for the travel pack, equipped bags, River bank and loot. **Shift U** opens nearby loot directly. **U** keeps the armory preview and equipment controls. **Shift I** still decorates the house.

## Mudmarks

Mudmarks are gold coins minted for the Mudwater Crown. The current balance appears on the provisions bar and the pack header. Select it in the pack or open **I → Wallet** for the last 16 transactions. Existing saves keep their balance. Earnings and spending totals start when the wallet is introduced.

| Source | Mudmarks |
| --- | ---: |
| Ordinary monster | 6 |
| Elite or dungeon enemy | 14 |
| Signature guardian or boss | 60 plus 10–20 on the corpse |
| Vault chest | 25–50 |
| The Mudwater Crown | 120 |
| The Bellfounder, A Choir Under Ice or The Last Lantern | 70 each |
| The Hollow Sun | 150 plus the chest table reward |

Kills pay immediately. Take bonus coins with **Shift U**, even when all slots are full. Quest payments are tracked separately from item claims so returning heroes can receive their first coin award once. Trials, contracts, errands, races and sales also record transactions.

Select a stack and choose **1**, **−**, **+** or **Max** before depositing, withdrawing, or selling. The quantity defaults to the whole stack. Confirm a sale or cancel without losing anything. **Sell junk** excludes bound items and banked stock. The guild can recover the last eight gear sales. Materials and junk have no buyback.

**Sort** combines compatible stacks within each container. Filters only change the view. The bank displays 28 slots at a time. Gear can be equipped directly from a carried stack or compared in the armory.

## Player rules

- A new hero wears Mirekeeper and Wayfarer. All 28 pack slots and both bag sockets start empty. The armory shows uncollected designs so players can compare them before earning them.
- A bag can be bought in Bags or earned at levels 2, 4 and 8. Select the container in the pack and fit it to either socket. Smaller replacements must accommodate every remaining item. Remove a bag only after emptying it.
- Matching partial stacks fill first. New stacks prefer a matching specialty bag, then the pack, then general bags. A narrow herb filter takes priority over a material filter. Bound stacks stay separate. Carried resources include fitted bags. Banked resources do not count toward crafting or feeding.
- The 112-slot bank is available from the pack anywhere. Deposit, withdraw and bulk material deposit leave any excess at its source. Banked equipment retains its forge rank and binding.
- The existing gear pickup effect still collects gear. Duplicate designs reinforce the same item up to +3, then yield a ward. Failed pickups remain claimable in Loot. Gear acquired through the armory uses the existing hero art sockets. Wayfarer and other outfits occupy the legs slot, preserving the independent chest armor. A buckler grants 5% guard and has no separate character mesh.
- A nearby chest or corpse stays until emptied. Additional ground loot and overflow from gathering expire after 120 seconds of wall time. The owner has a 15-second priority window. Nearby loot covers 12 metres. The local game uses one player identity. Other actor IDs exercise the same check for tests. There is no network or player-to-player trading service.
- Level and quest rewards are reconciled when the game saves, including the initial save. An earned reward that cannot fit stays in Loot. The first trip into each outer territory grants supplies. Vault rewards appear at the opened font.

## Adding content

### Item

Add a row to the stock array in items.js. The helper supplies a complete requirements object, defaults to an unbound common item and derives stackability from max_stack. The tag routes this example into the herb sack. Supply a use handler in equipment.js and a Pack control for a new consumable effect. New rendered armor designs also need the usual armory catalog and art entries.

```js
template('moonleaf','Moonleaf','material','A silver leaf from Frostveil.',{
  rarity:'rare', max_stack:25, base_value:9, tag:'herb',
  bind_rule:'bind_on_pickup',
  requirements:{
    min_level:4,
    required_skill_levels:{foraging:2},
    required_quest_ids:['crown'],
    discovered_region_ids:['ice']
  }
})
```

Requirements restrict use and equipment. Put conditions on a loot row to restrict acquisition. Equipment gates for existing art are in the gates map. Equipping checks the intended slot, including the second ring socket. Two-handed swaps stage all moves before binding or changing equipment.

### Loot table

Add a property to tables in rewards.js. Guaranteed entries run once. Each roll makes one draw with replacement from the eligible pool. Below level 4 this example always rolls a scale. From level 4, each roll has a 3 in 4 chance of a scale and a 1 in 4 chance of a tonic. Both quantity endpoints are inclusive. A null id is an explicit miss.

```js
winterCache:{
  guaranteed:[{id:'moonleaf',min:1,max:3}],
  rolls:2,
  pool:[
    {id:'scale',weight:3},
    {id:'tonic',weight:1,when:{min_level:4}}
  ]
}
```

Pass a seeded random function as the third argument of rollTable for deterministic tests. The field table uses the existing regional, veteran and fine selection groups. Other tables reference item IDs directly.

### Quest, discovery and chest

Replace or add the corresponding entries in the rewards map in rewards.js. For example, these mappings would use winterCache for the Frostveil story completion and separately for discovering Frostveil.

```js
quest:{crown:'crown',ash:'builder',ice:'winterCache',wild:'botanist',night:'chest'},
region:{ash:'trail',ice:'winterCache',wild:'trail',night:'trail'}
```

The quest resolver reads the crown flag and the four story bits. Add a resolver entry when introducing a new quest flag. For a new exploration site, call the following from its successful interaction and save afterward. Keep the source key stable across visits.

```js
skills.equipment.rewards.once('watchtower:north','winterCache',site)
```

Here site supplies x and z. Omitting it awards the contents directly, retaining overflow for later collection.

## Save compatibility and development

The inventory subtree stores slots, the next instance number, fitted bags, equipped pieces, the bank, world loot and one-time claim history. The existing gear and equipment.owned fields remain projections for legacy screens. Supply properties are enumerable accessors over carried items. Existing saves import quantities and gear once. Previously worn items from saves that predate collection tracking keep their legacy eligibility. The game continues using its existing save key and backup.

On localhost or 127.0.0.1 only, load the game with `?devInventory=1`, enter a disposable character and call `window.grantItem('sack')` or `window.grantItem('herbs',55)`. This command writes to the selected save. Ordinary launches never install it.

Run `node --test` for the unit suite. For browser integration start `node serve.js` and run `node test/pack.mjs` with puppeteer-core available. PUPPETEER_CORE, PORT and CHROME_PATH override the local defaults. Browser tests create temporary profiles.

## Coin and art sources

Use the signed transaction helper in wallet.js for new purchases and rewards. The save keeps its original numeric gold field. A positive amount earns Mudmarks and a negative amount spends them. A rejected change leaves the balance and history intact. Use a stable claim key for one-time rewards. A loot table can grant coins with an entry like `{id:'mudmarks',min:5,max:12}`.

The Blender source in blender/mudmarks.py rebuilds the transparent UI portraits under art/hud. Run Blender in background mode with an empty startup file and the script path. Only WebP portraits load in the client.

## Files in this refactor

| File | Responsibility |
| --- | --- |
| wallet.js | Transaction validation, running totals, balance, quest rates and history |
| boss-trials.js, chronicle.js, reed-runners.js, port-story.js | Recorded earnings and purchases from world activities |
| saga.js | Quest payout previews |
| blender/mudmarks.py, art/hud/*.webp | Reproducible coin, travel gear, treasury and supply artwork |
| test/mudmarks.test.js | Payments, bank transfers, junk sales, history and replay protection |
| items.js | Immutable template construction, equipment slot mapping, requirements and binding rules |
| inventory.js | Instances, stack routing, transfers, bag replacement, gear swaps and supply compatibility |
| rewards.js | Weighted tables, eligibility, one-time claims, ground ownership, timers and area pickup |
| equipment.js | Legacy migration, gear ownership, validation, reinforcement, commerce, consumption and presets |
| main.js | Character defaults, guarded developer command, reward reconciliation, gathering, discovery and keyboard controls |
| loot.js | World markers, kill rewards, nearby prompt and recovery of full-pack drops |
| vault-story.js | One-time loot chest at each claimed vault relic |
| armory.js | Requirement feedback and rejected equipment swap messages |
| market.js | Identifies gear in the bank and prevents duplicate purchases |
| hud.js | Existing travel pack integration, totals and navigation |
| pack.js | Slot inspection, two bag sockets, banking, item actions and loot controls |
| pack.css | Four-column grid, rarity frames, responsive details and world loot prompt |
| index.html | Loads the pack stylesheet |
| ui.js | Field guide shortcuts |
| autoplay.js | Earns food for the Lantern Owl from fishing and cooking |
| test/e2e.mjs | Earns the extra meals in the existing full playthrough |
| test/inventory.test.js | Unit and integration coverage for slot, gate, migration, loot and progression rules |
| test/pack.mjs | Browser coverage for the live pack controls, reload and narrow-screen layout |
| INVENTORY.md | Player rules, content examples and file map |

