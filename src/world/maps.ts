/**
 * Pure area-map data: ASCII maps, spawn points, and placement arrays with the
 * interfaces that type them. No imports (not even Phaser types) — this module
 * must stay loadable in plain node so the map rules can be unit-tested.
 */

export interface TilePoint {
  x: number
  y: number
}

export const AREA_IDS: readonly string[] = ['forest', 'village', 'cave', 'plains']

export const AREA_NAMES: Readonly<Record<string, string>> = {
  forest: 'The Thornwood',
  village: 'Emberhold',
  cave: 'The Crystal Cave',
  plains: 'The Amber Plains',
}

export interface Portal {
  x: number
  y: number
  toAreaId: string
  toSpawn: TilePoint
  label: string
}

export interface AreaNpcPlacement {
  npcId: string
  x: number
  y: number
}

export interface AreaItemPlacement {
  itemId: string
  x: number // tile coords
  y: number
  quantity?: number // default 1
  /** One-time pickup: hidden for good once its progress flag has been set. */
  onceFlag?: boolean
}

export interface AreaStationPlacement {
  stationId: string
  x: number // tile coords
  y: number
}

export interface AreaChestPlacement {
  chestId: string
  x: number // tile coords
  y: number
  /** Items contained in the chest */
  loot: readonly { itemId: string; quantity?: number }[]
  /** One-time open: hidden for good once opened */
  onceFlag?: boolean
}

interface Plaza {
  x: number
  y: number
  radius: number
}

function groundHash(x: number, y: number, salt: number): number {
  let hash = (Math.imul(x + 1, 0x27d4eb2d) ^ Math.imul(y + 1, 0x165667b1) ^ salt) >>> 0
  hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b) >>> 0
  return (hash ^ (hash >>> 13)) >>> 0
}

function groundNoise(x: number, y: number, scale: number, salt: number): number {
  const sx = x / scale
  const sy = y / scale
  const x0 = Math.floor(sx)
  const y0 = Math.floor(sy)
  const tx = (sx - x0) * (sx - x0) * (3 - 2 * (sx - x0))
  const ty = (sy - y0) * (sy - y0) * (3 - 2 * (sy - y0))
  const unit = (cx: number, cy: number) => (groundHash(cx, cy, salt) % 10000) / 10000
  const top = unit(x0, y0) * (1 - tx) + unit(x0 + 1, y0) * tx
  const bottom = unit(x0, y0 + 1) * (1 - tx) + unit(x0 + 1, y0 + 1) * tx
  return top * (1 - ty) + bottom * ty
}

/**
 * Lays cobblestone plazas around waystones and doorsteps, then dresses plain
 * grass in coherent flower, leaf and pebble patches plus reeds along water.
 * Every added character is walkable, so reachability rules are unchanged.
 */
function dressGround(
  rows: readonly string[],
  plazas: readonly Plaza[],
  seed: number,
  avoidRows: readonly number[] = [],
): readonly string[] {
  const grid = rows.map((row) => row.split(''))

  for (const plaza of plazas) {
    for (let dy = -plaza.radius; dy <= plaza.radius; dy += 1) {
      for (let dx = -plaza.radius; dx <= plaza.radius; dx += 1) {
        if (dx === 0 && dy === 0) continue
        if (Math.abs(dx) + Math.abs(dy) > plaza.radius + 1) continue
        const y = plaza.y + dy
        const x = plaza.x + dx
        if (avoidRows.includes(y)) continue
        const tile = grid[y]?.[x]
        if (tile === '.' || tile === ',' || tile === '-') grid[y][x] = '='
      }
    }
  }

  for (let y = 1; y < grid.length - 1; y += 1) {
    for (let x = 1; x < grid[y].length - 1; x += 1) {
      if (grid[y][x] !== '.') continue
      const patch = groundNoise(x, y, 6, seed)
      if (patch > 0.76) {
        grid[y][x] = ':'
      } else if (patch < 0.19) {
        grid[y][x] = ';'
      } else if (groundNoise(x, y, 5, seed + 7) > 0.81) {
        grid[y][x] = '^'
      } else if (
        groundHash(x, y, seed) % 2 === 0 &&
        [grid[y - 1][x], grid[y + 1][x], grid[y][x - 1], grid[y][x + 1]].includes('~')
      ) {
        grid[y][x] = '"'
      }
    }
  }

  return grid.map((row) => row.join(''))
}

export const VILLAGE_MAP = dressGround([
'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
'T......,.................b..................rrrrrrrrr......,...T',
'T....,.................,kkrrrrrrrrrrrb......rrrrrrrrr.........,T',
'T.....b.......#.........kkrrrrrrrrrrr..b....wfffffffw........b.T',
'T..........#######...,..kkwfffffffffw.......wfffffffw..........T',
'T.....,...#########.....kkwfffffffffw.......wfffffffw.......,..T',
'T....b,.,###.~~~.###.,..kkwfffffffffw...,...wwwwdwwww..........T',
'T.......###~~~~~~~###...kkwfffffffffw,.........---..........,,.T',
'T......,##,~~~~~~~,##...kkwwwwwdwwwww,.........----....,..b...,T',
'T......b##~~~~~~~~~##....................b.....----............T',
'T....rrrrrrrrr~~~~~###..,..,....,.....,........----............T',
'T.,..rrrrrrrrr~~~~~##b............,........,...----.,.......b..T',
'T.,..wfffffffw~~~~,##,.......,...........,.....----......,...,.T',
'Tb...wfffffffw~~~~###........,b....,...........----............T',
'T.b..wfffffffw~~.###.......b.....,,...,...,....----............T',
'Tbb..wwwwdwwww#####...,.........bb...........,.----...,...,....T',
'T..........#######...........,b.bb.........,...----..,.........T',
'T.........,.,.#.........,..................,...----............T',
'T,---,.,......,.......b.................,.....,----,...........T',
'T.---.......bb.b...,.b......................,..----.rrrrrrrrr..T',
'T.---rrrrrrrrrr........b.b...b.................----.rrrrrrrrr..T',
'T.---wffffffffw.....,---b.,...b................----.wfffffffw..T',
'T.---wffffffffw,...-------.....................----.wfffffffw..T',
'T.---wffffffffw....-------....................,----.wfffffffw..T',
'T,---wwwwdwwwww...---------,..............,....----.wwwwdwwww.,T',
'T.---..........,...-------.....................----..b...,.....T',
'T.---..............-------...,.....,.,.........----....b.......T',
'T,---..,...b..b....,.---...b............b,.....----..........,.T',
'T.---rrrrrrrrrrr....t...,...,........,.,---------------------..T',
'T.---rrrrrrrrrrrrrrrrrrrrrr..,........-----------------------,.T',
'T.---wfffffffwrwffffffffffw........,.------------------------..T',
'T.---wfffffffwrwffffffffffw...........-----------------------..T',
'T.---wfffffffwwwffffffffffw......,..,...---------------------..T',
'T.---wwwwdwwww.wwwwwdwwwwwwb..........-------------------------T',
'T.---.........,...........,...........-------------------------T',
'T,---...,,,...,.....................=--------------------------T',
'T--------------------------------------------------------------T',
'T--------------------------------------------------------------T',
'T--------------------------------------------------------------T',
'T.=,.....,.....,.......rrrrrrrrr...,.--------------------------T',
'T...................,..rrrrrrrrr--....--------------rrrrrrr----T',
'T,..b.b.....,.b.,..b...wfffffffw----..--------------wfffffw----T',
'T............,.........wfffffffw-----,..------------wfffffw--..T',
'T.b.,bb.....,..........wfffffffw----...,------------wfffffw--..T',
'T.b...b.,....b.........wwwwdwwww--..t.bb------------wwwdwww--.,T',
'Tb...bb.....t......,..........................-------.....b..b.T',
'T.,.......,....,..,...........,...............b,...............T',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
], [
  { x: 2, y: 39, radius: 2 },
  { x: 36, y: 35, radius: 2 },
  { x: 9, y: 16, radius: 1 },
  { x: 56, y: 25, radius: 1 },
  { x: 27, y: 45, radius: 1 },
  { x: 48, y: 7, radius: 1 },
  { x: 9, y: 34, radius: 1 },
  { x: 9, y: 25, radius: 1 },
  { x: 55, y: 45, radius: 1 },
  { x: 31, y: 9, radius: 1 },
  { x: 20, y: 34, radius: 1 },
], 11)

export const PLAINS_WIDTH = 64
export const PLAINS_HEIGHT = 40

export const PLAINS_MAP = dressGround([
'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
'T.............................---..............................T',
'T.............................---..............................T',
'T...................,,,,,,,...---..............................T',
'T...................,,,,,,,...---...........t..t..t............T',
'T.........~~~~~~....,,,,,,,...---..............................T',
'T.........~~~~~~....,,,,,,,...---..............................T',
'T.........~~~~~~....,,,,,,,...---...........t..t..t............T',
'T.........~~~~~~....,,,,,,,...---..............................T',
'T...................,,,,,,,...---..............................T',
'T...................,,,,,,,...---...........t.stsstss..........T',
'T.............................---.............sssssss..........T',
'T....b........................---.............ss-ssss..........T',
'T.............................---.............ss-ssss..........T',
'T.......................b.....---...............-...b..........T',
'T.............................---...............-..............T',
'T.............................---.....fffff.....-..............T',
'T.............................---.....fffff.....-..............T',
'T.=...........................---.....ff-ff.....-............=.T',
'T--------------------------------------------------------------T',
'T--------------------------------------------------------------T',
'T--------------------------------------------------------------T',
'T.............................---..............................T',
'T.............................---..............................T',
'T.............................---..............................T',
'T.............................---.,,,,,,,,,....................T',
'T.............................---.,,,,,,,,,.............b......T',
'T.............................---.,,,,,,,,,....................T',
'T.............................---.,,,,,,,,,...~~~~~~~..........T',
'T.............................---.,,,,,,,,,...~~~~~~~..........T',
'T.......#..#..#...............---.,,,,,,,,,...~~~~~~~..........T',
'T.............................---..............................T',
'T.............................---..............................T',
'T.......#..#..#...............---..............................T',
'T.............................---..............................T',
'T.................b...........---..............................T',
'T.......#..#..#...............---..............................T',
'T.............................---..............................T',
'T.............................---..............................T',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
], [
  { x: 2, y: 18, radius: 2 },
  { x: 61, y: 18, radius: 2 },
  { x: 40, y: 17, radius: 1 },
], 29)

export const FOREST_SPAWN: TilePoint = { x: 11, y: 24 }
export const VILLAGE_SPAWN: TilePoint = { x: 50, y: 37 }
export const PLAINS_SPAWN: TilePoint = { x: 32, y: 20 }

export const FOREST_NPCS: readonly AreaNpcPlacement[] = [
  { npcId: 'forest-guide', x: 16, y: 22 },
  { npcId: 'forest-forager', x: 20, y: 24 },
]

export const VILLAGE_NPCS: readonly AreaNpcPlacement[] = [
  { npcId: 'village-smith', x: 12, y: 13 },
  { npcId: 'village-archivist', x: 48, y: 4 },
  { npcId: 'village-host', x: 27, y: 42 },
  { npcId: 'village-trader', x: 56, y: 22 },
  { npcId: 'night-watch', x: 50, y: 36 },
  { npcId: 'village-herbalist', x: 3, y: 25 },
  { npcId: 'village-carpenter', x: 46, y: 36 },
  { npcId: 'village-courier', x: 40, y: 36 },
]

export const VILLAGE_STATIONS: readonly AreaStationPlacement[] = [
  { stationId: 'workbench', x: 54, y: 37 },
]

export const FOREST_PORTALS: readonly Portal[] = [
  {
    x: 61,
    y: 22,
    toAreaId: 'village',
    toSpawn: { x: 2, y: 39 },
    label: 'To Emberhold',
  },
  {
    x: 3,
    y: 22,
    toAreaId: 'cave',
    toSpawn: { x: 4, y: 18 },
    label: 'To the Crystal Cave',
  },
  {
    x: 58,
    y: 34,
    toAreaId: 'plains',
    toSpawn: { x: 2, y: 18 },
    label: 'To the Amber Plains',
  },
]

export const VILLAGE_PORTALS: readonly Portal[] = [
  {
    x: 2,
    y: 39,
    toAreaId: 'forest',
    toSpawn: { x: 61, y: 22 },
    label: 'To the Thornwood',
  },
  {
    x: 36,
    y: 35,
    toAreaId: 'plains',
    toSpawn: { x: 61, y: 18 },
    label: 'To the Amber Plains',
  },
]

export const PLAINS_NPCS: readonly AreaNpcPlacement[] = [
  { npcId: 'plains-waystone-keeper', x: 40, y: 17 },
  { npcId: 'plains-scout', x: 45, y: 20 },
]

export const PLAINS_PORTALS: readonly Portal[] = [
  {
    x: 2,
    y: 18,
    toAreaId: 'forest',
    toSpawn: { x: 58, y: 34 },
    label: 'To the Thornwood',
  },
  {
    x: 61,
    y: 18,
    toAreaId: 'village',
    toSpawn: { x: 36, y: 35 },
    label: 'To Emberhold',
  },
]

export const PLAINS_ITEMS: readonly AreaItemPlacement[] = []

export const PLAINS_CHESTS: readonly AreaChestPlacement[] = []

export const FOREST_ITEMS: readonly AreaItemPlacement[] = []

export const FOREST_CHESTS: readonly AreaChestPlacement[] = [
  {
    chestId: 'forest-logging-camp',
    x: 33,
    y: 42,
    onceFlag: true,
    loot: [
      { itemId: 'axe' },
      { itemId: 'torch', quantity: 2 },
      { itemId: 'oak-kindling', quantity: 5 },
      { itemId: 'heath-herb', quantity: 3 },
      { itemId: 'rough-hides' },
    ],
  },
]

export const VILLAGE_ITEMS: readonly AreaItemPlacement[] = []

export const VILLAGE_CHESTS: readonly AreaChestPlacement[] = [
  {
    chestId: 'forge-chest',
    x: 7,
    y: 12,
    onceFlag: true,
    loot: [
      { itemId: 'steel-ingot', quantity: 2 },
      { itemId: 'iron-ore', quantity: 3 },
    ],
  },
  {
    chestId: 'store-chest',
    x: 54,
    y: 21,
    onceFlag: true,
    loot: [
      { itemId: 'coil-rope', quantity: 2 },
      { itemId: 'bog-reed', quantity: 2 },
    ],
  },
  {
    chestId: 'inn-chest',
    x: 25,
    y: 41,
    onceFlag: true,
    loot: [
      { itemId: 'heath-herb', quantity: 3 },
      { itemId: 'rough-hides', quantity: 2 },
    ],
  },
  {
    chestId: 'archive-chest',
    x: 46,
    y: 3,
    onceFlag: true,
    loot: [
      { itemId: 'leather-cap' },
      { itemId: 'heath-herb', quantity: 2 },
    ],
  },
  {
    chestId: 'longhouse-chest',
    x: 7,
    y: 30,
    onceFlag: true,
    loot: [
      { itemId: 'rough-hides', quantity: 3 },
      { itemId: 'oak-kindling', quantity: 3 },
    ],
  },
  {
    chestId: 'cottage-chest',
    x: 7,
    y: 22,
    onceFlag: true,
    loot: [
      { itemId: 'leather-cap' },
      { itemId: 'rough-hides', quantity: 2 },
      { itemId: 'iron-ore', quantity: 3 },
    ],
  },
  {
    chestId: 'warehouse-chest',
    x: 54,
    y: 42,
    onceFlag: true,
    loot: [
      { itemId: 'iron-ore', quantity: 2 },
      { itemId: 'steel-ingot', quantity: 2 },
      { itemId: 'coil-rope' },
      { itemId: 'bog-reed', quantity: 3 },
    ],
  },
  {
    chestId: 'keep-chest',
    x: 28,
    y: 4,
    onceFlag: true,
    loot: [
      { itemId: 'emberglass' },
      { itemId: 'steel-ingot' },
    ],
  },
  {
    chestId: 'hall-chest',
    x: 17,
    y: 31,
    onceFlag: true,
    loot: [
      { itemId: 'worn-dagger' },
      { itemId: 'steel-ingot' },
    ],
  },
]

export const CAVE_SPAWN: TilePoint = { x: 4, y: 16 }

export const CAVE_NPCS: readonly AreaNpcPlacement[] = []

export const CAVE_ITEMS: readonly AreaItemPlacement[] = []

export const CAVE_CHESTS: readonly AreaChestPlacement[] = [
  {
    chestId: 'cave-entry',
    x: 7,
    y: 17,
    onceFlag: true,
    loot: [
      { itemId: 'torch', quantity: 2 },
      { itemId: 'steel-ingot' },
    ],
  },
]

export const CAVE_PORTALS: readonly Portal[] = [
  {
    x: 4,
    y: 18,
    toAreaId: 'forest',
    toSpawn: { x: 3, y: 22 },
    label: 'To the Thornwood',
  },
]
