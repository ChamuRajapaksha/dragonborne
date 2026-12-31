import { describe, expect, it } from 'vitest'
import { VILLAGE_NPCS, VILLAGE_MAP } from '../world/maps'
import { VILLAGE_ROOMS } from '../world/rooms'
import { getNpcById, isNpcActive } from '../story/npcs'
import { findNpcPath, isBodyWalkable } from './path'
import { NPC_ROUTES, getNpcRoute } from './routes'

const MINUTES_PER_DAY = 1440

describe('daily NPC routes', () => {
  it('covers every main village NPC with unique ids', () => {
    expect(NPC_ROUTES).toHaveLength(VILLAGE_NPCS.length)
    expect(new Set(NPC_ROUTES.map((route) => route.npcId)).size).toBe(NPC_ROUTES.length)
    for (const npc of VILLAGE_NPCS) {
      expect(getNpcRoute('village', npc.npcId), npc.npcId).not.toBeNull()
    }
    expect(getNpcRoute('forest', 'village-smith')).toBeNull()
  })

  it('keeps stops sorted, in range and distinct from their predecessor', () => {
    for (const route of NPC_ROUTES) {
      let previous = -1
      for (const stop of route.stops) {
        expect(stop.atMinute, `${route.npcId} minute`).toBeGreaterThan(previous)
        expect(stop.atMinute).toBeLessThan(MINUTES_PER_DAY)
        previous = stop.atMinute
      }
      expect(route.stops[0]!.atMinute).toBe(0)
      expect(route.stops.some((stop) => stop.tile !== route.stops[0]!.tile)).toBe(true)
    }
  })

  it('places every stop on a body-walkable village tile', () => {
    for (const route of NPC_ROUTES) {
      for (const stop of route.stops) {
        expect(
          isBodyWalkable(VILLAGE_MAP, stop.tile.x, stop.tile.y),
          `${route.npcId} '${stop.label}' at ${stop.tile.x},${stop.tile.y}`,
        ).toBe(true)
      }
    }
  })

  it('has a valid walkable path between every pair of consecutive stops', () => {
    for (const route of NPC_ROUTES) {
      for (let i = 1; i < route.stops.length; i += 1) {
        const path = findNpcPath(
          VILLAGE_MAP,
          VILLAGE_ROOMS,
          route.stops[i - 1]!.tile,
          route.stops[i]!.tile,
        )
        expect(path, `${route.npcId} ${i - 1} → ${i}`).not.toBeNull()
      }
      const wrapPath = findNpcPath(
        VILLAGE_MAP,
        VILLAGE_ROOMS,
        route.stops[route.stops.length - 1]!.tile,
        route.stops[0]!.tile,
      )
      expect(wrapPath, `${route.npcId} midnight wrap`).not.toBeNull()
    }
  })

  it('keeps every NPC at their posted tile at the start and end of their shift', () => {
    for (const placement of VILLAGE_NPCS) {
      const route = getNpcRoute('village', placement.npcId)!
      const npc = getNpcById(placement.npcId)!
      const hours = npc.activeHours!
      const start = hours.start
      const end = ((hours.end - 1) % MINUTES_PER_DAY + MINUTES_PER_DAY) % MINUTES_PER_DAY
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
})
