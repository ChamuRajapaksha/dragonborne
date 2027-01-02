import { describe, expect, it } from 'vitest'
import {
  FOREST_CORRIDOR_ROWS,
  FOREST_HEIGHT,
  FOREST_SKELETON,
  FOREST_WIDTH,
  generateForestMap,
  isReservedForestTile,
} from './forestGen'
import { findMapViolations, unreachedTiles } from './mapRules'
import {
  FOREST_CHESTS,
  FOREST_ITEMS,
  FOREST_NPCS,
  FOREST_PORTALS,
  FOREST_SPAWN,
  VILLAGE_MAP,
} from './maps'

const FOREST_PLACEMENTS = {
  spawn: FOREST_SPAWN,
  npcs: FOREST_NPCS,
  portals: FOREST_PORTALS,
  items: FOREST_ITEMS,
  chests: FOREST_CHESTS,
}

const AREA_MAPS = {
  forest: FOREST_SKELETON,
  village: VILLAGE_MAP,
}

const FOREST_MAIN_PATH = {
  label: 'main path',
  fromRow: 23,
  toRow: 25,
  fromCol: 2,
  toCol: 61,
}

describe('forest skeleton', () => {
  it('is a uniform 64x48 grid of known characters', () => {
    expect(FOREST_SKELETON).toHaveLength(FOREST_HEIGHT)
    expect(findMapViolations(FOREST_SKELETON)).toEqual([])
    for (const row of FOREST_SKELETON) expect(row).toHaveLength(FOREST_WIDTH)
  })

  it('keeps every fixed placement walkable and reachable', () => {
    expect(findMapViolations(FOREST_SKELETON, FOREST_PLACEMENTS, { areaMaps: AREA_MAPS })).toEqual(
      [],
    )
  })

  it('keeps the main corridor free of colliding tiles', () => {
    expect(findMapViolations(FOREST_SKELETON, undefined, { corridors: [FOREST_MAIN_PATH] })).toEqual(
      [],
    )
  })

  it('reaches the spawn with the 2x2 player body', () => {
    expect(FOREST_SKELETON[24]?.[11]).toBe('-')
    expect(FOREST_SKELETON[23]?.[11]).toBe('-')
    expect(FOREST_SKELETON[24]?.[10]).toBe('-')
    expect(FOREST_SKELETON[23]?.[10]).toBe('-')
  })
})

describe('forest reserved tiles', () => {
  it('reserves the corridor rows across the whole run', () => {
    expect(FOREST_CORRIDOR_ROWS).toEqual([23, 24, 25])
    for (const row of FOREST_CORRIDOR_ROWS) {
      expect(isReservedForestTile(2, row)).toBe(true)
      expect(isReservedForestTile(45, row)).toBe(true)
    }
  })

  it('reserves a one-tile margin around the fixed placements', () => {
    expect(isReservedForestTile(11, 24)).toBe(true) // spawn
    expect(isReservedForestTile(12, 23)).toBe(true) // spawn, diagonal margin
    expect(isReservedForestTile(17, 21)).toBe(true) // guide, diagonal margin
    expect(isReservedForestTile(33, 42)).toBe(true) // logging-camp chest
    expect(isReservedForestTile(63, 24)).toBe(true) // portal column
  })

  it('leaves open grass free for groves', () => {
    expect(isReservedForestTile(18, 22)).toBe(false)
    expect(isReservedForestTile(45, 10)).toBe(false)
    expect(isReservedForestTile(30, 40)).toBe(false)
  })
})

describe('generateForestMap', () => {
  it('returns a uniform 64x48 grid of known characters', () => {
    const rows = generateForestMap(42)
    expect(rows).toHaveLength(FOREST_HEIGHT)
    for (const row of rows) expect(row).toHaveLength(FOREST_WIDTH)
    expect(findMapViolations(rows)).toEqual([])
  })

  it('produces the identical layout for the same seed', () => {
    expect(generateForestMap(1234)).toEqual(generateForestMap(1234))
  })

  it('scatters a different layout for every seed', () => {
    const first = generateForestMap(1)
    const second = generateForestMap(2)
    expect(first).not.toEqual(second)
    expect(first).not.toEqual([...FOREST_SKELETON])
  })

  it('never grows groves over the corridor or reserved placements', () => {
    const rows = generateForestMap(7)
    for (const row of FOREST_CORRIDOR_ROWS) {
      for (let x = 2; x <= 61; x += 1) {
        expect('-,.').toContain(rows[row]?.[x])
      }
    }
    expect(rows[24]?.[11]).toBe('-') // spawn
    expect(rows[22]?.[16]).toBe('.') // guide
  })
})

const TRUNK_SEEDS = [1, 2, 7, 42, 1337, 20260, 999983]

function countChar(rows: readonly string[], char: string): number {
  let count = 0
  for (const row of rows) {
    for (const cell of row) {
      if (cell === char) count += 1
    }
  }
  return count
}

describe('generated choppable trunks', () => {
  it('keeps the trunk count in the 30-45 band on every tested seed', () => {
    for (const seed of TRUNK_SEEDS) {
      const trunks = countChar(generateForestMap(seed), 't')
      expect(trunks).toBeGreaterThanOrEqual(30)
      expect(trunks).toBeLessThanOrEqual(45)
    }
  })

  it('never places a trunk on the world border', () => {
    for (const seed of TRUNK_SEEDS) {
      const rows = generateForestMap(seed)
      expect(rows[0]).not.toContain('t')
      expect(rows[FOREST_HEIGHT - 1]).not.toContain('t')
      for (const row of rows) {
        expect(row[0]).not.toBe('t')
        expect(row[FOREST_WIDTH - 1]).not.toBe('t')
      }
    }
  })

  it('keeps at least three tiles between trunk centers', () => {
    for (const seed of TRUNK_SEEDS) {
      const rows = generateForestMap(seed)
      const trunks: { x: number; y: number }[] = []
      rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x += 1) {
          if (row[x] === 't') trunks.push({ x, y })
        }
      })
      expect(trunks.length, `seed ${seed} trunk count`).toBeGreaterThanOrEqual(30)
      for (let index = 0; index < trunks.length; index += 1) {
        for (let other = index + 1; other < trunks.length; other += 1) {
          const distance = Math.max(
            Math.abs(trunks[index].x - trunks[other].x),
            Math.abs(trunks[index].y - trunks[other].y),
          )
          expect(distance, `seed ${seed} trunks ${index} and ${other}`).toBeGreaterThanOrEqual(3)
        }
      }
    }
  })
})

const LOOP_SEEDS = [3, 11, 42, 101, 2718, 31415, 65535, 777777, 20260, 999983]

describe('full-loop connectivity', () => {
  it('starts from a skeleton the 2x2 player body can fully cross', () => {
    expect(unreachedTiles(FOREST_SKELETON, FOREST_SPAWN)).toEqual([])
  })

  it('leaves every open tile reachable by the 2x2 player body on every tested seed', () => {
    for (const seed of LOOP_SEEDS) {
      expect(unreachedTiles(generateForestMap(seed), FOREST_SPAWN)).toEqual([])
    }
  })
})

const FRINGE_SEEDS = [1, 7, 42, 1337, 20260, 999983]

function touchesGrove(rows: readonly string[], x: number, y: number): boolean {
  const neighbours = [
    rows[y - 1]?.[x],
    rows[y + 1]?.[x],
    rows[y]?.[x - 1],
    rows[y]?.[x + 1],
  ]
  return neighbours.some((char) => char === 'T' || char === 't')
}

describe('tall grass fringes', () => {
  it('keeps every fringe tile touching a canopy or a trunk', () => {
    for (const seed of FRINGE_SEEDS) {
      const rows = generateForestMap(seed)
      for (let y = 0; y < FOREST_HEIGHT; y += 1) {
        for (let x = 0; x < FOREST_WIDTH; x += 1) {
          if (rows[y]?.[x] !== ',') continue
          expect(touchesGrove(rows, x, y), `seed ${seed} fringe at ${x},${y}`).toBe(true)
        }
      }
    }
  })

  it('produces some fringe on every tested seed', () => {
    for (const seed of FRINGE_SEEDS) {
      expect(countChar(generateForestMap(seed), ','), `seed ${seed}`).toBeGreaterThan(0)
    }
  })

  it('leaves the corridor and the guide clearing as plain ground', () => {
    const rows = generateForestMap(42)
    for (const row of FOREST_CORRIDOR_ROWS) {
      expect(rows[row]).not.toContain(',')
    }
    expect(rows[22]?.[16]).toBe('.') // guide's tile
  })
})



const RULE_SEEDS = Array.from({ length: 20 }, (_, index) => index * 104729 + 17)

describe('generated forest map rules', () => {
  it('passes the shared map rules and the corridor on twenty seeds', () => {
    for (const seed of RULE_SEEDS) {
      const rows = generateForestMap(seed)
      expect(
        findMapViolations(rows, FOREST_PLACEMENTS, {
          areaMaps: { forest: rows, village: VILLAGE_MAP },
        }),
        `seed ${seed} violations`,
      ).toEqual([])
      expect(
        findMapViolations(rows, undefined, { corridors: [FOREST_MAIN_PATH] }),
        `seed ${seed} corridor`,
      ).toEqual([])
    }
  })
})
