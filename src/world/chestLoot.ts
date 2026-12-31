import { randomInt } from './rng'
import type { Rng } from './rng'

export type DungeonLootTier = 'outer' | 'inner'

export interface DungeonLootEntry {
  itemId: string
  min: number
  max: number
}

export interface DungeonLootTable {
  id: string
  tier: DungeonLootTier
  weight: number
  entries: readonly DungeonLootEntry[]
}

export interface RolledLoot {
  itemId: string
  quantity: number
}

export const DUNGEON_LOOT_TABLES: readonly DungeonLootTable[] = [
  {
    id: 'explorer-cache',
    tier: 'outer',
    weight: 3,
    entries: [
      { itemId: 'torch', min: 2, max: 3 },
      { itemId: 'heath-herb', min: 1, max: 3 },
      { itemId: 'coil-rope', min: 1, max: 1 },
      { itemId: 'oak-kindling', min: 2, max: 4 },
    ],
  },
  {
    id: 'provisions-cache',
    tier: 'outer',
    weight: 2,
    entries: [
      { itemId: 'torch', min: 1, max: 2 },
      { itemId: 'waterskin', min: 1, max: 1 },
      { itemId: 'bedroll', min: 1, max: 1 },
      { itemId: 'bog-reed', min: 2, max: 3 },
    ],
  },
  {
    id: 'miners-cache',
    tier: 'inner',
    weight: 3,
    entries: [
      { itemId: 'torch', min: 2, max: 3 },
      { itemId: 'steel-ingot', min: 1, max: 1 },
      { itemId: 'emberglass', min: 1, max: 2 },
      { itemId: 'rough-hides', min: 1, max: 2 },
    ],
  },
  {
    id: 'relic-cache',
    tier: 'inner',
    weight: 2,
    entries: [
      { itemId: 'steel-ingot', min: 1, max: 2 },
      { itemId: 'emberglass', min: 1, max: 2 },
      { itemId: 'leather-cap', min: 1, max: 1 },
      { itemId: 'worn-dagger', min: 1, max: 1 },
    ],
  },
]

export function getDungeonLootTable(tableId: string): DungeonLootTable | undefined {
  return DUNGEON_LOOT_TABLES.find((table) => table.id === tableId)
}

export function pickDungeonLootTable(tier: DungeonLootTier, rng: Rng): DungeonLootTable {
  const tables = DUNGEON_LOOT_TABLES.filter((table) => table.tier === tier)
  const total = tables.reduce((sum, table) => sum + table.weight, 0)
  let roll = rng() * total
  for (const table of tables) {
    roll -= table.weight
    if (roll < 0) return table
  }
  return tables[tables.length - 1]!
}

export function rollDungeonLoot(tableId: string, rng: Rng): readonly RolledLoot[] {
  const table = getDungeonLootTable(tableId)
  if (!table) throw new Error(`Unknown dungeon loot table '${tableId}'`)
  return table.entries.map((entry) => ({
    itemId: entry.itemId,
    quantity: randomInt(rng, entry.min, entry.max + 1),
  }))
}

export function rollDungeonChestLoot(tier: DungeonLootTier, rng: Rng): readonly RolledLoot[] {
  return rollDungeonLoot(pickDungeonLootTable(tier, rng).id, rng)
}
