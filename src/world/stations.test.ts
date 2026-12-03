import { describe, expect, it } from 'vitest'
import { getCraftStation } from '../crafting/stations'
import { VILLAGE_MAP, VILLAGE_SPAWN, VILLAGE_STATIONS } from './maps'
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
