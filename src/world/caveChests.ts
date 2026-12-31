import { rollDungeonChestLoot } from './chestLoot'
import type { DungeonLootTier } from './chestLoot'
import { CAVE_CHESTS, CAVE_PORTALS, CAVE_SPAWN, FOREST_PORTALS } from './maps'
import type { AreaChestPlacement, TilePoint } from './maps'
import { mulberry32, shuffle } from './rng'
import { TILE_BY_CHAR } from './tileset'

const ORTHOGONAL: readonly TilePoint[] = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
]

const OUTER_CHESTS = 4
const INNER_CHESTS = 3
const OUTER_MIN_DEPTH = 20
const INNER_MIN_DEPTH = 34
const CHEST_MIN_SPACING = 12
const ENTRY_CLEARANCE = 8

const RESERVED_POINTS: readonly TilePoint[] = [
  CAVE_SPAWN,
  ...CAVE_PORTALS,
  ...CAVE_CHESTS,
  ...FOREST_PORTALS.filter((portal) => portal.toAreaId === 'cave').map(
    (portal) => portal.toSpawn,
  ),
]

function tileKey(tile: TilePoint): string {
  return `${tile.x},${tile.y}`
}

function isOpen(rows: readonly string[], x: number, y: number): boolean {
  const tile = TILE_BY_CHAR.get(rows[y]?.[x] ?? '')
  return Boolean(tile && !tile.collides)
}

function hasBodyRoom(rows: readonly string[], x: number, y: number): boolean {
  const anchors: readonly TilePoint[] = [
    { x, y },
    { x: x - 1, y },
    { x, y: y - 1 },
    { x: x - 1, y: y - 1 },
  ]
  return anchors.some(
    (anchor) =>
      isOpen(rows, anchor.x, anchor.y) &&
      isOpen(rows, anchor.x + 1, anchor.y) &&
      isOpen(rows, anchor.x, anchor.y + 1) &&
      isOpen(rows, anchor.x + 1, anchor.y + 1),
  )
}

function distanceFromEntry(
  rows: readonly string[],
  spawn: TilePoint,
): Map<string, number> {
  const depth = new Map<string, number>()
  if (!isOpen(rows, spawn.x, spawn.y)) return depth

  depth.set(tileKey(spawn), 0)
  const queue: TilePoint[] = [spawn]
  while (queue.length > 0) {
    const current = queue.shift()!
    const currentDepth = depth.get(tileKey(current))!
    for (const step of ORTHOGONAL) {
      const next = { x: current.x + step.x, y: current.y + step.y }
      const key = tileKey(next)
      if (depth.has(key) || !isOpen(rows, next.x, next.y)) continue
      depth.set(key, currentDepth + 1)
      queue.push(next)
    }
  }
  return depth
}

function distance(a: TilePoint, b: TilePoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

interface ChestCandidate {
  x: number
  y: number
  depth: number
}

export function generateCaveChests(
  rows: readonly string[],
  seed: number,
): readonly AreaChestPlacement[] {
  const depth = distanceFromEntry(rows, CAVE_SPAWN)
  const reserved = new Set(RESERVED_POINTS.map(tileKey))
  const candidates: ChestCandidate[] = []

  for (let y = 1; y < rows.length - 1; y += 1) {
    const row = rows[y] ?? ''
    for (let x = 1; x < row.length - 1; x += 1) {
      if (row[x] !== '-') continue
      const key = `${x},${y}`
      const steps = depth.get(key)
      if (steps === undefined || steps < OUTER_MIN_DEPTH) continue
      if (reserved.has(key)) continue
      if (!hasBodyRoom(rows, x, y)) continue
      candidates.push({ x, y, depth: steps })
    }
  }

  const rng = mulberry32(seed ^ 0x5bf03635)
  const chosen: ChestCandidate[] = []

  const pickFrom = (pool: readonly ChestCandidate[], count: number): void => {
    const shuffled = shuffle(rng, [...pool])
    for (const candidate of shuffled) {
      if (chosen.length >= count) return
      if (chosen.some((other) => distance(other, candidate) < CHEST_MIN_SPACING)) continue
      if (RESERVED_POINTS.some((point) => distance(point, candidate) < ENTRY_CLEARANCE)) {
        continue
      }
      chosen.push(candidate)
    }
  }

  pickFrom(candidates.filter((candidate) => candidate.depth >= INNER_MIN_DEPTH), INNER_CHESTS)
  const remaining = candidates.filter(
    (candidate) =>
      candidate.depth < INNER_MIN_DEPTH &&
      !chosen.some((other) => other.x === candidate.x && other.y === candidate.y),
  )
  pickFrom(remaining, INNER_CHESTS + OUTER_CHESTS - chosen.length)

  chosen.sort((a, b) => a.y - b.y || a.x - b.x)

  return chosen.map((tile, index) => {
    const tier: DungeonLootTier = tile.depth >= INNER_MIN_DEPTH ? 'inner' : 'outer'
    const lootRng = mulberry32((seed + Math.imul(index + 1, 0x9e3779b9)) >>> 0)
    return {
      chestId: `cave-vault-${index + 1}`,
      x: tile.x,
      y: tile.y,
      onceFlag: true,
      loot: [...rollDungeonChestLoot(tier, lootRng)],
    }
  })
}
