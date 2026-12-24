import type { AreaRoom } from './rooms'

export interface RoofFootprint {
  x: number
  y: number
  width: number
  height: number
}

export type RoofViolation =
  | { kind: 'out-of-bounds'; roomId: string }
  | { kind: 'stray-roof'; x: number; y: number }
  | { kind: 'missing-roof'; roomId: string; x: number; y: number }
  | { kind: 'overlap'; roomIds: readonly [string, string] }
  | { kind: 'wall'; roomId: string; x: number; y: number }

export function interiorContains(
  room: AreaRoom,
  x: number,
  y: number,
): boolean {
  const { x: left, y: top, width, height } = room.bounds
  return x >= left && x < left + width && y >= top && y < top + height
}

export function roomIdAt(
  rooms: readonly AreaRoom[],
  x: number,
  y: number,
): string | null {
  for (const room of rooms) {
    if (interiorContains(room, x, y)) return room.id
  }
  return null
}

export function doorRowFor(room: AreaRoom): number {
  return room.doors.reduce((bottom, door) => Math.max(bottom, door.y), room.bounds.y + room.bounds.height)
}

/**
 * The visible roof covers the whole building: its shingled eaves above the
 * floor, the side walls, the interior and the south wall with the door. Pass
 * `rows` so the eave depth is read from the actual `r` tiles.
 */
export function roofFootprintForRoom(
  room: AreaRoom,
  rows?: readonly string[],
): RoofFootprint {
  const x = room.bounds.x - 1
  const width = room.bounds.width + 2
  const bottom = doorRowFor(room)
  let top = room.bounds.y - 2

  if (rows) {
    let candidate = room.bounds.y - 1
    while (candidate >= 0) {
      let shingled = true
      for (let column = x; column < x + width; column += 1) {
        if (rows[candidate]?.[column] !== 'r') {
          shingled = false
          break
        }
      }
      if (!shingled) break
      top = candidate
      candidate -= 1
    }
  }

  return { x, y: top, width, height: bottom - top + 1 }
}

function contains(footprint: RoofFootprint, x: number, y: number): boolean {
  return (
    x >= footprint.x &&
    x < footprint.x + footprint.width &&
    y >= footprint.y &&
    y < footprint.y + footprint.height
  )
}

export function findRoofViolations(
  rows: readonly string[],
  rooms: readonly AreaRoom[],
): RoofViolation[] {
  const violations: RoofViolation[] = []
  const footprints = rooms.map((room) => ({ room, footprint: roofFootprintForRoom(room, rows) }))

  for (const { room, footprint } of footprints) {
    if (
      footprint.x < 0 ||
      footprint.y < 0 ||
      footprint.x + footprint.width > rows[0].length ||
      footprint.y + footprint.height > rows.length
    ) {
      violations.push({ kind: 'out-of-bounds', roomId: room.id })
      continue
    }

    for (let y = footprint.y; y < room.bounds.y - 1; y += 1) {
      for (let x = footprint.x; x < footprint.x + footprint.width; x += 1) {
        if (rows[y][x] !== 'r') {
          violations.push({ kind: 'missing-roof', roomId: room.id, x, y })
        }
      }
    }

    const doorTiles = new Set(room.doors.map((door) => `${door.x},${door.y}`))
    for (let y = room.bounds.y - 1; y < footprint.y + footprint.height; y += 1) {
      for (let x = footprint.x; x < footprint.x + footprint.width; x += 1) {
        const expected =
          interiorContains(room, x, y)
            ? 'f'
            : doorTiles.has(`${x},${y}`)
              ? 'd'
              : 'w'
        if (rows[y][x] !== expected) {
          violations.push({ kind: 'wall', roomId: room.id, x, y })
        }
      }
    }
  }

  for (let y = 0; y < rows.length; y += 1) {
    for (let x = 0; x < rows[y].length; x += 1) {
      if (rows[y][x] === 'r' && !footprints.some(({ footprint }) => contains(footprint, x, y))) {
        violations.push({ kind: 'stray-roof', x, y })
      }
    }
  }

  for (let first = 0; first < footprints.length; first += 1) {
    for (let second = first + 1; second < footprints.length; second += 1) {
      const a = footprints[first]
      const b = footprints[second]
      const overlaps =
        a.footprint.x < b.footprint.x + b.footprint.width &&
        b.footprint.x < a.footprint.x + a.footprint.width &&
        a.footprint.y < b.footprint.y + b.footprint.height &&
        b.footprint.y < a.footprint.y + a.footprint.height
      if (overlaps) {
        violations.push({ kind: 'overlap', roomIds: [a.room.id, b.room.id] })
      }
    }
  }

  return violations
}
