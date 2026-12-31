import Phaser from 'phaser'
import type {
  AreaChestPlacement,
  AreaItemPlacement,
  AreaNpcPlacement,
  AreaStationPlacement,
  Portal,
  TilePoint,
} from './maps'
import {
  AREA_NAMES,
  CAVE_CHESTS,
  CAVE_ITEMS,
  CAVE_NPCS,
  CAVE_PORTALS,
  CAVE_SPAWN,
  FOREST_CHESTS,
  FOREST_ITEMS,
  FOREST_NPCS,
  FOREST_PORTALS,
  FOREST_SPAWN,
  PLAINS_CHESTS,
  PLAINS_ITEMS,
  PLAINS_MAP,
  PLAINS_NPCS,
  PLAINS_PORTALS,
  PLAINS_SPAWN,
  VILLAGE_CHESTS,
  VILLAGE_ITEMS,
  VILLAGE_MAP,
  VILLAGE_NPCS,
  VILLAGE_PORTALS,
  VILLAGE_SPAWN,
  VILLAGE_STATIONS,
} from './maps'
import { generateCaveChests } from './caveChests'
import { CAVE_SKELETON, generateCaveMap } from './caveGen'
import { FOREST_SKELETON, generateForestMap } from './forestGen'
import { getCaveSeed, getForestSeed } from './progress'
import type { AreaRoom } from './rooms'
import { VILLAGE_ROOMS } from './rooms'
import type { TileLegendEntry } from './tileset'
import { TILE_BY_CHAR, TILE_SIZE } from './tileset'

export type { AreaChestPlacement, AreaItemPlacement, AreaNpcPlacement, AreaStationPlacement, Portal, TilePoint } from './maps'
export type { AreaRoom, AreaRoomDoor } from './rooms'

export function parseAreaMap(
  rows: readonly string[],
  legend: ReadonlyMap<string, TileLegendEntry> = TILE_BY_CHAR,
): number[][] {
  if (rows.length === 0) throw new Error('Area map has no rows')

  const width = rows[0]?.length ?? 0
  if (width === 0) throw new Error('Area map has an empty first row')

  const data: number[][] = []

  rows.forEach((row, y) => {
    if (row.length !== width) {
      throw new Error(`Area map row ${y} is ${row.length} chars, expected ${width}`)
    }

    const tiles: number[] = []
    for (let x = 0; x < row.length; x += 1) {
      const char = row[x] ?? ''
      const tile = legend.get(char)
      if (!tile) {
        throw new Error(
          `Area map has unknown tile char '${char}' at ${x},${y} (no entry in the legend)`,
        )
      }
      tiles.push(tile.index)
    }
    data.push(tiles)
  })

  return data
}

export function tileToWorld(point: TilePoint, size = TILE_SIZE): TilePoint {
  return { x: point.x * size, y: point.y * size }
}

export function worldToTile(x: number, y: number, size = TILE_SIZE): TilePoint {
  return { x: Math.floor(x / size), y: Math.floor(y / size) }
}

export interface AreaIntro {
  title: string
  body: readonly string[]
}

export interface AreaDefinition {
  id: string
  name: string
  backgroundColor: number
  map: readonly string[]
  defaultSpawn: { x: number; y: number }
  npcs: readonly AreaNpcPlacement[]
  portals: readonly Portal[]
  /** Items lying on the ground; respawn on re-entry unless `onceFlag` is set. */
  items?: readonly AreaItemPlacement[]
  /** Chests placed in the area. */
  chests?: readonly AreaChestPlacement[]
  /** Crafting stations placed in the area (workbench, etc.). */
  stations?: readonly AreaStationPlacement[]
  intro?: AreaIntro
  /** Area the HUD waypoint hint points at; must be the destination of one of `portals`. */
  waypointAreaId?: string
  rooms?: readonly AreaRoom[]
}

export const VILLAGE: AreaDefinition = {
  id: 'village',
  name: AREA_NAMES.village,
  backgroundColor: 0x2f5a2a,
  map: VILLAGE_MAP,
  defaultSpawn: VILLAGE_SPAWN,
  npcs: VILLAGE_NPCS,
  portals: VILLAGE_PORTALS,
  items: VILLAGE_ITEMS,
  chests: VILLAGE_CHESTS,
  stations: VILLAGE_STATIONS,
  rooms: VILLAGE_ROOMS,
}

export const FOREST: AreaDefinition = {
  id: 'forest',
  name: AREA_NAMES.forest,
  backgroundColor: 0x1a3d18,
  map: FOREST_SKELETON,
  defaultSpawn: FOREST_SPAWN,
  npcs: FOREST_NPCS,
  waypointAreaId: 'village',
  portals: FOREST_PORTALS,
  items: FOREST_ITEMS,
  chests: FOREST_CHESTS,
  intro: {
    title: 'The Thornwood',
    body: [
      'You wake on a cold stone ring at the edge of the woods, the fire long burned down to ash.',
      'Somewhere east, past the trees and the long dirt track, smoke rises from a village.',
      'A stranger waits by the ring, watching to see what kind of traveller you are.',
    ],
  },
}

export const PLAINS: AreaDefinition = {
  id: 'plains',
  name: AREA_NAMES.plains,
  backgroundColor: 0xa8892e,
  map: PLAINS_MAP,
  defaultSpawn: PLAINS_SPAWN,
  npcs: PLAINS_NPCS,
  portals: PLAINS_PORTALS,
  items: PLAINS_ITEMS,
  chests: PLAINS_CHESTS,
  waypointAreaId: 'forest',
  intro: {
    title: 'The Amber Plains',
    body: [
      'The trees thin at last, and the road runs out into a sea of pale grass under a low, bright sky.',
      'A waystone stands at the crossroads, its old markings turned toward every road in the kingdom.',
      'Sella keeps the stone and knows which paths the traders and the Archive have need of.',
    ],
  },
}

export const CAVE: AreaDefinition = {
  id: 'cave',
  name: AREA_NAMES.cave,
  backgroundColor: 0x141a24,
  map: CAVE_SKELETON,
  defaultSpawn: CAVE_SPAWN,
  npcs: CAVE_NPCS,
  portals: CAVE_PORTALS,
  items: CAVE_ITEMS,
  chests: CAVE_CHESTS,
  waypointAreaId: 'forest',
  intro: {
    title: 'The Crystal Cave',
    body: [
      'The Thornwood track ends at a split in the rock, cold air breathing out of the dark.',
      'Iron and steel glitter in the walls, but only a pickaxe will shift them.',
      'The dark down here swallows everything past a few paces; carry a burning torch to see, and select it in the hotbar for a wider glow.',
      'Buried supply chests wait in the deeper chambers, their caches sealed until you find them.',
      'Deeper in, the tunnel winds on into the dark â€” the forest waypoint still points home.',
    ],
  },
}

export const AREAS: Readonly<Record<string, AreaDefinition>> = {
  forest: FOREST,
  village: VILLAGE,
  cave: CAVE,
  plains: PLAINS,
}

export function getAreaById(areaId: string): AreaDefinition {
  const area = AREAS[areaId]
  if (!area) throw new Error(`Unknown area '${areaId}'`)
  return area
}

/** Generated forest rows per seed, so re-entering the area never re-rolls it. */
const FOREST_ROWS_BY_SEED = new Map<number, readonly string[]>()
const CAVE_ROWS_BY_SEED = new Map<number, readonly string[]>()
const CAVE_CHESTS_BY_SEED = new Map<number, readonly AreaChestPlacement[]>()

/**
 * The rows terrain is built from: the seeded forest and cave layouts for
 * those two areas (cached per seed for the session), the hand-authored map
 * everywhere else. `AreaDefinition.map` holds the skeleton each generator
 * starts from â€” same shape as its output â€” so map sizing never depends on the
 * save's seed. Chop and mine flags stay coordinate-keyed, and a stable seed
 * per save keeps them valid across reloads.
 */
export function resolveAreaRows(area: AreaDefinition): readonly string[] {
  if (area.id === 'forest') {
    return memoizedRows(FOREST_ROWS_BY_SEED, getForestSeed(), generateForestMap)
  }
  if (area.id === 'cave') {
    return memoizedRows(CAVE_ROWS_BY_SEED, getCaveSeed(), generateCaveMap)
  }
  return area.map
}

function memoizedRows(
  cache: Map<number, readonly string[]>,
  seed: number,
  generate: (seed: number) => readonly string[],
): readonly string[] {
  let rows = cache.get(seed)
  if (!rows) {
    rows = generate(seed)
    cache.set(seed, rows)
  }
  return rows
}

export function resolveAreaChests(area: AreaDefinition): readonly AreaChestPlacement[] {
  if (area.id !== 'cave') return area.chests ?? []
  const seed = getCaveSeed()
  let generated = CAVE_CHESTS_BY_SEED.get(seed)
  if (!generated) {
    generated = generateCaveChests(resolveAreaRows(area), seed)
    CAVE_CHESTS_BY_SEED.set(seed, generated)
  }
  return [...(area.chests ?? []), ...generated]
}

export function getAreaSize(area: AreaDefinition): Phaser.Geom.Rectangle {
  const width = (area.map[0]?.length ?? 0) * TILE_SIZE
  const height = area.map.length * TILE_SIZE
  return new Phaser.Geom.Rectangle(0, 0, width, height)
}

export function getAreaSpawn(area: AreaDefinition): { x: number; y: number } {
  return tileToWorld(area.defaultSpawn)
}