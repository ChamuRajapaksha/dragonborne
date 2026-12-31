import { describe, expect, it } from 'vitest'
import { getItemById } from '../inventory/catalog'
import {
  DUNGEON_LOOT_TABLES,
  getDungeonLootTable,
  pickDungeonLootTable,
  rollDungeonChestLoot,
  rollDungeonLoot,
} from './chestLoot'
import { mulberry32 } from './rng'

describe('dungeon loot tables', () => {
  it('uses known items with positive bounds and no iron ore', () => {
    expect(DUNGEON_LOOT_TABLES.length).toBeGreaterThanOrEqual(4)
    for (const table of DUNGEON_LOOT_TABLES) {
      expect(table.weight).toBeGreaterThan(0)
      expect(table.entries.length).toBeGreaterThan(0)
      for (const entry of table.entries) {
        expect(getItemById(entry.itemId), `unknown item '${entry.itemId}'`).toBeDefined()
        expect(entry.itemId).not.toBe('iron-ore')
        expect(entry.min).toBeGreaterThan(0)
        expect(entry.max).toBeGreaterThanOrEqual(entry.min)
      }
    }
  })

  it('has at least one table for each depth tier', () => {
    expect(DUNGEON_LOOT_TABLES.some((table) => table.tier === 'outer')).toBe(true)
    expect(DUNGEON_LOOT_TABLES.some((table) => table.tier === 'inner')).toBe(true)
  })

  it('rolls the exact table deterministically for a seed', () => {
    const a = rollDungeonLoot('miners-cache', mulberry32(1234))
    const b = rollDungeonLoot('miners-cache', mulberry32(1234))
    expect(a).toEqual(b)
    expect(a.map((loot) => loot.itemId)).toEqual(
      getDungeonLootTable('miners-cache')!.entries.map((entry) => entry.itemId),
    )
    for (const loot of a) {
      expect(loot.quantity).toBeGreaterThan(0)
    }
    expect(() => rollDungeonLoot('missing', mulberry32(1))).toThrow()
  })

  it('picks only tables from the requested tier', () => {
    for (let seed = 0; seed < 60; seed += 1) {
      expect(pickDungeonLootTable('outer', mulberry32(seed)).tier).toBe('outer')
      expect(pickDungeonLootTable('inner', mulberry32(seed)).tier).toBe('inner')
    }
  })

  it('rolls deterministic full hauls for cave chests', () => {
    for (const tier of ['outer', 'inner'] as const) {
      expect(rollDungeonChestLoot(tier, mulberry32(99))).toEqual(
        rollDungeonChestLoot(tier, mulberry32(99)),
      )
    }
  })
})
