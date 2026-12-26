import { describe, expect, it } from 'vitest'
import {
  AREA_IDS,
  CAVE_PORTALS,
  FOREST_PORTALS,
  PLAINS_MAP,
  PLAINS_PORTALS,
  VILLAGE_MAP,
  VILLAGE_PORTALS,
  type Portal,
} from './maps'
import {
  PORTAL_HOUSE_CLEARANCE,
  PORTAL_MIN_SPACING,
  PORTAL_ROAD_REACH,
  findPortalClearanceViolations,
  findPortalViolations,
} from './portalRules'
import { CAVE_SKELETON, generateCaveMap } from './caveGen'
import { FOREST_SKELETON, generateForestMap } from './forestGen'

const PORTALS_BY_AREA: Readonly<Record<string, readonly Portal[]>> = {
  cave: CAVE_PORTALS,
  forest: FOREST_PORTALS,
  plains: PLAINS_PORTALS,
  village: VILLAGE_PORTALS,
}

const AREA_MAPS: Readonly<Record<string, readonly string[]>> = {
  cave: CAVE_SKELETON,
  forest: FOREST_SKELETON,
  plains: PLAINS_MAP,
  village: VILLAGE_MAP,
}

describe('portal placement rules', () => {
  it('passes for every authored area', () => {
    for (const areaId of AREA_IDS) {
      expect(findPortalViolations(
        areaId,
        AREA_MAPS[areaId] as readonly string[],
        PORTALS_BY_AREA[areaId] as readonly Portal[],
        AREA_MAPS,
        PORTALS_BY_AREA,
      ), areaId).toEqual([])
    }
  })

  it('passes for generated forest and cave rows across seeds', () => {
    for (const seed of [1, 7, 42, 1337, 20260]) {
      const maps: Readonly<Record<string, readonly string[]>> = {
        ...AREA_MAPS,
        forest: generateForestMap(seed),
        cave: generateCaveMap(seed),
      }
      for (const areaId of ['forest', 'cave']) {
        expect(findPortalViolations(
          areaId,
          maps[areaId] as readonly string[],
          PORTALS_BY_AREA[areaId] as readonly Portal[],
          maps,
          PORTALS_BY_AREA,
        ), `${areaId} seed ${seed}`).toEqual([])
      }
    }
  })

  it('flags a portal standing on a colliding tile', () => {
    const portals: readonly Portal[] = [
      { x: 0, y: 0, toAreaId: 'village', toSpawn: { x: 2, y: 37 }, label: 'Bad' },
    ]
    const maps = { ...AREA_MAPS, forest: FOREST_SKELETON }
    expect(findPortalViolations('forest', FOREST_SKELETON, portals, maps, {
      ...PORTALS_BY_AREA,
      forest: portals,
    })).toContainEqual({ kind: 'blocked-portal', areaId: 'forest', x: 0, y: 0 })
  })

  it('flags a toSpawn landing on a colliding tile', () => {
    const portals: readonly Portal[] = [
      { x: 62, y: 24, toAreaId: 'village', toSpawn: { x: 0, y: 0 }, label: 'Bad' },
    ]
    expect(findPortalViolations('forest', FOREST_SKELETON, portals, AREA_MAPS, {
      ...PORTALS_BY_AREA,
      forest: portals,
    })).toContainEqual({
      kind: 'blocked-spawn',
      areaId: 'forest',
      toAreaId: 'village',
      x: 0,
      y: 0,
    })
  })

  it('flags a portal without a reciprocal return', () => {
    const portals: readonly Portal[] = [
      { x: 30, y: 37, toAreaId: 'plains', toSpawn: { x: 10, y: 20 }, label: 'To the Amber Plains' },
    ]
    expect(findPortalViolations('village', VILLAGE_MAP, portals, AREA_MAPS, {
      ...PORTALS_BY_AREA,
      village: portals,
    })).toContainEqual({
      kind: 'missing-return',
      areaId: 'village',
      toAreaId: 'plains',
      x: 30,
      y: 37,
    })
  })

  it('keeps every waystone on a cobble plaza off the road', () => {
    for (const seed of [1, 7, 42, 1337, 20260]) {
      const maps: Readonly<Record<string, readonly string[]>> = {
        ...AREA_MAPS,
        forest: generateForestMap(seed),
        cave: generateCaveMap(seed),
      }
      for (const areaId of AREA_IDS) {
        if (areaId === 'cave') continue
        for (const portal of PORTALS_BY_AREA[areaId] as readonly Portal[]) {
          expect(
            maps[areaId]?.[portal.y]?.[portal.x],
            `${areaId} ${portal.x},${portal.y} seed ${seed}`,
          ).toBe('=')
        }
      }
    }
  })

  it('keeps every waystone clear of buildings and beside a road', () => {
    for (const seed of [1, 7, 42, 1337, 20260]) {
      const maps: Readonly<Record<string, readonly string[]>> = {
        ...AREA_MAPS,
        forest: generateForestMap(seed),
        cave: generateCaveMap(seed),
      }
      for (const areaId of AREA_IDS) {
        if (areaId === 'cave') continue
        expect(
          findPortalClearanceViolations(
            areaId,
            maps[areaId] as readonly string[],
            PORTALS_BY_AREA[areaId] as readonly Portal[],
          ),
          `${areaId} seed ${seed}`,
        ).toEqual([])
      }
    }
    expect(PORTAL_HOUSE_CLEARANCE).toBe(2)
    expect(PORTAL_ROAD_REACH).toBe(2)
  })

  it('flags a waystone crowded against a building wall', () => {
    const rows = ['TTTTTTTTTTT', 'T---------T', 'Tww.......T', 'Tww=......T', 'TTTTTTTTTTT']
    const portals: readonly Portal[] = [
      { x: 3, y: 3, toAreaId: 'plains', toSpawn: { x: 61, y: 18 }, label: 'Crowded' },
    ]
    expect(findPortalClearanceViolations('village', rows, portals)).toEqual([
      { kind: 'near-building', areaId: 'village', x: 3, y: 3, distance: 1 },
    ])
  })

  it('flags a waystone stranded away from any road', () => {
    const rows = ['TTTTTTTTTTT', 'T---------T', 'T.........T', 'T.........T', 'T..=......T', 'TTTTTTTTTTT']
    const portals: readonly Portal[] = [
      { x: 3, y: 4, toAreaId: 'forest', toSpawn: { x: 2, y: 2 }, label: 'Stranded' },
    ]
    expect(findPortalClearanceViolations('test', rows, portals)).toEqual([
      { kind: 'far-from-road', areaId: 'test', x: 3, y: 4 },
    ])
  })

  it('flags two portals closer than the minimum spacing', () => {
    const portals: readonly Portal[] = [
      ...VILLAGE_PORTALS,
      { x: 2, y: 41, toAreaId: 'plains', toSpawn: { x: 2, y: 20 }, label: 'Crowded' },
    ]
    expect(findPortalViolations('village', VILLAGE_MAP, portals, AREA_MAPS, {
      ...PORTALS_BY_AREA,
      village: portals,
    })).toContainEqual({
      kind: 'too-close',
      areaId: 'village',
      first: 'To the Thornwood',
      second: 'Crowded',
      distance: 2,
    })
    expect(PORTAL_MIN_SPACING).toBe(8)
  })
})
