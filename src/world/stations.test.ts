import { describe, expect, it } from 'vitest'
import { getCraftStation } from '../crafting/stations'
import {
  VILLAGE_CHESTS,
  VILLAGE_ITEMS,
  VILLAGE_MAP,
  VILLAGE_NPCS,
  VILLAGE_PORTALS,
  VILLAGE_SPAWN,
  VILLAGE_STATIONS,
} from './maps'
import { findMapViolations } from './mapRules'

describe('village crafting stations', () => {
  it('all reference a known station', () => {
    for (const station of VILLAGE_STATIONS) {
      expect(getCraftStation(station.stationId), station.stationId).toBeDefined()
    }
  })

  it('stand on walkable village tiles reachable from the spawn', () => {
    for (const station of VILLAGE_STATIONS) {
      const violations = findMapViolations(VILLAGE_MAP, {
        spawn: VILLAGE_SPAWN,
        npcs: [],
        portals: [],
        items: [{ itemId: station.stationId, x: station.x, y: station.y }],
      })
      expect(violations, station.stationId).toEqual([])
    }
  })

  it('never double up or sit on another occupied tile', () => {
    const occupied = new Set<string>()
    for (const npc of VILLAGE_NPCS) occupied.add(`${npc.x},${npc.y}`)
    for (const portal of VILLAGE_PORTALS) occupied.add(`${portal.x},${portal.y}`)
    for (const chest of VILLAGE_CHESTS) occupied.add(`${chest.x},${chest.y}`)
    for (const item of VILLAGE_ITEMS) occupied.add(`${item.x},${item.y}`)

    const seen = new Set<string>()
    for (const station of VILLAGE_STATIONS) {
      const key = `${station.x},${station.y}`
      expect(seen.has(key), station.stationId).toBe(false)
      expect(occupied.has(key), station.stationId).toBe(false)
      seen.add(key)
    }
  })

  it('never sit on an NPC', () => {
    const npcs = new Set(VILLAGE_NPCS.map((npc) => `${npc.x},${npc.y}`))
    for (const station of VILLAGE_STATIONS) {
      expect(npcs.has(`${station.x},${station.y}`), station.stationId).toBe(false)
    }
  })

  it('offer room to stand next to the workbench', () => {
    for (const station of VILLAGE_STATIONS) {
      const neighbours = [
        VILLAGE_MAP[station.y - 1]?.[station.x],
        VILLAGE_MAP[station.y + 1]?.[station.x],
        VILLAGE_MAP[station.y]?.[station.x - 1],
        VILLAGE_MAP[station.y]?.[station.x + 1],
      ]
      expect(neighbours, station.stationId).toContain('-')
    }
  })
})
