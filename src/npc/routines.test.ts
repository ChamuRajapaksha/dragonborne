import { describe, expect, it } from 'vitest'
import { generateForestMap } from '../world/forestGen'
import { FOREST_NPCS, PLAINS_MAP, PLAINS_NPCS, VILLAGE_MAP, VILLAGE_NPCS } from '../world/maps'
import type { AreaNpcPlacement, TilePoint } from '../world/maps'
import { VILLAGE_ROOMS } from '../world/rooms'
import type { AreaRoom } from '../world/rooms'
import { NPC_ROUTES } from './routes'
import type { NpcRoute } from './routes'
import { npcPoseAt } from './schedule'
import { isBodyWalkable } from './path'

const MINUTES_PER_DAY = 1440

const AREA_ROWS: Readonly<Record<string, readonly string[]>> = {
  forest: generateForestMap(4242),
  village: VILLAGE_MAP,
  plains: PLAINS_MAP,
}

const AREA_ROOMS: Readonly<Record<string, readonly AreaRoom[]>> = {
  forest: [],
  village: VILLAGE_ROOMS,
  plains: [],
}

const AREA_NPCS: Readonly<Record<string, readonly AreaNpcPlacement[]>> = {
  forest: FOREST_NPCS,
  village: VILLAGE_NPCS,
  plains: PLAINS_NPCS,
}

function contextFor(route: NpcRoute): {
  rows: readonly string[]
  rooms: readonly AreaRoom[]
  post: TilePoint
} {
  const rows = AREA_ROWS[route.areaId]
  const post = AREA_NPCS[route.areaId]?.find((npc) => npc.npcId === route.npcId)
  expect(rows, `no map for '${route.areaId}'`).toBeDefined()
  expect(post, `no placement for '${route.areaId}:${route.npcId}'`).toBeDefined()
  return { rows: rows!, rooms: AREA_ROOMS[route.areaId] ?? [], post: post! }
}

describe('integrated NPC daily routines', () => {
  it('moves every placed NPC away from their post during the day', () => {
    for (const route of NPC_ROUTES) {
      const { rows, rooms, post } = contextFor(route)
      let moved = false
      for (let minute = 0; minute < MINUTES_PER_DAY; minute += 5) {
        const pose = npcPoseAt(route, rows, rooms, minute)
        if (pose.moving && (pose.x !== (post.x + 0.5) * 16 || pose.y !== (post.y + 0.5) * 16)) {
          moved = true
          break
        }
      }
      expect(moved, `${route.areaId}:${route.npcId} never walks`).toBe(true)
    }
  })

  it('keeps every interpolated pose finite and on a body-walkable tile', () => {
    for (const route of NPC_ROUTES) {
      const { rows, rooms } = contextFor(route)
      for (let minute = 0; minute < MINUTES_PER_DAY; minute += 10) {
        const pose = npcPoseAt(route, rows, rooms, minute)
        expect(Number.isFinite(pose.x) && Number.isFinite(pose.y), `${route.npcId} ${minute}`).toBe(
          true,
        )
        expect(
          isBodyWalkable(rows, pose.tile.x, pose.tile.y),
          `${route.npcId} ${minute} at ${pose.tile.x},${pose.tile.y}`,
        ).toBe(true)
        expect(['up', 'down', 'left', 'right']).toContain(pose.direction)
      }
    }
  })

  it('crosses room doors cleanly for routed villagers', () => {
    const route = NPC_ROUTES.find((entry) => entry.npcId === 'village-herbalist')!
    const { rows, rooms } = contextFor(route)
    let doorJumps = 0
    for (let minute = 600; minute <= 660; minute += 1) {
      const pose = npcPoseAt(route, rows, rooms, minute)
      expect(isBodyWalkable(rows, pose.tile.x, pose.tile.y), `minute ${minute}`).toBe(true)
      if (pose.doorJump) doorJumps += 1
    }
    expect(doorJumps).toBeGreaterThan(0)
  })
})
