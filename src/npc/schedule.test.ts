import { describe, expect, it } from 'vitest'
import { generateForestMap } from '../world/forestGen'
import {
  FOREST_NPCS,
  PLAINS_MAP,
  PLAINS_NPCS,
  VILLAGE_MAP,
  VILLAGE_NPCS,
} from '../world/maps'
import type { AreaNpcPlacement } from '../world/maps'
import { VILLAGE_ROOMS } from '../world/rooms'
import type { AreaRoom } from '../world/rooms'
import { getNpcById } from '../story/npcs'
import { isBodyWalkable } from './path'
import { NPC_ROUTES, getNpcRoute } from './routes'
import { npcPoseAt } from './schedule'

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

function rowsFor(areaId: string): readonly string[] {
  const rows = AREA_ROWS[areaId]
  expect(rows, `no map for area '${areaId}'`).toBeDefined()
  return rows!
}

function roomsFor(areaId: string): readonly AreaRoom[] {
  return AREA_ROOMS[areaId] ?? []
}

describe('daily NPC schedule poses', () => {
  it('is deterministic and finite for any clock value', () => {
    for (const route of NPC_ROUTES) {
      const rows = rowsFor(route.areaId)
      const rooms = roomsFor(route.areaId)
      for (const minute of [0, 360, 600.5, 1234.25, 2000, -10, Number.NaN]) {
        const pose = npcPoseAt(route, rows, rooms, minute)
        expect(Number.isFinite(pose.x) && Number.isFinite(pose.y)).toBe(true)
        expect(Number.isFinite(pose.vx) && Number.isFinite(pose.vy)).toBe(true)
        expect(pose).toEqual(npcPoseAt(route, rows, rooms, minute))
      }
    }
  })

  it('dwells exactly at every stop when the clock reaches it', () => {
    for (const route of NPC_ROUTES) {
      const rows = rowsFor(route.areaId)
      const rooms = roomsFor(route.areaId)
      for (const stop of route.stops) {
        const pose = npcPoseAt(route, rows, rooms, stop.atMinute)
        expect(pose.tile, `${route.npcId} at ${stop.atMinute}`).toEqual(stop.tile)
        expect(pose.moving).toBe(false)
        expect(pose.x).toBeCloseTo((stop.tile.x + 0.5) * 16)
        expect(pose.y).toBeCloseTo((stop.tile.y + 0.5) * 16)
      }
    }
  })

  it('puts each routed NPC at their posted tile at shift start and end', () => {
    for (const route of NPC_ROUTES) {
      const rows = rowsFor(route.areaId)
      const rooms = roomsFor(route.areaId)
      const placement = AREA_NPCS[route.areaId]?.find((npc) => npc.npcId === route.npcId)
      expect(placement, `${route.npcId} has no placement in '${route.areaId}'`).toBeDefined()
      if (!placement) continue
      const hours = getNpcById(placement.npcId)!.activeHours
      const start = hours?.start ?? 0
      const end = hours
        ? ((hours.end - 1) % MINUTES_PER_DAY + MINUTES_PER_DAY) % MINUTES_PER_DAY
        : MINUTES_PER_DAY - 1
      for (const minute of [start, end]) {
        const pose = npcPoseAt(route, rows, rooms, minute)
        expect(pose.tile, `${placement.npcId} at ${minute}`).toEqual({
          x: placement.x,
          y: placement.y,
        })
      }
    }
  })

  it('moves between stops with walkable positions and a direction', () => {
    const route = getNpcRoute('village', 'village-trader')!
    const rows = rowsFor(route.areaId)
    const rooms = roomsFor(route.areaId)
    const movingSamples: number[] = []
    for (let minute = 541; minute < 570; minute += 1) {
      const pose = npcPoseAt(route, rows, rooms, minute)
      expect(pose.moving).toBe(true)
      expect(isBodyWalkable(rows, pose.tile.x, pose.tile.y)).toBe(true)
      expect(['up', 'down', 'left', 'right']).toContain(pose.direction)
      if (!pose.doorJump) movingSamples.push(Math.hypot(pose.vx, pose.vy))
    }
    expect(movingSamples.length).toBeGreaterThan(20)
    expect(Math.min(...movingSamples)).toBeGreaterThan(0)
  })

  it('interpolates smoothly across the midnight wrap', () => {
    const route = getNpcRoute('village', 'night-watch')!
    const rows = rowsFor(route.areaId)
    const rooms = roomsFor(route.areaId)
    const before = npcPoseAt(route, rows, rooms, 1390)
    const after = npcPoseAt(route, rows, rooms, 1393)
    expect(before.moving).toBe(true)
    expect(after.moving).toBe(true)
    expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeGreaterThan(0)
    expect(npcPoseAt(route, rows, rooms, 1440)).toEqual(
      npcPoseAt(route, rows, rooms, 0),
    )
    expect(npcPoseAt(route, rows, rooms, 1438).tile).toEqual({ x: 50, y: 36 })
  })
})
