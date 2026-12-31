import type { TilePoint } from '../world/maps'
import type { AreaRoom } from '../world/rooms'
import { TILE_SIZE } from '../world/tileset'
import { MINUTES_PER_DAY, MS_PER_GAME_MINUTE } from '../world/time'
import { findNpcPath } from './path'
import type { NpcPathStep } from './path'
import type { NpcRoute } from './routes'

export const ROUTE_TILES_PER_MINUTE = 1.5

export type NpcDirection = 'up' | 'down' | 'left' | 'right'

export interface NpcRoutinePose {
  x: number
  y: number
  vx: number
  vy: number
  tile: TilePoint
  moving: boolean
  doorJump: boolean
  direction: NpcDirection
  label: string
}

const PATH_CACHE = new WeakMap<readonly string[], Map<string, readonly NpcPathStep[] | null>>()

function pathBetween(
  rows: readonly string[],
  rooms: readonly AreaRoom[],
  from: TilePoint,
  to: TilePoint,
): readonly NpcPathStep[] | null {
  let cache = PATH_CACHE.get(rows)
  if (!cache) {
    cache = new Map()
    PATH_CACHE.set(rows, cache)
  }
  const key = `${from.x},${from.y}>${to.x},${to.y}`
  if (!cache.has(key)) cache.set(key, findNpcPath(rows, rooms, from, to))
  return cache.get(key) ?? null
}

function pixelDistance(a: TilePoint, b: TilePoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y) * TILE_SIZE
}

function directionOf(dx: number, dy: number): NpcDirection {
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right'
  return dy < 0 ? 'up' : 'down'
}

function poseAtTile(tile: TilePoint, label: string): NpcRoutinePose {
  return {
    x: (tile.x + 0.5) * TILE_SIZE,
    y: (tile.y + 0.5) * TILE_SIZE,
    vx: 0,
    vy: 0,
    tile,
    moving: false,
    doorJump: false,
    direction: 'down',
    label,
  }
}

export function npcPoseAt(
  route: NpcRoute,
  rows: readonly string[],
  rooms: readonly AreaRoom[],
  totalMinutes: number,
): NpcRoutinePose {
  const stops = route.stops
  if (stops.length === 0) {
    return poseAtTile({ x: 0, y: 0 }, '')
  }

  const raw = Number.isFinite(totalMinutes) && totalMinutes > 0 ? totalMinutes : 0
  const minute = ((raw % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY

  let fromIndex = 0
  for (let index = 0; index < stops.length; index += 1) {
    if (stops[index]!.atMinute <= minute) fromIndex = index
  }
  const from = stops[fromIndex]!
  const toIndex = (fromIndex + 1) % stops.length
  const to = stops[toIndex]!

  const fromMinute = from.atMinute
  const toMinute = toIndex === 0 ? to.atMinute + MINUTES_PER_DAY : to.atMinute
  const legMinutes = Math.max(0, toMinute - fromMinute)
  const elapsed = minute >= fromMinute ? minute - fromMinute : minute + MINUTES_PER_DAY - fromMinute

  if (elapsed <= 0 || (from.tile.x === to.tile.x && from.tile.y === to.tile.y)) {
    return poseAtTile(from.tile, from.label)
  }

  const path = pathBetween(rows, rooms, from.tile, to.tile)
  if (!path || path.length < 2) return poseAtTile(from.tile, from.label)

  let totalPixels = 0
  for (let index = 1; index < path.length; index += 1) {
    totalPixels += pixelDistance(path[index - 1]!, path[index]!)
  }
  const travelMinutes = Math.min(
    legMinutes,
    Math.max(0.5, totalPixels / (TILE_SIZE * ROUTE_TILES_PER_MINUTE)),
  )

  if (elapsed >= travelMinutes || travelMinutes <= 0) {
    const last = path[path.length - 1]!
    return poseAtTile(last, to.label)
  }

  const progress = (elapsed / travelMinutes) * (path.length - 1)
  const index = Math.min(path.length - 2, Math.floor(progress))
  const fraction = Math.min(1, Math.max(0, progress - index))
  const a = path[index]!
  const b = path[index + 1]!
  const stepDistance = pixelDistance(a, b)
  const direction = directionOf(b.x - a.x, b.y - a.y)

  if (b.door) {
    const tile = fraction >= 0.5 ? b : a
    return {
      ...poseAtTile(tile, to.label),
      moving: true,
      doorJump: true,
      direction,
    }
  }

  const x = (a.x + (b.x - a.x) * fraction + 0.5) * TILE_SIZE
  const y = (a.y + (b.y - a.y) * fraction + 0.5) * TILE_SIZE
  const speed = stepDistance / ((travelMinutes * MS_PER_GAME_MINUTE) / 1000)
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = Math.hypot(dx, dy) || 1

  return {
    x,
    y,
    vx: (dx / length) * speed,
    vy: (dy / length) * speed,
    tile: fraction >= 0.5 ? { x: b.x, y: b.y } : { x: a.x, y: a.y },
    moving: true,
    doorJump: false,
    direction,
    label: to.label,
  }
}
