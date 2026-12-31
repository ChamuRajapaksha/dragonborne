import type { TilePoint } from '../world/maps'
import type { AreaRoom } from '../world/rooms'
import { TILE_BY_CHAR } from '../world/tileset'

export interface NpcPathStep extends TilePoint {
  door?: boolean
}

const ORTHOGONAL: readonly TilePoint[] = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
]

function tileKey(x: number, y: number): string {
  return `${x},${y}`
}

function isOpenTile(rows: readonly string[], x: number, y: number): boolean {
  const tile = TILE_BY_CHAR.get(rows[y]?.[x] ?? '')
  return Boolean(tile && !tile.collides)
}

export function isBodyWalkable(rows: readonly string[], x: number, y: number): boolean {
  if (!isOpenTile(rows, x, y)) return false
  const anchors: readonly TilePoint[] = [
    { x, y },
    { x: x - 1, y },
    { x, y: y - 1 },
    { x: x - 1, y: y - 1 },
  ]
  return anchors.some(
    (anchor) =>
      isOpenTile(rows, anchor.x, anchor.y) &&
      isOpenTile(rows, anchor.x + 1, anchor.y) &&
      isOpenTile(rows, anchor.x, anchor.y + 1) &&
      isOpenTile(rows, anchor.x + 1, anchor.y + 1),
  )
}

function doorLinks(
  rows: readonly string[],
  rooms: readonly AreaRoom[],
): Map<string, readonly NpcPathStep[]> {
  const links = new Map<string, readonly NpcPathStep[]>()
  for (const room of rooms) {
    for (const door of room.doors) {
      if (!isBodyWalkable(rows, room.spawn.x, room.spawn.y)) continue
      if (!isBodyWalkable(rows, door.outside.x, door.outside.y)) continue
      const inside: NpcPathStep = { ...room.spawn }
      const outside: NpcPathStep = { ...door.outside, door: true }
      const fromOutside = tileKey(outside.x, outside.y)
      const fromInside = tileKey(inside.x, inside.y)
      links.set(fromOutside, [...(links.get(fromOutside) ?? []), inside])
      links.set(fromInside, [...(links.get(fromInside) ?? []), outside])
    }
  }
  return links
}

export function findNpcPath(
  rows: readonly string[],
  rooms: readonly AreaRoom[],
  from: TilePoint,
  to: TilePoint,
): NpcPathStep[] | null {
  if (!isBodyWalkable(rows, from.x, from.y) || !isBodyWalkable(rows, to.x, to.y)) {
    return null
  }

  const width = rows[0]?.length ?? 0
  const height = rows.length
  const links = doorLinks(rows, rooms)
  const startKey = tileKey(from.x, from.y)
  const goalKey = tileKey(to.x, to.y)

  const previous = new Map<string, NpcPathStep | null>([[startKey, null]])
  const queue: NpcPathStep[] = [{ ...from }]

  while (queue.length > 0) {
    const current = queue.shift()!
    const currentKey = tileKey(current.x, current.y)
    if (currentKey === goalKey) {
      const path: NpcPathStep[] = []
      let step: NpcPathStep | null = current
      while (step) {
        path.push(step)
        step = previous.get(tileKey(step.x, step.y)) ?? null
      }
      return path.reverse()
    }

    const neighbours: NpcPathStep[] = []
    for (const offset of ORTHOGONAL) {
      const x = current.x + offset.x
      const y = current.y + offset.y
      if (x < 0 || y < 0 || x >= width || y >= height) continue
      if (!isBodyWalkable(rows, x, y)) continue
      neighbours.push({ x, y })
    }
    for (const link of links.get(currentKey) ?? []) neighbours.push(link)

    for (const next of neighbours) {
      const key = tileKey(next.x, next.y)
      if (previous.has(key)) continue
      previous.set(key, current)
      queue.push(next)
    }
  }

  return null
}
