import type { Portal } from './maps'
import { TILE_BY_CHAR } from './tileset'

export const PORTAL_MIN_SPACING = 8
export const PORTAL_HOUSE_CLEARANCE = 2
export const PORTAL_ROAD_REACH = 2

const BUILDING_TILES: ReadonlySet<string> = new Set(['r', 'w', 'f', 'd', 'k'])
const ROAD_TILES: ReadonlySet<string> = new Set(['-', '='])

export interface PortalClearanceViolation {
  kind: 'near-building' | 'far-from-road'
  areaId: string
  x: number
  y: number
  distance?: number
}

export type PortalViolation =
  | { kind: 'blocked-portal'; areaId: string; x: number; y: number }
  | { kind: 'blocked-spawn'; areaId: string; toAreaId: string; x: number; y: number }
  | { kind: 'missing-return'; areaId: string; toAreaId: string; x: number; y: number }
  | { kind: 'too-close'; areaId: string; first: string; second: string; distance: number }

function isWalkable(rows: readonly string[], x: number, y: number): boolean {
  const char = rows[y]?.[x]
  if (char === undefined) return false
  return TILE_BY_CHAR.get(char)?.collides === false
}

/**
 * Pure waystone placement rules: portals sit on open ground, arrive on open
 * ground, pair up with a reciprocal return waystone, and stay far enough apart
 * that two portals never compete for the player's attention or E interaction.
 */
export function findPortalViolations(
  areaId: string,
  rows: readonly string[],
  portals: readonly Portal[],
  areaMaps: Readonly<Record<string, readonly string[]>>,
  portalsByArea: Readonly<Record<string, readonly Portal[]>>,
  minSpacing = PORTAL_MIN_SPACING,
): PortalViolation[] {
  const violations: PortalViolation[] = []

  for (let first = 0; first < portals.length; first += 1) {
    const portal = portals[first]
    if (!isWalkable(rows, portal.x, portal.y)) {
      violations.push({ kind: 'blocked-portal', areaId, x: portal.x, y: portal.y })
    }

    const destination = areaMaps[portal.toAreaId]
    if (!destination || !isWalkable(destination, portal.toSpawn.x, portal.toSpawn.y)) {
      violations.push({
        kind: 'blocked-spawn',
        areaId,
        toAreaId: portal.toAreaId,
        x: portal.toSpawn.x,
        y: portal.toSpawn.y,
      })
    }

    const returns = portalsByArea[portal.toAreaId] ?? []
    const paired = returns.some(
      (back) =>
        back.toAreaId === areaId &&
        back.toSpawn.x === portal.x &&
        back.toSpawn.y === portal.y &&
        back.x === portal.toSpawn.x &&
        back.y === portal.toSpawn.y,
    )
    if (!paired) {
      violations.push({
        kind: 'missing-return',
        areaId,
        toAreaId: portal.toAreaId,
        x: portal.x,
        y: portal.y,
      })
    }

    for (let second = first + 1; second < portals.length; second += 1) {
      const other = portals[second]
      const distance = Math.hypot(portal.x - other.x, portal.y - other.y)
      if (distance < minSpacing) {
        violations.push({
          kind: 'too-close',
          areaId,
          first: portal.label,
          second: other.label,
          distance,
        })
      }
    }
  }

  return violations
}

/**
 * Waystones stand in open roadside plazas rather than in the road or tucked
 * against a building. Building clearance uses Chebyshev distance so a stone
 * has breathing room on the diagonals too; the road check only looks beside
 * the stone, not at the cobble underfoot.
 */
export function findPortalClearanceViolations(
  areaId: string,
  rows: readonly string[],
  portals: readonly Portal[],
): PortalClearanceViolation[] {
  const violations: PortalClearanceViolation[] = []

  for (const portal of portals) {
    let nearestBuilding = Number.POSITIVE_INFINITY
    let besideRoad = false

    const reach = Math.max(PORTAL_HOUSE_CLEARANCE, PORTAL_ROAD_REACH)
    for (let dy = -reach; dy <= reach; dy += 1) {
      for (let dx = -reach; dx <= reach; dx += 1) {
        if (dx === 0 && dy === 0) continue
        const distance = Math.max(Math.abs(dx), Math.abs(dy))
        const char = rows[portal.y + dy]?.[portal.x + dx]
        if (!char) continue
        if (BUILDING_TILES.has(char)) nearestBuilding = Math.min(nearestBuilding, distance)
        if (distance <= PORTAL_ROAD_REACH && ROAD_TILES.has(char)) besideRoad = true
      }
    }

    if (nearestBuilding <= PORTAL_HOUSE_CLEARANCE) {
      violations.push({
        kind: 'near-building',
        areaId,
        x: portal.x,
        y: portal.y,
        distance: nearestBuilding,
      })
    }
    if (!besideRoad) {
      violations.push({ kind: 'far-from-road', areaId, x: portal.x, y: portal.y })
    }
  }

  return violations
}
