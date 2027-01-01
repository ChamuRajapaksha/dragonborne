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
import { getNpcById, isNpcActive } from '../story/npcs'
import { findNpcPath, isBodyWalkable } from './path'
import { NPC_ROUTES, getNpcRoute } from './routes'

const MINUTES_PER_DAY = 1440
const FOREST_SEED = 4242

const AREA_ROWS: Readonly<Record<string, readonly string[]>> = {
  forest: generateForestMap(FOREST_SEED),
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

describe('daily NPC routes', () => {
  it('gives every placed NPC a unique daily route', () => {
    const routed = new Set(NPC_ROUTES.map((route) => `${route.areaId}:${route.npcId}`))
    expect(routed.size).toBe(NPC_ROUTES.length)
    for (const [areaId, placements] of Object.entries(AREA_NPCS)) {
      for (const npc of placements) {
        expect(routed.has(`${areaId}:${npc.npcId}`), `${areaId}:${npc.npcId}`).toBe(true)
      }
    }
    expect(getNpcRoute('forest', 'village-smith')).toBeNull()
  })

  it('keeps stops sorted, in range and distinct from their predecessor', () => {
    for (const route of NPC_ROUTES) {
      let previous = -1
      for (const stop of route.stops) {
        expect(stop.atMinute, `${route.npcId} minute`).toBeGreaterThan(previous)
        expect(stop.atMinute).toBeLessThan(MINUTES_PER_DAY)
        expect(stop.label.trim().length, `${route.npcId} stop label`).toBeGreaterThan(0)
        previous = stop.atMinute
      }
      expect(route.stops[0]!.atMinute).toBe(0)
      expect(
        route.stops.some(
          (stop) =>
            stop.tile.x !== route.stops[0]!.tile.x || stop.tile.y !== route.stops[0]!.tile.y,
        ),
        `${route.npcId} leaves their post during the day`,
      ).toBe(true)
    }
  })

  it('places every stop on a body-walkable tile in its area', () => {
    for (const route of NPC_ROUTES) {
      const rows = rowsFor(route.areaId)
      for (const stop of route.stops) {
        expect(
          isBodyWalkable(rows, stop.tile.x, stop.tile.y),
          `${route.npcId} '${stop.label}' at ${stop.tile.x},${stop.tile.y}`,
        ).toBe(true)
      }
    }
  })

  it('has a valid walkable path between every pair of consecutive stops', () => {
    for (const route of NPC_ROUTES) {
      const rows = rowsFor(route.areaId)
      const rooms = roomsFor(route.areaId)
      for (let i = 1; i < route.stops.length; i += 1) {
        const path = findNpcPath(
          rows,
          rooms,
          route.stops[i - 1]!.tile,
          route.stops[i]!.tile,
        )
        expect(path, `${route.npcId} ${i - 1} → ${i}`).not.toBeNull()
      }
      const wrapPath = findNpcPath(
        rows,
        rooms,
        route.stops[route.stops.length - 1]!.tile,
        route.stops[0]!.tile,
      )
      expect(wrapPath, `${route.npcId} midnight wrap`).not.toBeNull()
    }
  })

  it('keeps every routed NPC at their posted tile at the start and end of their shift', () => {
    for (const route of NPC_ROUTES) {
      const placement = AREA_NPCS[route.areaId]?.find((npc) => npc.npcId === route.npcId)
      expect(placement, `${route.npcId} has no placement in '${route.areaId}'`).toBeDefined()
      if (!placement) continue
      const npc = getNpcById(placement.npcId)!
      const hours = npc.activeHours
      const start = hours?.start ?? 0
      const end = hours
        ? ((hours.end - 1) % MINUTES_PER_DAY + MINUTES_PER_DAY) % MINUTES_PER_DAY
        : MINUTES_PER_DAY - 1
      for (const minute of [start, end]) {
        let latest = route.stops[0]!
        for (const stop of route.stops) {
          if (stop.atMinute <= minute) latest = stop
        }
        expect(latest.tile, `${placement.npcId} at ${minute}`).toEqual({
          x: placement.x,
          y: placement.y,
        })
        expect(isNpcActive(npc, minute), `${placement.npcId} active at ${minute}`).toBe(true)
      }
    }
  })

  it('keeps forest routes walkable and connected across generated seeds', () => {
    const seeds = Array.from({ length: 20 }, (_, index) => index * 104729 + 17)
    const forestRoutes = NPC_ROUTES.filter((route) => route.areaId === 'forest')
    expect(forestRoutes.length).toBeGreaterThan(0)
    for (const seed of seeds) {
      const rows = generateForestMap(seed)
      for (const route of forestRoutes) {
        for (const stop of route.stops) {
          expect(
            isBodyWalkable(rows, stop.tile.x, stop.tile.y),
            `seed ${seed} ${route.npcId} '${stop.label}'`,
          ).toBe(true)
        }
        for (let i = 1; i < route.stops.length; i += 1) {
          expect(
            findNpcPath(rows, [], route.stops[i - 1]!.tile, route.stops[i]!.tile),
            `seed ${seed} ${route.npcId} ${i - 1} → ${i}`,
          ).not.toBeNull()
        }
        expect(
          findNpcPath(
            rows,
            [],
            route.stops[route.stops.length - 1]!.tile,
            route.stops[0]!.tile,
          ),
          `seed ${seed} ${route.npcId} midnight wrap`,
        ).not.toBeNull()
      }
    }
  })
})
