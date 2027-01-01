# DragonBorne

A top-down 2D RPG built with Phaser 4 — wake up in a forest, find your way to a village, and
the quests and storylines you uncover depend on the class of character you create.

> **Short pitch:** You create a character, pick a class, and wake on a cold fire ring at the
> edge of the Thornwood with a stranger watching. From there you explore a top-down world in
> real time, cross into the village of Emberhold, and take work from its three residents. The
> quests available to you differ based on your class — class is a core pillar of the game,
> not a cosmetic choice.

## Tech stack

- **Phaser 4** — WebGL-rendered 2D game engine (not Phaser 3)
- **TypeScript** — all source code
- **Vite** — build tooling / dev server
- **Vitest** — unit tests for the pure game logic
- **localStorage** — persistence (no backend)

## How to run locally

```sh
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`) in a browser. `npm test` runs
the Vitest suite.

## How to test the vertical slice

1. On first load you're asked to create a character: type a name and pick a class
   (Warrior / Rogue / Mage / Cleric / Ranger / Bard). The character is saved to localStorage.
2. You wake in **the Thornwood** on a fire ring, and a one-time intro card sets the scene.
   Move with **WASD** or **arrow keys** — trees, rocks, and water all block you. Hold
   **Shift** while moving to sprint. Movement eases in and out instead of snapping on and
   off, diagonals cover the same ground as straight lines, and your facing stays stable
    when you let go. Open panels stop you cleanly with no leftover drift. The Crystal Cave
    uses a slightly slower profile; leading an NPC switches to a gentler escort profile and
    a softer camera follow.
3. The HUD world strip shows the current area, clock, and weather, and the objective card
   carries the waypoint (`Emberhold: east, 42 tiles`); walk east along the dirt track toward
   the purple portal.
4. Step onto the portal and press **E** to travel to **Emberhold** — you arrive at the west
   gate. The waypoint disappears here, because you have arrived.
5. Walk up to a gold NPC marker — a keycapped **E** action prompt appears above the hotbar —
   and press **E**. Maerwyn the
   Archivist and Odile the Host each greet you and offer their own quests, filtered to
   **your class**. Brennan the Smith opens his smithy instead (see the smithy step below) —
    his quests live behind its **Ask about work** button. A Warrior sees different work from
    a Mage; create a second character to compare. The Stranger in the forest gives each
    class its own first errand: for a Warrior, *The Road to Emberhold* pays **100 XP**,
    a **Worn Dagger**, and **Heath Herb ×3**, enough to reach level 2 and equip a first weapon.
6. Press **Complete (stub)** on a quest to mark it complete: it pays the quest's item
   rewards into your hotbar and pack, awards its **XP** (a toast confirms both), and the
   completed state persists. Payouts are **all-or-nothing**: if the whole reward will not
   fit, the button stays disabled with `Need room for ...`, and no completion, XP, standing
   or item is spent. Enough XP raises your level, which grants class-specific stat gains and
   announces itself with a level-up toast. Quests with unmet stat requirements are listed
   but locked — bonuses from equipped gear **and your level** count toward them. Press **J** at any time to open the **Field Journal** on its **Journal** tab: every quest
   your class can see, grouped into **Available**, **Locked**, and **Completed**, each
   showing who offers it and any unmet stat requirements. Press **J** again, **Esc**, or
   **Close** to dismiss it; movement and torch burn pause while it is open. Click **Track** on any
   non-completed quest to pin it: the HUD objective card shows the title, detail (marked
   `(locked)` while stats are short), and compass line, and the pin persists in
   `dragonborne.quests.tracked`. The compass reads `Maerwyn: north, 21 tiles` in the same
   area (using a walking follower's live position), or `Sella → The Amber Plains: east, 8
   tiles` toward the next portal when the giver is elsewhere. Click **Untrack** or finish
   the quest to clear the card.
7. Your **hotbar** runs along the bottom of the screen; press **1**–**9** to select a slot
   when no menu is open and the HUD names the selected item. Press **I** to open the
   **Field Journal** on its **Pack** tab. The Pack tab is the movement surface — it holds
   the same 9-slot hotbar row plus the 27 pack slots, an inspector, and gear slots:
   - **Left click** a stack to pick it up whole; left click again to drop it. Dropping onto
     the same item tops the stack up to its limit, dropping onto a different item swaps the
     two, and anything that will not fit stays in your hand.
   - **Right click** picks up half a stack (rounded up); while carrying, right click drops a
     single unit at a time.
   - **Drag & drop** works as well: drag a stack from any pack or hotbar slot onto another
     slot, or drag a piece of gear onto a slot to equip it and drag it back out again.
   - **Click a gear slot** to equip the item you are carrying (if it belongs there) or, with
     an empty hand, to take the worn item off.
   - The stack in hand follows the pointer. Closing the codex (**I** again, **Esc**,
     **Close**, or switching tabs) returns it to your pack, hotbar, or its own empty gear
     slot — and a reload parks it in the pack, so an item is never lost.
   - **Hover any filled slot** (pack, tab hotbar row, gear slot, or the bottom hotbar) to
     see its tooltip: name, category and equip slot, the flavour description, its stat
     bonuses, and the stack size. Hover or select a slot inside the Pack tab to pin the same
     details in its journal inspector. Empty slots show nothing.
8. Supplies live in **chests**, not loose on the ground. Stand next to a chest and press
   **E** to take everything inside at once (each item toasts as it arrives); a one-time flag
   remembers opened chests across reloads. If your pack cannot hold the whole haul the chest
   stays shut and nothing is consumed. The village houses are enterable — the **Cottage**
   (south-west), **Warehouse** (south-east), **Keep** (north-centre), and **The Hall** off
    the longhouse each have a floor, walls, a door, and a chest. Step onto a door tile and
    press **E** to go inside, then press **E** at the door again to leave. The Crystal Cave
    also hides **seven seeded dungeon chests** (`cave-vault-1` … `cave-vault-7`) in its
    outer and deeper chambers; deeper chests draw from richer loot tables (still no iron
    ore outside the village). Each vault opens once, remembers its `chest:cave:*` flag,
    and toasts `Dungeon chest opened · N items` when you take the haul.
9. The Thornwood is **generated from a seed kept in your save**: randomised tree groves
   scatter across the interior, and the open ground between them is verified walkable by
   your two-tile-wide body — only the world border and standing trees block you, so you can
   loop the whole map. A save's forest is always the same (chop flags stay valid); a new
   save grows a different one. Dozens of choppable **tree trunks** ring the grove edges,
   with tall-grass fringes hugging them. The **Woodcutter's Axe** sits in the logging-camp
   chest east of the fire ring; open it, then select the axe in the hotbar (**1**–**9**).
   Stand next to a trunk and press **E** three times: the trunk falls to a stump and drops
   wood logs into your pack (hotbar first). Without the axe selected the action prompt
   reads "Need an axe", and if your pack is full the tree holds at one hit rather than losing
   the wood. Felled trees stay stumps across reloads.
10. Take the wood to **Hollis the Trader** in the Emberhold market (south of the main road).
    Press **E** to open the journal-styled trade ledger, which shows your gold and how many
    logs you carry. **Sell 1**, **Sell 10**, or **Sell All** pays 4 gold per log, instantly.
    The ledger also has a **Buy** tab: **Oak Saplings** cost 12 gold each (**×1** / **×10**,
    disabled while you cannot afford them) — three logs ≈ twelve gold, so the loop is
    near-neutral with no infinite-gold trick. Gold is shown on the HUD gold chip and persists
    in `dragonborne.wallet`.
11. **Replant:** select the sapling in the hotbar, stand next to a stump, and press **E**.
    One sapling is consumed, the trunk comes back, and the stump no longer reappears on
    reload — so the loop closes: chop → sell wood → buy a sapling → replant → chop again.
    The action prompt reads "Need a sapling" when the wrong item is selected or you carry none.
12. **Brennan's smithy:** press **E** at Brennan in the Emberhold market to open his
    journal-styled shop ledger. Eleven wares are listed, each priced in **gold AND
    materials** — iron-tier goods cost gold + iron ore (from village chests and cave veins),
    while the Iron Sword and Ember Staff cost gold + steel ingots. **Buy** is disabled until
    you can cover the whole price; a failed purchase toasts exactly what you are short of
    (e.g. "Need 2 more Steel Ingot").     Steel is deliberately scarce: village and cave
    chests, steel veins in the Crystal Cave, **+2 Steel Ingot** on each of Brennan's three
    class-filtered quests, **Forge work** smelting, and **Forge crafting**. Smelting trades
    3 Iron Ore + 6 gold for 1 Steel Ingot from the data table in
    `src/economy/smelting.ts`; it stays disabled until ore, gold and pack room are all there,
    and a failed batch never consumes your ore. **Ask about work** opens his quest list on
    top of the shop; closing it returns you to the wares. Walk away and the shop closes.

13. **The Crystal Cave:** buy Brennan's **Miner's Pickaxe** (25 gold + 3 Iron Ore — iron
    comes from village chests and cave veins, so you can afford one before you ever see a
    cave), select it in the hotbar, then follow the Thornwood's main path east to the
    portal and press **E** to enter a third area, **the Crystal Cave** — 96 × 64 tiles and
    dark. A one-time intro card sets the scene and the HUD waypoint points back at the
    forest. The walls here are iron ore and steel veins, and they block your way. Stand
    next to one and press **E**: iron takes three swings for **+2 Iron Ore**, steel takes
    four for **+1 Steel Ingot** (a toast counts the swings down; the final swing is refused
    while your pack cannot hold the whole yield, so ore is never lost). Without the pickaxe
    selected the action prompt reads "Need a pickaxe". Mined nodes become walkable pockets
    **permanently** — they survive reloads and never grow back, and the vein's
    swings-hits-yield balance is plain data in `src/world/ore.ts`.
14. **Light in the dark:** a **Pitch Torch** carried anywhere in the pack or hotbar lights
    itself while you are in the cave and burns for about **90 seconds**. The darkness is
    near-total outside your light. It keeps burning while you move or mine; opening the
    codex, a shop, or the intro card pauses the burn. Select the torch in the hotbar for a
    wider radius. The
    HUD status chips show `Torch 1:12` while one is burning, and `Torch none` once you have none.
    When the fuel runs out the spent torch is consumed; another torch in the pack relights
    automatically, and a fresh pickup lights from full. A warning toasts at about ten
    seconds left. Fuel persists in `dragonborne.torch`, so leaving and re-entering the cave
    resumes the same burn.
15. **Reload** the page: you come back in the area and at the coordinates you left, and the
    intro card does not reappear. Felled trees, mined veins, gold, torch fuel, and
    everything else survive. Walk back west through the village portal to return to the
    Thornwood.
16. To start over, clear the site's localStorage from DevTools. `clearCharacter` /
    `localStorage.removeItem('dragonborne.character')` sends you back to character creation;
    `clearProgress` / `localStorage.removeItem('dragonborne.progress')` drops only your
    area, position, and intro-card flags, so the next load drops you back on the fire ring
    in the Thornwood with the intro card showing again.     `localStorage.removeItem('dragonborne.inventory')`,
    `localStorage.removeItem('dragonborne.wallet')`, `localStorage.removeItem('dragonborne.torch')`,
    `localStorage.removeItem('dragonborne.clock')`,
    `localStorage.removeItem('dragonborne.reputation')`,
    `localStorage.removeItem('dragonborne.progression')`,
    `localStorage.removeItem('dragonborne.quests.completed')`,
    `localStorage.removeItem('dragonborne.quests.tracked')`, `localStorage.removeItem('dragonborne.crafting')`,
    and `localStorage.removeItem('dragonborne.escort')` reset your gear, gold, torch
    fuel, clock/weather, faction standing, XP/level, quest progress, the pinned quest, craft
    history, and any active escort. Creating a new character also resets XP, completed quests,
    the pin, escort state, craft history, and seen onboarding tips automatically. To reset
    only the UI, remove `dragonborne.hud`; it restores the default HUD layout without touching
    any game save. Clearing all of them is a full restart.
17. **Reputation loop:** press **F** for the **Standing** tab of the Field Journal: five cards
    start at Neutral, and the HUD standing chip reads `Neutral` until one faction pulls ahead.
    Complete *The Road to Emberhold* for **Emberhold +5** (a toast confirms the change), then
    check the tab and the HUD again. Standing changes Hollis's and Brennan's **gold** prices —
    friendly buys cheaper and sells better, hostile is the reverse, and smith materials never
    move. The three follow-up quests (*The Forge Oath* from Brennan, *Wardens' Patrol* from the
    Stranger, *The Archivist's Request* from Maerwyn) read as **Locked** until their faction
    reaches Friendly (20); the popup, codex Journal, and NPC greetings reflect the change.
    Standing survives reloads and portals under `dragonborne.reputation`; a new character
    starts Neutral again.
18. **Escort walkthrough:** create a Mage, Cleric, or Bard and wait until Maerwyn is on duty
    (09:00–17:00), or a Warrior, Ranger, or Rogue for Odile (16:00–02:00). Press **E** at her
    in Emberhold and choose **Ask to follow** on *Escort the Archivist* or *Road to the Plains*.
    The HUD gains `Escorting Maerwyn → The Archive (1/3)` (or Odile and `The Gate (1/2)`), and
    she walks behind you. Visit the stops in order — Maerwyn: the archive in the village, the
    crossing in the Thornwood, then the ridge in the plains; Odile: the village gate, then the
    plains waystone. Each arrival toasts and advances the counter in the HUD, popup, and
    journal. Reach the next area through its portal (the village's west road to the forest and
    the forest's east road to the plains for Maerwyn; the village's south road straight to the
    plains for Odile). If you sprint ahead, wait at the portal: leaving the follower behind
    toasts `Wait for Maerwyn before using the portal` and refuses the crossing; once she is
    close, she comes through with you. Reload mid-route and her area, position, and stop index
    return from `dragonborne.escort`. At the final stop, talk to her again: **Complete (stub)**
    is now enabled and pays the XP, item, and standing rewards once, then clears the HUD line.
    Only one companion can be led at a time, and the follower has no pathfinding — if she
    snags on scenery, walk back around it and let her catch up. Sella at the plains crossroads
    offers *The Plains Waystone* to every class.

19. **Crafting:** press **C** anywhere to open the Field Journal on its **Crafting** tab for
    **hand crafting** �?" 1 Wood Log makes 4 Oak Planks,
    2 Oak Planks make 4 Wooden Sticks, and the chain continues into a torch, tools, leather gear and
    early weapons. Rows are grouped into Materials, Tools, Weapons, and Armour, and show
    cost chips (teal owned, rust short), how many of that recipe you have crafted, and its
    first-craft XP; **Craft** makes one and **All** makes the largest batch that fits. A batch
    is all-or-nothing: insufficient materials, a locked station, or a full pack leaves
    everything untouched and the reason is shown on the row. Walk east along Emberhold's main
    road to the **workbench** and press **E** to open the same tab with workbench recipes
    available; away from a workbench those rows stay visible with a `Requires a workbench`
    reason. Brennan's smithy adds a **Forge crafting** section for iron and steel gear; it
    uses the forge he is standing at. The HUD can show a craft-count chip (`Crafted n/15`),
    first-craft XP feeds the normal level curve, and craft counts persist in the versioned
    `dragonborne.crafting` store (a new character clears it).

    | Recipe | Station | Cost | Output | First-craft XP |
    | --- | --- | --- | --- | --- |
    | Oak Planks | Hand | 1 Wood Log | 4 Oak Planks | 5 |
    | Wooden Stick | Hand | 2 Oak Planks | 4 Wooden Sticks | 5 |
    | Pitch Torch | Hand | 1 Wooden Stick + 1 Oak Kindling | 1 Pitch Torch | 10 |
    | Woodcutter's Axe | Workbench | 3 Wooden Stick + 2 Oak Planks + 2 Iron Ore | 1 Woodcutter's Axe | 20 |
    | Miner's Pickaxe | Workbench | 3 Wooden Stick + 2 Oak Planks + 2 Iron Ore | 1 Miner's Pickaxe | 20 |
    | Short Bow | Workbench | 4 Wooden Stick + 2 Coil of Rope | 1 Short Bow | 20 |
    | Leather Cap | Workbench | 3 Rough Hides + 1 Wooden Stick | 1 Leather Cap | 15 |
    | Travel Boots | Workbench | 4 Rough Hides + 2 Wooden Stick | 1 Travel Boots | 15 |
    | Ranger's Jerkin | Workbench | 4 Rough Hides + 2 Oak Planks + 2 Coil of Rope | 1 Ranger's Jerkin | 30 |
    | Iron Helm | Forge | 2 Steel Ingot + 1 Rough Hides | 1 Iron Helm | 30 |
    | Iron Greaves | Forge | 2 Steel Ingot | 1 Iron Greaves | 30 |
    | Scale Cuirass | Forge | 3 Steel Ingot + 2 Rough Hides | 1 Scale Cuirass | 40 |
    | Iron Sword | Forge | 2 Steel Ingot + 1 Wooden Stick | 1 Iron Sword | 35 |
    | Flanged Mace | Forge | 3 Steel Ingot + 2 Wooden Stick | 1 Flanged Mace | 40 |
    | Ember Staff | Forge | 2 Steel Ingot + 1 Emberglass + 1 Wooden Stick | 1 Ember Staff | 50 |

## Day/night, weather, and NPC schedules

- **The clock:** one real second is one game minute, so a full day takes 24 real
  minutes. A new character starts on **Day 1, 08:00**. The HUD world strip shows
  `Day 2 · 21:14 · night` and `Weather: rain` beside the area name. Phases are `dawn`
  (05:00–06:59), `day` (07:00–17:59), `dusk` (18:00–20:59), and `night` (21:00–04:59).
- **Time pauses whenever a blocking overlay is open** — the Field Journal (any
  tab), trade panel, smithy, quest popup, or intro card — and resumes when it
  closes. The non-blocking onboarding hint never pauses play. Torch burn follows
  the same pause rule.
- **Ambient light:** the screen tints smoothly through the day and is visibly dark
  at night but never unplayable. The HUD sits above the tint, so it is never tinted.
  The Crystal Cave keeps its own darkness and shows no day/night tint.
- **Weather:** five kinds — `clear`, `overcast`, `rain`, `fog`, and `storm` — change
  every **2–6 game hours** (2–6 real minutes) from a saved seed. A fresh save always
  starts `clear`. Rain and storms draw falling streaks, fog washes the screen, and
  storms flash every 4–9 seconds. Weather is **hidden indoors and underground**; the
  cave HUD reads `Weather: underground`.
- **No gameplay effect:** weather is atmosphere only. It never touches stats, quests,
  combat (none exists yet), or the economy.
- **NPC schedules:** NPCs keep posted hours and hide when off duty. The Stranger in
  the Thornwood and Sella at the Amber Plains waystone are always present so the
  intro and waypoint can never be blocked. Brennan works 06:00–20:00, Maerwyn
  09:00–17:00, Odile 16:00–02:00, Hollis 07:00–19:00, Ilya the Forager 07:00–19:00,
  Kestrel the Scout 06:00–20:00, Renna the Herbalist 08:00–18:00, Torin the Carpenter
  07:00–17:00, and Pell the Courier 09:00–21:00. **The Night Watch** stands at the
  Emberhold gate from 20:00–05:00 and offers *Watch at the Gate* (all classes, one
  torch as pay). Off-duty NPCs cannot be interacted with; an open panel closes by the
  usual walk-away rules. While on duty, **every placed NPC** follows a **daily
  routine** from `src/npc/routes.ts`: Brennan checks the workbench and the Hall,
  Maerwyn reads in the Keep and browses the Store, Odile fetches supplies and visits
  the crossroads, Hollis calls on the Forge and the Warehouse, the Night Watch
  patrols the crossroads, west gate and inn yard, the Stranger and Ilya walk the
  Thornwood track, Sella visits both plains roads and Kestrel patrols the crossroads
  and south road, while Renna, Torin and Pell circulate between the cottages, the
  workbench, the Store, the Inn and the Hall. Ambient NPCs greet you without
  offering class-gated quests. Routes follow walkable paths through door links
  (`src/npc/path.ts`), are interpolated from the world clock (`src/npc/schedule.ts`),
  pause with the clock, stay at their posted tiles at shift start/end, hide and
  reveal correctly across room doors, and yield to an active escort. The compass
  tracks their live positions.
- **Persistence:** the clock and weather schedule live under their own versioned
  key, `dragonborne.clock`, separate from world progress. Creating a new character
  resets it to Day 1, 08:00, clear.

## HUD and Field Journal

The HUD is a compact, non-modal journal status card in the top-right, rendered by
`src/hudPanel.ts` from the pure models in `src/hud/`. It keeps only what is useful at a
glance: identity and XP, a world strip (area, clock, weather), one tracked-objective card
with its compass, contextual status chips (standing, escort, torch, craft count), five icon
quick actions, and the selected-hotbar label. The bottom hotbar stays at the bottom of the
screen, with a keycapped action prompt just above it when an interactable is in reach.

- **H**: collapse/expand the HUD. Collapsed, it becomes a small crest button.
- **G**: toggle the HUD settings tray. Settings are grouped into **Player**, **World**,
  **Objective**, and **Status**; they toggle individual widgets and compact mode. Compact
  mode keeps icons, values, and the objective title but hides detail lines.
- **Esc**: closes the HUD settings tray (blocking overlays own their own Escape handling).
- Preferences persist in `localStorage` under `dragonborne.hud` (version 1, same widget IDs).
- The HUD re-renders only when its snapshot or preferences change, so it does not flicker while
  you move.

One **Field Journal** replaces the old separate pack, crafting, journal, and reputation
panels. Open it with a shortcut; pressing the same shortcut while that tab is active closes
it, and pressing a different shortcut switches tabs without rebuilding the book.

| Key | Tab | Contents |
| --- | --- | --- |
| **P** | Character | Name, class, level/XP, effective stats, equipment |
| **I** | Pack | Hotbar, pack grid, gear slots, item inspector |
| **C** | Crafting | Hand and workbench recipes; forge stays at the smith |
| **J** | Journal | Available, Locked, and Completed quests; track/untrack |
| **F** | Standing | Faction tiers, standing values, and price effects |

Inside the journal, use native **Tab** / **Shift+Tab** to move between controls. Do not use
arrow keys or **1**–**5** to switch tabs: the game reserves them for movement and hotbar
selection, and hotbar digits are ignored while a modal is open. **Esc** closes the topmost
overlay and returns focus to where it was; the shared modal helper traps Tab focus and
supports Enter/Space on focused controls. Switching tabs or closing the journal safely parks
any item you are carrying in the Pack tab.

The HUD quick actions open the same tabs; trade and smith shops remain separate contextual
overlays opened with **E**. Transient toasts carry a tone and icon (gain, warning, level-up,
craft), area/room changes show a short non-blocking banner, and the action prompt hides
whenever a modal is open.

## Shops and dialogue surfaces

Press **E** at Hollis or Brennan to open a contextual shop overlay; shops are deliberately not
Field Journal tabs. Both use the same journal chrome: a seller crest and greeting, wallet and
standing chips, item cards in ledger rows, teal/rust cost-and-held chips, and an inline reason
when a row is unaffordable. Both close on walk-away or **Esc**, and both pause movement,
weather and torch burn while open.

- **Hollis's trade ledger:** **Buy** and **Sell** tabs show live item counts; each row has
  `×1` / `×10` buttons, with a disabled reason when you cannot cover the price or have nothing
  to sell. Free Traders standing changes his gold prices.
- **Brennan's smith ledger:** category chips (All, Weapons, Armour, Tools, Materials) filter
  the wares; rows show gold plus material costs and how many of each material you hold. The
  **Forge work** section smelts 3 Iron Ore + 6 gold → 1 Steel Ingot, and **Forge crafting**
  builds iron and steel gear with the same all-or-nothing rule as the codex Crafting tab.
  **Ask about work** layers his quest popup on top of the shop; closing the quests returns to
  the wares. Deep Forge standing changes gold prices but never material costs.
- **Other surfaces:** quest popups are single journal pages with requirement and reward chips,
  the area intro is a chapter card with one **Continue** button, and the non-blocking field
  note teaches controls in the bottom-left. Toasts sit in a polite live region and use a tone
  icon; area banners and the keycapped **E** action prompt are likewise transient and never
  steal focus.

## Accessibility and UI reset

- **Keyboard:** every interactive control is reachable with **Tab** / **Shift+Tab** and
  activates with **Enter** or **Space**, including inventory cells that are not native
  buttons. **Esc** closes only the topmost blocking overlay. The HUD stays non-modal: **H**
  collapses it and **G** toggles settings. The codex, shops, quest popup, and intro card mark
  themselves as labelled modal dialogs and trap focus while open; focus returns to the
  previous element on close. Re-rendered panels restore focus to the same widget.
- **Readability:** a visible gold focus ring follows keyboard focus, body text stays on
  parchment with sufficient contrast, icons carry accessible labels, progress uses a labelled
  progressbar, and toasts/banners/field notes announce through `aria-live="polite"`.
- **Motion:** short fades and slides are removed under `prefers-reduced-motion: reduce`; state
  changes still happen.
- **Reset UI only:** `localStorage.removeItem('dragonborne.hud')` restores the default HUD
  (expanded, normal spacing, default visible widgets). It does not touch character, progress,
  inventory, wallet, standing, quests, clock, or any other game save. This is a presentation
  reset only: there is no migration and no new localStorage key or schema for the Field
  Journal.

## Factions and reputation

- **Five factions:** Emberhold (the watch and the village law), Thornwood Wardens (the forest
  road), The Deep Forge (smiths and miners), The Archive (scholars and records), and Free
  Traders (merchants and caravans). The catalog and its descriptions are data in
  `src/factions/data.ts`; adding a faction is a data edit plus quest/NPC references.
- **Standing:** every character starts at **0 (Neutral)** with all five factions. Values are
  clamped to **−100 … +100** and change only when a quest is completed for the first time —
  there is no combat source, no repeatable grind, and no class starts aligned.
- **Tiers:** Hated (−100 … −50), Hostile (−49 … −20), Neutral (−19 … 19), Friendly
  (20 … 49), Honored (50 … 79), and Revered (80 … 100). The thresholds are pure data in
  `src/factions/tiers.ts`.
- **Quests:** a quest can award standing (`reputation`) and require standing
  (`requiresReputation`). Unmet standing reads as **Locked** in both the quest popup and the
  codex Journal tab, with a reason such as `The Deep Forge 20+ (4)`. The three follow-up lines —
  **The Forge Oath**, **Wardens' Patrol**, and **The Archivist's Request** — require Friendly
  standing with their faction and pay +5 back plus steel, rope, or emberglass.
- **Prices:** Free Traders standing changes Hollis's buy/sell prices; Deep Forge standing
  changes Brennan's **gold** prices. Friendly tiers buy cheaper and sell better, hostile tiers
  are worse, and neutral changes nothing. Smith materials are never discounted. Buys use
  `max(1, round(base × buy))` and sells use `max(0, round(base × sell))`.
- **UI:** press **F** for the Field Journal's **Standing** tab — five cards with tier,
  standing value/bar, description, and current price effect. The HUD status chips show your
  top faction's tier, quest completion toasts each standing change, and both shop headers
  show the relevant faction's tier and price note.
- **NPCs:** the smith, trader, archivist, and watch have tier-specific greetings; the Stranger
  and the Host are tagged with factions too. NPCs without a line for the current tier fall back
  to their base greeting.
- **Persistence:** standing lives under its own versioned key, `dragonborne.reputation`,
  separate from progress, inventory, gold, torch, clock, and quest saves. Reloads, portals, and
  scene restarts keep it; a missing or malformed save reads as all-neutral; creating a new
  character resets it.

## XP and leveling

- **Source:** only the first completion of a quest pays XP. Each quest declares its `xp`
  in `src/story/quests.ts` (60–150 XP); there is no combat or repeatable grind.
- **Curve:** cumulative thresholds are `50 × level × (level − 1)`, so level 2 needs 100 XP,
  level 3 needs 300, level 4 needs 600, and so on up to the level 10 guard. Level is derived
  from XP and never stored separately (`src/progression/logic.ts`).
- **Level gains:** each class declares `statGains` per level in `src/character/classes.ts`.
  Level 1 grants nothing; every level above it adds that class's gains to base stats before
  equipment bonuses are applied (e.g. a level 3 Warrior gets +4 strength, +2 agility).
- **UI:** the HUD identity card shows `Lv N · x/y XP` over an XP bar, the quest popup and
  codex Journal show each quest's XP reward, the codex Character tab shows current
  level/progress and effective stats, and toasts report XP and level ups. Stat-gated quests
  read level gains as part of your effective stats.
- **Persistence:** XP lives in its own versioned `dragonborne.progression` save. Reloads and
  portals keep it; creating a new character resets it along with completed quests and the
  pinned quest so every reward can be earned again.

## First-time onboarding

- **The basics, once:** the first time you enter each area, come within reach of each NPC,
  or stand beside a choppable tree, a small **Tutorial** card appears in the bottom-left.
  It explains the progression hooks for that moment �?" quests are the only XP source,
  levels raise class stats, gear and faction standing unlock more work �?" plus the verb you
  need (talk with **E**, select the axe, mine with the pickaxe).
- **Non-blocking:** the card never pauses movement, the clock, or the torch. It dismisses
  itself after about 11 seconds; the **×** button closes it early. Opening a blocking
  overlay closes it, and a second tip waits until the first is gone, so tips never stack.
  An area's intro card still shows first; its tutorial note follows once you dismiss the
  intro.
- **Once per save:** seen tips live in the versioned `dragonborne.onboarding` key.
  Reloading, travelling through a portal, or restarting the scene does not repeat them.
  Creating a new character clears the key along with the other stores.
- **Data-driven:** every line lives in `src/onboarding/tips.ts`, keyed by an
  `area`/`npc`/`tree` trigger. Adding a class, NPC, or area means adding a tip there �?"
  `WorldScene` contains no onboarding copy and no per-tip branches.
- **Files:** `src/onboarding/` holds the trigger/tip model, pure selection logic, copy,
  versioned storage, and the subscribing singleton; `src/onboardingHint.ts` renders the
  card. `claimTip()` spends a tip only when the scene actually shows it.

## Movement and escort quests

- **Movement model:** input is normalized (no faster diagonals), velocity eases in with
  acceleration and eases out with deceleration, **Shift** multiplies top speed while moving,
  and the last nonzero direction remains your facing when you stop. Every frame is clamped
  so a tab switch cannot teleport you. The three data-driven profiles in `src/movement/profiles.ts`
  are `default`, `cave` (slower), and `escort` (slower with a softer camera); unknown contexts
  fall back to `default`. The player keeps the same Arcade body and terrain collider.
- **The Amber Plains:** a fourth area linked by portals from the Thornwood's east path and
  Emberhold's south road. **Sella**, the waystone keeper at the crossroads, offers *The Plains
  Waystone* to every class. New areas and escort routes are data additions, not scene code.
- **Escort quests:** *Escort the Archivist* (Maerwyn; Mage/Cleric/Bard) and *Road to the
  Plains* (Odile; Warrior/Ranger/Rogue) are class-gated like other quests. Talk to the NPC,
  choose **Ask to follow**, then visit each named stop in order: the archive, the crossing,
  the ridge (or the village gate and the plains waystone). The HUD, quest popup, and journal
   show the current stop with an `n/total` counter, and toasts announce arrivals.

- **Completion and travel:** **Complete (stub)** stays disabled until the final stop; it then
  pays the normal XP, item, and standing rewards and clears the escort. Only one NPC can be
  led at a time. Using a portal while the follower lags behind is refused with a readable
  toast; once close enough, the NPC is carried through with you.
- **Persistence:** escort area, pixel position, and stop index live in the versioned
  `dragonborne.escort` key, saved when a stop is reached and before a portal transition.
  Reloading restores the follower; creating a new character clears it.
- **Known limitation:** the follower seeks straight toward the player and collides with
  terrain, but has **no pathfinding**. It can get stuck behind a wall or a grove — walk back
  around the obstacle and let it catch up.

## Status

The forest → village vertical slice, the inventory plan, the chopping/wood/trading
plan, the forest layout redesign, the forest regeneration loop, Brennan's smithy,
**and** the mining plan, forge smelting, **and** hand/workbench/forge crafting are **complete**:
create character → wake in the forest → find the axe → chop trees for wood → carry it to
Emberhold → sell it to Hollis the Trader for gold → buy a sapling back and replant the
stump. You start with a traveller's kit, take supplies from chests, and
move stacks around a 9-slot hotbar and a 27-slot pack with click-to-pick-up/place,
right-click half/single, or real drag & drop; wear gear in four equipment slots, and its
stat bonuses feed into your character — enough to unlock stat-gated quests. Brennan sells
eleven wares for gold + iron ore or steel ingots, paid all-or-nothing from a data-driven
price table, and his quests (behind **Ask about work**) pay steel back. Buy his **Miner's
Pickaxe** and a portal on the Thornwood's main path opens **the Crystal Cave**, a 96 × 64
third area full of iron ore and steel veins you swing out of the wall with **E** — each
node depletes permanently into a walkable pocket that survives reloads. The cave is dark,
and a carried Pitch Torch lights itself, burns down over about 90 seconds, and throws a
wider light when selected in the hotbar. Press **J** for the class-aware Field Journal
**Journal** tab, which groups Available, Locked, and Completed work; track one quest from it
to keep its title and compass in the HUD objective card. The village's Cottage, Warehouse,
Keep, and Hall
are enterable rooms, each with a chest. The Thornwood
is grown procedurally from the seed stored in your save: randomised groves across an
interior guaranteed to loop end to end, ~35–45 choppable trunks on the grove edges,
tall-grass fringes at those edges, warm-toned rocks, and the hand-authored village as-is.
Area, position, flags, inventory, gold, torch fuel, felled trees, mined veins, and
completed quests all survive a reload. A world clock drives a day/night tint and a
seeded weather cycle (clear / overcast / rain / fog / storm) that persists in
`dragonborne.clock`; weather is hidden indoors and underground. NPCs now keep posted
hours, and **The Night Watch** appears at the Emberhold gate from 20:00–05:00 with a
quest of its own. Completing quests now moves faction standing: reputation gates follow-up
work, changes trader and smith gold prices, colours NPC greetings, and shows up in the
Field Journal **Standing** tab and the HUD status chip. Completing quests also awards XP:
levels raise your class stats, the HUD, Character tab, and Journal tab track progress, and a
new character starts again at level 1. Player movement now eases in and out with
Shift sprint and per-context profiles, and a fourth area — **The Amber Plains** — is open by
portal from the forest and village, where class-gated escort quests let you lead Maerwyn or
Odile across its stops before completing the quest. Crafting is open too: press **C** for
the Field Journal **Crafting** tab and hand recipes anywhere, open the Emberhold workbench
with **E** for tools and leather gear, and find forge recipes in Brennan's smith ledger —
planks feed sticks, sticks feed the early gear chain, and first-time crafts grant one-off XP
while the HUD can count discovered recipes. All placeholder visuals.

Design decisions, locked scope, and the step-by-step build plan are documented in
[`docs/plan.md`](docs/plan.md). The plans that produced the current game — the 22-commit
forest/village world (`first_plan.md`), the 41-commit inventory/equipment/pickups plan
(`second_plan.md`), the forest regeneration & sapling loop, Brennan's smithy, and the
mining / Crystal Cave plan, forge smelting, and the crafting-progression plan — live locally (and untracked, like `.agents/` itself) at
`.agents/plans/`.

## Current scope notes

- Placeholder art only (shapes/rectangles) — no final art in this phase.
- Four areas (`forest`, `village`, `cave`, `plains`), rendered as collidable tilemaps and
  linked by portals: the forest and village are 64 × 48, the plains is 64 × 40, and the
  Crystal Cave is **96 × 64**. The village and plains stay hand-authored ASCII in
  `src/world/maps.ts`; the forest and cave
  are **grown from seeds** in `src/world/forestGen.ts` and `src/world/caveGen.ts` (seeds
  persisted in world progress — same save, same layouts). All are pure data (no engine imports) and are
  checked by unit tests (`src/world/mapRules.ts` + `areas.test.ts`): uniform shape,
  walkable placements, spawn reachability to every placement and trunk/ore neighbour, an
  obstruction-free main corridor (rows 23–25), minimum choppable-trunk and ore-node
  counts, and — for the forest and cave — every open tile reachable by the 2×2 player
  body. Adding an area is a data addition.
- Class, quest and item systems are **data-driven**: `src/character/classes.ts`,
  `src/story/quests.ts`, `src/story/npcs.ts`, and `src/inventory/catalog.ts` are pure data.
  Quest availability is a filter (`getQuestsForNpc(npcId, classId)`) and quest rewards are
  data (`rewards: [{ itemId, quantity }]`), so new classes, quests, and items are data
  additions with no hardcoded branches.
- Inventory is in scope by explicit sign-off: a 9-slot hotbar, a 27-slot pack, four
  equipment slots with stat bonuses, chest loot (walk up + **E**), and quest item rewards.
  Quest rewards are placed hotbar-first, and a quest cannot be completed unless every
  reward fits — `src/story/rewardCapacity.ts` and `src/story/rewardStatus.ts` keep the
  shortfall pure and unit-tested. Loose ground pickups are gone; chests are the only source
  of supplies. **Still out of scope:** building/placing blocks, and combat.
- Tree felling, the gold wallet, and trading wood are in scope by explicit sign-off (the
  `fifth_plan.md` override). The axe must be the selected hotbar item; trees take three
  hits, drop wood, and leave a permanent stump until replanted. The trader buys wood and
  sells saplings, both from data-driven tables (`src/economy/trade.ts`: 4 g per log, 12 g
  per sapling); gold persists in `dragonborne.wallet`. **Buying items** and **tree
  regrowth** are signed off by the regeneration plan — but only via the sapling loop:
  purchase a sapling, select it at a stump, press **E**. **Still out of scope:** building,
  durability, and passive regrowth that needs no sapling.
- Brennan's smithy is in scope by explicit sign-off: a `smith` NPC service opens a shop
  panel selling eleven wares, each priced in **gold AND materials** from the data table in
  `src/economy/smith.ts` (iron-tier goods cost iron ore, steel-tier goods cost steel
  ingots), charged all-or-nothing via `smithShortfall`. Steel reaches the economy through
  village and cave chests, `+2` on each of Brennan's three quests, and the steel veins
  mined in the Crystal Cave, and Brennan's **Forge work** section. There, a data-driven
  recipe in `src/economy/smelting.ts` trades **3 Iron Ore + 6 gold → 1 Steel Ingot**;
  `smeltBatch` is all-or-nothing, and its shortfall, capacity and status helpers are pure
  and unit-tested. The ware table is unchanged. Iron comes from village chests and cave
  iron veins; no forest or cave chest holds iron. **Still out of scope:** building/placing
  blocks and combat.
- Seeded cave dungeon chests are in scope: `src/world/chestLoot.ts` holds four depth-tiered
  loot tables (`explorer-cache`, `provisions-cache`, `miners-cache`, `relic-cache`), and
  `src/world/caveChests.ts` generates seven spaced `cave-vault-*` placements deterministically
  from the cave seed via `resolveAreaChests` (`src/world/areas.ts`). Generation keeps a
  2×2 body-walkable floor, avoids spawn, portals, the entry corridor and other chests, and
  never edits the tilemap; chests use the existing one-time `chest:cave:*` flag and the
  all-or-nothing capacity rule. No iron ore spawns outside the village.
- NPC daily routines are in scope: `src/npc/routes.ts` defines clock-keyframed errands for
  every placed NPC across the Thornwood, Emberhold and the Amber Plains,
  `src/npc/path.ts` computes walkable paths (including room door links), and
  `src/npc/schedule.ts` interpolates a pure pose from the world clock with cached paths.
  `WorldScene` places, steers, and animates routed NPCs each frame and refreshes their room
  membership; escorts take priority, and off-duty visibility is still governed by
  `activeHours`.
- Mining is in scope by explicit sign-off (`.agents/plans/plan.md`): the **Miner's
  Pickaxe** sold by Brennan (25 gold + 3 iron ore), the `o`/`v`/`x` tiles in
  `src/world/tileset.ts`, and a third area — the Crystal Cave — on a portal off the
  Thornwood main path. Node hits, yields and item ids are pure data in `src/world/ore.ts`
  (iron: 3 swings → **+2 Iron Ore**; steel: 4 swings → **+1 Steel Ingot**), and depletion
  is permanent: `mine:area:x,y` flags in world progress restore each node as a walkable
  pocket on reload, with no regrowth and no refining step. The resized cave carries a
  `caveLayout` version; a save written against an older layout has its `mine:cave:*` flags
  cleared once, and a saved position inside new rock falls back to the entry hall.
  **Still out of scope:** building/placing blocks, combat, and multiplayer.
- Cave darkness and torches are in scope by the same sign-off: a render-texture darkness
  overlay with a radial hole around the player (`src/scenes/caveDarkness.ts`), a torch that
  lights automatically while carried in the cave, burns for `TORCH_BURN_MS` (90 s) per
  torch, consumes itself at zero, relights from the next torch, and widens from the
  ambient radius when selected in the hotbar (`src/world/torch.ts`). Fuel is versioned
  localStorage (`src/world/torchFuel.ts`). **Still out of scope:** crafted lamps, fuel
  items, or any other light source.
- Hand/workbench/forge crafting is in scope by explicit sign-off
  (`.agents/plans/crafting-progression.md`): 15 data-driven recipes in
  `src/crafting/recipes.ts` cover planks/sticks, torches, workbench tools, leather gear, and
  forge iron/steel arms. `src/crafting/logic.ts` holds pure held-count/shortfall/room/batch
  helpers, `status.ts` decides locked/short/full/ready, and `perform.ts` makes inventory,
  history and XP changes all-or-nothing. Press **C** for the Field Journal **Crafting** tab,
  or **E** at the Emberhold workbench; Brennan's smith ledger carries the forge section.
  Craft counts and first-craft XP live in the versioned `dragonborne.crafting` store.
  **Still out of scope:** placing blocks, other stations, and any crafting of placeable
  objects.
- Persistence is localStorage only: `dragonborne.character` for the character,
  `dragonborne.progress` for area, position, flags (including chop and mine flags), seeds,
  and the cave layout version, `dragonborne.inventory` for the inventory (versioned
  schema), `dragonborne.wallet` for gold (versioned schema), `dragonborne.torch` for
  remaining torch fuel (versioned schema), `dragonborne.clock` for the world time and
  weather schedule (versioned schema), `dragonborne.reputation` for faction standing
  (versioned schema), `dragonborne.progression` for XP (versioned schema),
  `dragonborne.quests.completed` for quest state, `dragonborne.quests.tracked` for the
  pinned quest, `dragonborne.escort` for the active follower's area, position, and stop
  index (versioned schema), `dragonborne.crafting` for per-recipe craft counts, and
  `dragonborne.onboarding` for first-time tips already seen.
- Movement and escort quests are data-driven: `src/movement/profiles.ts` holds the movement
  profiles and `src/escort/definitions.ts` holds the routes; `Quest.escortId` links a quest to
  a route, and all steering, arrival, portal, and completion rules are pure functions in
  `src/escort/logic.ts` and `src/escort/status.ts`. **Still out of scope:** pathfinding for
  stuck followers, a second simultaneous escort, and new keybindings.
- The quest compass is data-driven too: `src/compass/targets.ts` resolves quest givers to
  area placements and finds the next portal on a shortest route, while `src/compass/logic.ts`
  and `src/compass/status.ts` are pure direction/distance/HUD formatting. It reads the pin and
  world data only — no new localStorage key.
- Explicitly out of scope: multiplayer, combat, building/placing blocks, and branching
  narrative content.

## Still TBD

Full class list, dice/stat resolution depth, combat system specifics, narrative
authoring approach, art style, and any backend beyond localStorage.

## Layout

- `src/character/` — `Character`/`CharacterClass` types, class list data, creation,
  localStorage save/load
- `src/story/` — `Quest`/`NpcDefinition` types, quest/npc data (including item rewards),
  class-availability and per-NPC filters, completion progress, pure quest-log
  selection/grouping (`questLog.ts`), tracked-quest storage + selectors
  (`questTracking.ts`, `questTrackingModel.ts`), and data-driven NPC on-duty hours
  (`activeHours` + `isNpcActive` in `npcs.ts`)
- `src/world/` — `tileset.ts` (tile legend + generated tile sheet), `maps.ts` (pure ASCII
  village and plains maps with NPC/portal/chest placements), `mapRules.ts` (pure map and chest
  validation rules), `rooms.ts` + `roomRules.ts` (village room bounds/doors and their pure
  checks), `ore.ts` (ore node definitions: hits, yield, item id), `forestGen.ts` (seeded
  procedural forest with 2×2 connectivity), `caveGen.ts` (seeded 96 × 64 cave with
  connectivity, ore and density checks), `areas.ts` (area definitions composing the maps),
  `buildArea.ts` (terrain + markers + portals + chests + station markers), `progress.ts` (world
  position/flag/seed/cave-layout save-load), `torch.ts` (burn, radius and HUD clock) +
  `torchFuel.ts` (versioned fuel storage), and `time.ts` / `ambient.ts` / `weather.ts` /
  `weatherSchedule.ts` / `clockStorage.ts` (world clock, day/night palette, weather
  model + seeded schedule, and its versioned storage)
- `src/npc/` — data-driven daily routine stops (`routes.ts`), walkable pathfinding and door
  links (`path.ts`), pure clock-driven pose interpolation (`schedule.ts`), and the public API
  (`index.ts`); pure logic with no Phaser imports
- `src/inventory/` — item types and catalog, pure inventory logic (add/move/split/equip,
  effective stats, remove-everywhere), versioned storage, and the subscribing store
  singleton
- `src/progression/` — pure XP curve and grant math, level-derived class stat gains,
  versioned storage, and the subscribing store singleton
- `src/movement/` — input, state, and profile types, pure key-flag normalization and velocity
  stepping, and per-context movement profiles
- `src/compass/` — pure direction/distance math, data-driven quest giver targets and portal
  routes, and the tracked-quest compass view model (no storage)
- `src/escort/` — escort definition/progress types, pure start/arrival/follower/portal rules,
  route data, status view model, versioned storage, and the subscribing store singleton
- `src/economy/` — gold wallet pure helpers, versioned storage, subscribing store, the
  trader's buy/sell price tables, the smith's ware cost table + shortfall helpers, and
  data-driven smelting recipes with pure transaction and status helpers
- `src/crafting/` - station + recipe data, pure held-count/shortfall/room/batch logic,
  status and row view models, first-craft XP, the shared craft action, versioned craft
  history storage, and the subscribing store singleton
- `src/scenes/` — `BootScene` (routes into the game, resumes saved progress and runs the
  cave-layout migration), `WorldScene` (movement, NPCs and their schedules, portals,
  rooms/doors, chests, chopping, replanting, mining, crafting, torch fuel, clock/weather, HUD),
  `caveDarkness.ts` (render-texture darkness with a radial light hole),
  `ambientOverlay.ts` (day/night screen tint), and `weatherLayer.ts` (rain, fog, and
  storm flash)
- `src/onboarding/` �?" trigger/tip model, pure matching and priority selection, the
  area/NPC/tree copy table, versioned seen-tip storage, and the subscribing store singleton;
  `src/onboardingHint.ts` renders the non-blocking first-time card
- `src/ui/` — `creationScreen.ts`, `questPopup.ts`, `introCard.ts`, `tradePanel.ts`, and
  `smithPanel.ts` share the Field Journal chrome, icons, keyboard hints, modal/focus helper,
  action prompts, area banners, toasts, and the tabbed codex under `src/ui/codex/`
- `src/ui/styles/` — the parchment style layers (base, tokens, chrome, HUD, codex, dialogue,
  shops, creation), imported once through `index.css`
- `src/hud/` + `src/hudPanel.ts` — compact HUD models, grouped settings, quick actions,
  memoized DOM rendering, and the `dragonborne.hud` preference save
- `src/hotbar.ts`, `src/hotbarModel.ts`, `src/itemIcon.ts`, `src/itemTooltip.ts`,
  `src/toast.ts` — the bottom hotbar, item glyphs and labels, hover tooltips, and transient
  messages