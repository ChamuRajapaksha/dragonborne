import type Phaser from 'phaser'
import { ensurePixelTiles, tileTextureKey } from '../art/tiles'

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
  { index: 0, char: '.', name: 'grass', base: 0x4ea63a, detail: 0x8fe24f, collides: false },
  { index: 1, char: ',', name: 'tall grass', base: 0x2f8a2a, detail: 0x76d445, collides: false },
  { index: 2, char: 'T', name: 'tree canopy', base: 0x1f7a2e, detail: 0x4fbe4a, collides: true },
  { index: 3, char: 't', name: 'tree trunk', base: 0x7a4a24, detail: 0xb06a38, collides: true },
  { index: 4, char: '#', name: 'rock', base: 0x8b8275, detail: 0xc2b8a4, collides: true },
  { index: 5, char: '~', name: 'water', base: 0x1f8fd8, detail: 0x7be8ff, collides: true },
  { index: 6, char: '-', name: 'dirt path', base: 0xc79a52, detail: 0xf0c97a, collides: false },
  { index: 7, char: 'b', name: 'bush', base: 0x2f8f2f, detail: 0x6fd84a, collides: true },
  { index: 8, char: 'r', name: 'roof', base: 0xc4472f, detail: 0xf07a5a, collides: true },
  { index: 9, char: 'w', name: 'wall', base: 0x9a7a56, detail: 0xd8b07a, collides: true },
  { index: 10, char: 'f', name: 'floor', base: 0xd8bc86, detail: 0xf5deb0, collides: false },
  { index: 11, char: 'k', name: 'keep', base: 0x66789a, detail: 0xa8bedc, collides: true },
  { index: 12, char: 's', name: 'stump', base: 0x6a4224, detail: 0x9a6538, collides: false },
  { index: 13, char: 'o', name: 'iron ore', base: 0x7a5a42, detail: 0xe0a05a, collides: true },
  { index: 14, char: 'v', name: 'steel vein', base: 0x5f7ea6, detail: 0xc8e6ff, collides: true },
  { index: 15, char: 'x', name: 'mined-out pocket', base: 0x3a3330, detail: 0x5a5048, collides: false },
  { index: 16, char: 'c', name: 'crystal cluster', base: 0x1fa6b8, detail: 0x9fffff, collides: false },
  { index: 17, char: 'd', name: 'door', base: 0x8a4f24, detail: 0xd48a46, collides: true },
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

/** The tree trunk (`t`) tile index - felling retiles this to the stump. */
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

/** The iron ore (`o`) tile index - mining retiles this to a mined-out pocket. */
export const IRON_ORE_INDEX = indexOfChar('o')

/** The steel vein (`v`) tile index - mining retiles this to a mined-out pocket. */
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

/** The door (`d`) tile index - solid until the player presses E at it. */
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

  ensurePixelTiles(scene)

  const rows = Math.ceil(TILE_LEGEND.length / SHEET_COLUMNS)
  const sheet = scene.textures.createCanvas(
    TILESET_KEY,
    SHEET_COLUMNS * TILE_SIZE,
    rows * TILE_SIZE,
  )
  if (!sheet) return

  const ctx = sheet.context
  ctx.imageSmoothingEnabled = false

  for (const tile of TILE_LEGEND) {
    const originX = (tile.index % SHEET_COLUMNS) * TILE_SIZE
    const originY = Math.floor(tile.index / SHEET_COLUMNS) * TILE_SIZE
    const source = scene.textures.get(tileTextureKey(tile.char)).getSourceImage() as
      | CanvasImageSource
      | undefined
    if (source) {
      ctx.drawImage(source, originX, originY, TILE_SIZE, TILE_SIZE)
    } else {
      ctx.fillStyle = toCssColor(tile.base)
      ctx.fillRect(originX, originY, TILE_SIZE, TILE_SIZE)
    }
  }

  sheet.refresh()
}
