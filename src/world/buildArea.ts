import type Phaser from 'phaser'
import type { AreaDefinition } from './areas'
import {
  getAreaById,
  getAreaSize,
  parseAreaMap,
  resolveAreaChests,
  resolveAreaRows,
  tileToWorld,
} from './areas'
import type { NpcRoutinePose } from '../npc'
import { getNpcById } from '../story'
import { getCraftStation } from '../crafting'
import { getItemById } from '../inventory'
import { npcSpriteKey } from '../art/npcs'
import {
  doorFacadeTextureKey,
  portalPlinthTextureKey,
  roofSheetTextureKey,
  tileTextureKey,
  wallBandTextureKey,
  waystoneTextureKey,
} from '../art/tiles'
import { chopFlagKey, getProgressFlag, mineFlagKey, pickupFlagKey } from './progress'
import { roofFootprintForRoom, roomIdAt, wallBandForRoom } from './roofRules'
import { detailTileIndex } from './terrainDetail'
import {
  COLLIDING_TILE_FRAMES,
  MINED_OUT_INDEX,
  STUMP_TILE_INDEX,
  TILESET_KEY,
  TILE_SIZE,
  TREE_TRUNK_INDEX,
  baseTileIndex,
  ensureTileset,
  isOreNodeTile,
  toCssColor,
} from './tileset'

export const TERRAIN_TILESET_NAME = 'terrain'

const Y_SORT_MIN_DEPTH = 1
const Y_SORT_SPAN = 5
const Y_SORT_REFERENCE_HEIGHT = 64 * TILE_SIZE

export function depthForY(y: number): number {
  const clamped = Math.max(0, Math.min(Y_SORT_REFERENCE_HEIGHT, y))
  return Y_SORT_MIN_DEPTH + (clamped / Y_SORT_REFERENCE_HEIGHT) * Y_SORT_SPAN
}

export interface AreaRoofMarker {
  roomId: string
  x: number
  y: number
  width: number
  height: number
  object: Phaser.GameObjects.TileSprite
  walls: readonly Phaser.GameObjects.TileSprite[]
  facades: readonly Phaser.GameObjects.Image[]
}

export interface AreaNpcMarker {
  npcId: string
  name: string
  x: number
  y: number
  /** Room whose interior this NPC belongs to; null when outdoors. */
  roomId: string | null
  /** The rendered sprite, kept so schedule changes can hide/show it. */
  object: Phaser.GameObjects.Sprite
  /** Arcade body, so an escorted NPC can be steered without leaving terrain. */
  body: Phaser.Physics.Arcade.Body
  /** The rendered name label, kept so schedule changes can hide/show it. */
  label: Phaser.GameObjects.Text
  /** Whether the NPC is currently on the clock's schedule. */
  scheduleActive: boolean
  /** Current clock-driven routine pose, when the NPC follows a daily route. */
  motion?: NpcRoutinePose | undefined
}

/** Pixel positions keyed by NPC id; used to restore an escorted NPC mid-area. */
export type NpcPlacementOverrides = Readonly<Record<string, { x: number; y: number }>>

export interface AreaPortalMarker {
  toAreaId: string
  toAreaName: string
  toSpawnPx: { x: number; y: number }
  label: string
  x: number
  y: number
}

export interface AreaStationMarker {
  stationId: string
  name: string
  x: number // px
  y: number // px
  roomId: string | null
  /** The rendered placeholder, kept so the scene can hint at it. */
  object: Phaser.GameObjects.Image
  label: Phaser.GameObjects.Text
}

export interface AreaItemMarker {
  itemId: string
  name: string
  /** Units still lying on the ground; decremented by partial pickups. */
  quantity: number
  x: number // px
  y: number // px
  /** The rendered placeholder, so a pickup can take it off the map. */
  object: Phaser.GameObjects.Rectangle
  /** Progress flag to record once the stack is fully collected; null = respawns. */
  flagKey: string | null
}

export interface AreaChestMarker {
  chestId: string
  /** Items to give when opened */
  loot: readonly { itemId: string; quantity?: number }[]
  x: number // px
  y: number // px
  roomId: string | null
  /** The rendered placeholder, so opening removes it. */
  object: Phaser.GameObjects.Image
  /** Progress flag to record once opened; null = respawns. */
  flagKey: string | null
}

function areaSeed(areaId: string): number {
  let seed = 2166136261
  for (let index = 0; index < areaId.length; index += 1) {
    seed = Math.imul(seed ^ areaId.charCodeAt(index), 16777619) >>> 0
  }
  return seed
}

export function buildTerrain(
  scene: Phaser.Scene,
  area: AreaDefinition,
): Phaser.Tilemaps.TilemapLayerBase {
  ensureTileset(scene)

  const rows = resolveAreaRows(area)
  const seed = areaSeed(area.id)
  const data = parseAreaMap(rows).map((row, y) =>
    row.map((base, x) => detailTileIndex(base, rows[y][x], x, y, rows, seed)),
  )
  const map = scene.make.tilemap({
    data,
    tileWidth: TILE_SIZE,
    tileHeight: TILE_SIZE,
  })

  const tileset = map.addTilesetImage(
    TERRAIN_TILESET_NAME,
    TILESET_KEY,
    TILE_SIZE,
    TILE_SIZE,
  )
  if (!tileset) {
    throw new Error(`Could not attach tileset '${TILESET_KEY}' for area '${area.id}'`)
  }

  const layer = map.createLayer(0, tileset, 0, 0)
  if (!layer) {
    throw new Error(`Could not create terrain layer for area '${area.id}'`)
  }

  layer.setCollision([...COLLIDING_TILE_FRAMES], true, true)

  // Trees felled in a previous session come back as stumps, and ore nodes
  // mined out come back as walkable pockets, so the map reads identically to
  // the live `putTileAt` changes made when chopping or mining.
  for (let y = 0; y < data.length; y += 1) {
    const row = data[y]
    for (let x = 0; x < row.length; x += 1) {
      if (baseTileIndex(row[x]) === TREE_TRUNK_INDEX) {
        if (getProgressFlag(chopFlagKey(area.id, x, y))) {
          layer.putTileAt(STUMP_TILE_INDEX, x, y)
        }
      } else if (isOreNodeTile(row[x])) {
        if (getProgressFlag(mineFlagKey(area.id, x, y))) {
          layer.putTileAt(MINED_OUT_INDEX, x, y)
        }
      }
    }
  }

  const size = getAreaSize(area)
  scene.cameras.main.setBackgroundColor(toCssColor(area.backgroundColor))
  scene.physics.world.setBounds(0, 0, size.width, size.height)
  scene.cameras.main.setBounds(0, 0, size.width, size.height)

  return layer
}

export function buildRoofs(
  scene: Phaser.Scene,
  area: AreaDefinition,
): AreaRoofMarker[] {
  const rooms = area.rooms ?? []
  if (rooms.length === 0) return []
  const rows = resolveAreaRows(area)

  return rooms.map((room) => {
    const footprint = roofFootprintForRoom(room, rows)
    const x = footprint.x * TILE_SIZE
    const y = footprint.y * TILE_SIZE
    const width = footprint.width * TILE_SIZE
    const height = footprint.height * TILE_SIZE
    const depth = depthForY(y + height - TILE_SIZE / 2)

    const object = scene.add
      .tileSprite(x, y, width, height, roofSheetTextureKey())
      .setOrigin(0, 0)
      .setDepth(depth)

    const band = wallBandForRoom(room, rows)
    const walls = [
      scene.add
        .tileSprite(
          band.x * TILE_SIZE,
          band.y * TILE_SIZE,
          band.width * TILE_SIZE,
          TILE_SIZE,
          wallBandTextureKey(),
        )
        .setOrigin(0, 0)
        .setDepth(depth + 0.01),
    ]

    const facades = room.doors.map((door) =>
      scene.add
        .image(door.x * TILE_SIZE, door.y * TILE_SIZE, doorFacadeTextureKey())
        .setOrigin(0, 0)
        .setDisplaySize(TILE_SIZE, TILE_SIZE)
        .setDepth(depth + 0.02),
    )

    return { roomId: room.id, x, y, width, height, object, walls, facades }
  })
}

export function buildMarkers(
  scene: Phaser.Scene,
  area: AreaDefinition,
  terrain?: Phaser.Tilemaps.TilemapLayerBase,
  overrides?: NpcPlacementOverrides,
): AreaNpcMarker[] {
  return area.npcs.flatMap((placement) => {
    const npc = getNpcById(placement.npcId)
    if (!npc) {
      throw new Error(
        `Area '${area.id}' places unknown npc '${placement.npcId}' at ${placement.x},${placement.y}`,
      )
    }

    const override = overrides?.[placement.npcId]
    const { x, y } = override ? { x: override.x, y: override.y } : tileToWorld(placement)

    const object = scene.add.sprite(x, y, npcSpriteKey(npc.role), 0)
    object.setOrigin(0.5, 0.8)
    object.setDepth(2)
    object.setDisplaySize(28, 42)

    scene.physics.add.existing(object)
    const body = object.body as Phaser.Physics.Arcade.Body
    body.setSize(14, 12)
    body.setOffset(1, 11)
    body.setCollideWorldBounds(true)
    if (terrain) scene.physics.add.collider(object, terrain)

    const label = scene.add
      .text(x, y + 14, npc.name, { color: '#ffd27f', fontSize: '12px' })
      .setOrigin(0.5, 0)
      .setDepth(2)

    const roomId = roomIdAt(area.rooms ?? [], Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE))

    return [{ npcId: npc.id, name: npc.name, x, y, roomId, object, label, body, scheduleActive: true, motion: undefined }]
  })
}

export function buildPortals(
  scene: Phaser.Scene,
  area: AreaDefinition,
): AreaPortalMarker[] {
  return area.portals.map((portal) => {
    const destination = getAreaById(portal.toAreaId)

    const { x, y } = tileToWorld(portal)

    const plinth = scene.add
      .image(x, y + 2, portalPlinthTextureKey())
      .setDisplaySize(32, 32)
      .setDepth(depthForY(y) - 0.05)
      .setAlpha(0.96)

    const stone = scene.add
      .image(x, y - 8, waystoneTextureKey())
      .setOrigin(0.5, 0.8)
      .setDisplaySize(28, 36)
      .setDepth(depthForY(y - 8))

    scene.add
      .text(x, y + 18, portal.label, {
        color: '#f7ecd0',
        fontSize: '11px',
        backgroundColor: '#221c0f',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5, 0)
      .setDepth(depthForY(y - 8) + 0.02)

    // Nudge the stone into a gentle idle pulse so the waystone reads alive
    // without adding a gameplay hint dependency.
    scene.tweens.add({
      targets: stone,
      y: y - 10,
      alpha: 0.92,
      duration: 1200 + (portal.x % 5) * 90,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    })
    scene.tweens.add({
      targets: plinth,
      alpha: 0.84,
      duration: 900 + (portal.y % 4) * 110,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    })

    return {
      toAreaId: destination.id,
      toAreaName: destination.name,
      toSpawnPx: tileToWorld(portal.toSpawn),
      label: portal.label,
      x,
      y,
    }
  })
}

/**
 * Places the area's crafting stations as labelled placeholders. Unknown station
 * ids throw at `create()` time, same philosophy as unknown npc or item ids.
 */
export function buildStations(
  scene: Phaser.Scene,
  area: AreaDefinition,
): AreaStationMarker[] {
  return (area.stations ?? []).flatMap((placement) => {
    const station = getCraftStation(placement.stationId)
    if (!station) {
      throw new Error(
        `Area '${area.id}' places unknown station '${placement.stationId}' at ${placement.x},${placement.y}`,
      )
    }

    const { x, y } = tileToWorld(placement)

    const textureKey = tileTextureKey(station.id === 'forge' ? 'forge' : 'workbench')
    const object = scene.add
      .image(x, y, textureKey)
      .setDisplaySize(26, 20)
      .setDepth(1)

    const label = scene.add
      .text(x, y + 12, station.name, { color: '#ffd27f', fontSize: '11px' })
      .setOrigin(0.5, 0)
      .setDepth(2)

    const roomId = roomIdAt(area.rooms ?? [], Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE))

    return [{ stationId: station.id, name: station.name, x, y, roomId, object, label }]
  })
}

/**
 * Renders every item lying in the area as a one-tile placeholder in the item's
 * own colour. Unknown item ids throw at `create()` time, same philosophy as an
 * unknown npc id in `buildMarkers`.
 */
export function buildItems(
  scene: Phaser.Scene,
  area: AreaDefinition,
): AreaItemMarker[] {
  return (area.items ?? []).flatMap((placement) => {
    const item = getItemById(placement.itemId)
    if (!item) {
      throw new Error(
        `Area '${area.id}' places unknown item '${placement.itemId}' at ${placement.x},${placement.y}`,
      )
    }

    const flagKey = placement.onceFlag
      ? pickupFlagKey(area.id, placement.itemId, placement.x, placement.y)
      : null
    if (flagKey && getProgressFlag(flagKey)) return []

    const { x, y } = tileToWorld(placement)

    const object = scene.add
      .rectangle(x, y, 16, 16, item.icon.color)
      .setStrokeStyle(2, 0x221c0f)
      .setDepth(1)

    return {
      itemId: item.id,
      name: item.name,
      quantity: placement.quantity ?? 1,
      x,
      y,
      object,
      flagKey,
    }
  })
}

export function buildChests(
  scene: Phaser.Scene,
  area: AreaDefinition,
): AreaChestMarker[] {
  return resolveAreaChests(area).flatMap((placement) => {
    for (const loot of placement.loot) {
      const item = getItemById(loot.itemId)
      if (!item) {
        throw new Error(
          `Area '${area.id}' chest '${placement.chestId}' places unknown item '${loot.itemId}'`,
        )
      }
    }

    const flagKey = placement.onceFlag ? `chest:${area.id}:${placement.chestId}` : null
    if (flagKey && getProgressFlag(flagKey)) return []

    const { x, y } = tileToWorld(placement)

    const object = scene.add
      .image(x, y, tileTextureKey('chest'))
      .setDisplaySize(18, 18)
      .setDepth(1)

    const roomId = roomIdAt(area.rooms ?? [], Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE))

    return {
      chestId: placement.chestId,
      loot: placement.loot,
      x,
      y,
      roomId,
      object,
      flagKey,
    }
  })
}
