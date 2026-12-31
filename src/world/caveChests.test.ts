import { describe, expect, it } from 'vitest'
import { getDungeonLootTable } from './chestLoot'
import { generateCaveChests } from './caveChests'
import { generateCaveMap } from './caveGen'
import { CAVE_CHESTS, CAVE_ITEMS, CAVE_NPCS, CAVE_PORTALS, CAVE_SPAWN } from './maps'
import { findMapViolations, unreachedTiles } from './mapRules'
import { getItemById } from '../inventory/catalog'

const CAVE_SEEDS = Array.from({ length: 25 }, (_, index) => index * 104729 + 17)

describe('cave dungeon chests', () => {
  it('generates the same chests for the same cave seed', () => {
    const rows = generateCaveMap(4242)
    expect(generateCaveChests(rows, 4242)).toEqual(generateCaveChests(rows, 4242))
  })

  it('places seven distinct, one-time dungeon chests on every seed', () => {
    for (const seed of CAVE_SEEDS) {
      const rows = generateCaveMap(seed)
      const chests = generateCaveChests(rows, seed)
      expect(chests, `seed ${seed}`).toHaveLength(7)
      expect(new Set(chests.map((chest) => chest.chestId)).size).toBe(7)
      for (const chest of chests) {
        expect(chest.onceFlag).toBe(true)
        expect(chest.chestId).toMatch(/^cave-vault-\d+$/)
        expect(rows[chest.y]?.[chest.x]).toBe('-')
        expect(chest.loot.length).toBeGreaterThan(0)
        for (const loot of chest.loot) {
          expect(getItemById(loot.itemId), `${chest.chestId} unknown item`).toBeDefined()
          expect(loot.quantity).toBeGreaterThan(0)
          expect(loot.itemId).not.toBe('iron-ore')
        }
      }
    }
  })

  it('keeps chests spaced apart from each other and from the entry', () => {
    for (const seed of CAVE_SEEDS) {
      const rows = generateCaveMap(seed)
      const chests = generateCaveChests(rows, seed)
      for (let i = 0; i < chests.length; i += 1) {
        for (let j = i + 1; j < chests.length; j += 1) {
          const a = chests[i]!
          const b = chests[j]!
          expect(Math.hypot(a.x - b.x, a.y - b.y), `seed ${seed}, ${a.chestId}/${b.chestId}`)
            .toBeGreaterThanOrEqual(12)
        }
        const chest = chests[i]!
        expect(Math.hypot(chest.x - CAVE_SPAWN.x, chest.y - CAVE_SPAWN.y)).toBeGreaterThan(8)
      }
    }
  })

  it('keeps every dungeon chest walkable, body-reachable and rule-valid', () => {
    for (const seed of CAVE_SEEDS) {
      const rows = generateCaveMap(seed)
      const chests = generateCaveChests(rows, seed)
      expect(
        findMapViolations(rows, {
          spawn: CAVE_SPAWN,
          npcs: CAVE_NPCS,
          portals: CAVE_PORTALS,
          items: CAVE_ITEMS,
          chests: [...CAVE_CHESTS, ...chests],
        }),
        `seed ${seed}`,
      ).toEqual([])
      expect(unreachedTiles(rows, CAVE_SPAWN), `seed ${seed} body reach`).toEqual([])
    }
  })

  it('draws loot from the known dungeon tables', () => {
    const rows = generateCaveMap(17)
    const chests = generateCaveChests(rows, 17)
    const tableItems = new Set(
      Object.values(
        Object.fromEntries(
          ['explorer-cache', 'provisions-cache', 'miners-cache', 'relic-cache'].map((id) => [
            id,
            getDungeonLootTable(id)!,
          ]),
        ),
      ).flatMap((table) => table.entries.map((entry) => entry.itemId)),
    )
    for (const chest of chests) {
      for (const loot of chest.loot) expect(tableItems.has(loot.itemId)).toBe(true)
    }
  })
})
