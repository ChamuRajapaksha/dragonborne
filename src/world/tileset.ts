import type Phaser from 'phaser'

export const TILE_SIZE = 16

export const TILESET_KEY = 'world-terrain'

export interface TileLegendEntry {
  index: number
  char: string
  name: string
  base: number
  detail: number
  collides: boolean
}

export const TILE_LEGEND: readonly TileLegendEntry[] = [
  { index: 0, char: '.', name: 'grass', base: 0x5a9a4a, detail: 0x74b85f, collides: false },
  { index: 1, char: ',', name: 'tall grass', base: 0x3f7a35, detail: 0x66ad4a, collides: false },
  { index: 2, char: 'T', name: 'tree canopy', base: 0x2a6b31, detail: 0x3f8e45, collides: true },
  { index: 3, char: 't', name: 'tree trunk', base: 0x6a4a2a, detail: 0x855f38, collides: true },
  { index: 4, char: '#', name: 'rock', base: 0x8a8276, detail: 0xa7a093, collides: true },
  { index: 5, char: '~', name: 'water', base: 0x2f86b8, detail: 0x5bc0e8, collides: true },
  { index: 6, char: '-', name: 'dirt path', base: 0xb08f5a, detail: 0xcaa874, collides: false },
  { index: 7, char: 'b', name: 'bush', base: 0x3a7a32, detail: 0x5aa44a, collides: true },
  { index: 8, char: 'r', name: 'roof', base: 0xb0523f, detail: 0xd06a55, collides: true },
  { index: 9, char: 'w', name: 'wall', base: 0x8a7558, detail: 0xa89173, collides: true },
  { index: 10, char: 'f', name: 'floor', base: 0xc4ad8a, detail: 0xdac8a8, collides: false },
  { index: 11, char: 'k', name: 'keep', base: 0x6b7282, detail: 0x8a93a6, collides: true },
  { index: 12, char: 's', name: 'stump', base: 0x5a3f2a, detail: 0x75543a, collides: false },
  { index: 13, char: 'o', name: 'iron ore', base: 0x7a5d48, detail: 0xb08a62, collides: true },
  { index: 14, char: 'v', name: 'steel vein', base: 0x667a90, detail: 0xa8bfd8, collides: true },
  { index: 15, char: 'x', name: 'mined-out pocket', base: 0x3a3530, detail: 0x4e4740, collides: false },
  { index: 16, char: 'c', name: 'crystal cluster', base: 0x2f8a98, detail: 0x7af0ff, collides: false },
  { index: 17, char: 'd', name: 'door', base: 0x7a532f, detail: 0xa06f42, collides: true },
]

export const TILE_BY_CHAR: ReadonlyMap<string, TileLegendEntry> = new Map(
  TILE_LEGEND.map((tile) => [tile.char, tile]),
)

export const COLLIDING_TILE_INDEXES: readonly number[] = TILE_LEGEND.filter(
  (tile) => tile.collides,
).map((tile) => tile.index)

function indexOfChar(char: string): number {
  const tile = TILE_LEGEND.find((entry) => entry.char === char)
  if (!tile) throw new Error(`Tile '${char}' is missing from the legend`)
  return tile.index
}

/** The tree trunk (`t`) tile index — felling retiles this to the stump. */
export const TREE_TRUNK_INDEX = indexOfChar('t')

/** The stump (`s`) tile index left behind by a felled tree; walkable. */
export const STUMP_TILE_INDEX = indexOfChar('s')

/** Swings needed to fell a tree; mid-chop progress is transient and never persisted. */
export const TREE_CHOP_HITS = 3

/**
 * Hits remaining after one swing. A tree with no recorded progress starts at
 * `TREE_CHOP_HITS`; `0` means the felling swing.
 */
export function chopHitsRemaining(previous: number | undefined): number {
  return (previous ?? TREE_CHOP_HITS) - 1
}

/** True when a terrain tile is a choppable tree trunk. */
export function isTreeTrunkTile(tileIndex: number | undefined): boolean {
  return tileIndex === TREE_TRUNK_INDEX
}

/** True when a terrain tile is a felled stump, left for a sapling to replant. */
export function isStumpTile(tileIndex: number | undefined): boolean {
  return tileIndex === STUMP_TILE_INDEX
}

/** The iron ore (`o`) tile index — mining retiles this to a mined-out pocket. */
export const IRON_ORE_INDEX = indexOfChar('o')

/** The steel vein (`v`) tile index — mining retiles this to a mined-out pocket. */
export const STEEL_VEIN_INDEX = indexOfChar('v')

/** The mined-out pocket (`x`) left behind by a cleared vein; walkable. */
export const MINED_OUT_INDEX = indexOfChar('x')

/** True when a terrain tile is a mineable ore node (iron or steel). */
export function isOreNodeTile(tileIndex: number | undefined): boolean {
  return tileIndex === IRON_ORE_INDEX || tileIndex === STEEL_VEIN_INDEX
}

/** True when a terrain tile is a mined-out pocket left by a cleared vein. */
export function isMinedOutTile(tileIndex: number | undefined): boolean {
  return tileIndex === MINED_OUT_INDEX
}

/** The door (`d`) tile index — solid until the player presses E at it. */
export const DOOR_TILE_INDEX = indexOfChar('d')

/** True when a terrain tile is a house door. */
export function isDoorTile(tileIndex: number | undefined): boolean {
  return tileIndex === DOOR_TILE_INDEX
}

const SHEET_COLUMNS = 4

export function toCssColor(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`
}

export function ensureTileset(scene: Phaser.Scene): void {
  if (scene.textures.exists(TILESET_KEY)) return

  const rows = Math.ceil(TILE_LEGEND.length / SHEET_COLUMNS)
  const sheet = scene.textures.createCanvas(
    TILESET_KEY,
    SHEET_COLUMNS * TILE_SIZE,
    rows * TILE_SIZE,
  )
  if (!sheet) return

  const ctx = sheet.context

  for (const tile of TILE_LEGEND) {
    const originX = (tile.index % SHEET_COLUMNS) * TILE_SIZE
    const originY = Math.floor(tile.index / SHEET_COLUMNS) * TILE_SIZE

    ctx.fillStyle = toCssColor(tile.base)
    ctx.fillRect(originX, originY, TILE_SIZE, TILE_SIZE)

    ctx.fillStyle = toCssColor(tile.detail)
    ctx.fillRect(originX + 2, originY + 2, TILE_SIZE - 4, TILE_SIZE - 8)
    ctx.fillRect(originX + 5, originY + TILE_SIZE - 5, TILE_SIZE - 10, 3)
  }

  sheet.refresh()
}