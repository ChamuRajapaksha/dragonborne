import { TILE_SIZE } from './tileset'

export interface BakedLightSource {
  x: number
  y: number
  radius: number
  strength: number
  color: number
}

export interface BakedShadowStamp {
  x: number
  y: number
  width: number
  height: number
  alpha: number
}

export interface BakedGlowStamp {
  x: number
  y: number
  radius: number
  color: number
  alpha: number
}

export interface BakedLightPlan {
  width: number
  height: number
  shadows: readonly BakedShadowStamp[]
  glows: readonly BakedGlowStamp[]
}

export const SHADOW_STEP = 4
export const SHADOW_COLOR = 0x16120d
export const MAX_SHADOW_ALPHA = 0.28
export const SHADOW_ALPHA_STEPS = 24
export const WAYSTONE_GLOW_COLOR = 0xffd27f
export const DOOR_GLOW_COLOR = 0xffb45e
export const CRYSTAL_GLOW_COLOR = 0x7be8ff

const CASTER_HEIGHTS: ReadonlyMap<string, number> = new Map([
  ['r', 1],
  ['w', 1],
  ['k', 1],
  ['d', 0.8],
  ['T', 0.8],
  ['t', 0.8],
  ['#', 0.75],
  ['b', 0.45],
  ['o', 0.4],
  ['v', 0.4],
])

const SUN_RAYS: readonly (readonly [number, number, number])[] = [
  [0.25, 0.3, 0.32],
  [0.5, 0.6, 0.24],
  [0.75, 0.9, 0.16],
  [1, 1.2, 0.1],
]

const CONTACT_NEIGHBOURS: readonly (readonly [number, number, number])[] = [
  [0, -1, 0.55],
  [-1, 0, 0.45],
  [1, 0, 0.2],
  [0, 1, 0.1],
  [-1, -1, 0.3],
]

export function casterHeight(char: string | undefined): number {
  return char ? (CASTER_HEIGHTS.get(char) ?? 0) : 0
}

export function castShadowAt(rows: readonly string[], tileX: number, tileY: number): number {
  let shade = 0
  for (const [dx, dy, weight] of SUN_RAYS) {
    const char = rows[Math.floor(tileY - dy)]?.[Math.floor(tileX - dx)]
    shade += weight * casterHeight(char)
  }
  return Math.min(1, shade)
}

export function contactShadowAt(rows: readonly string[], tileX: number, tileY: number): number {
  let shade = 0
  for (const [dx, dy, weight] of CONTACT_NEIGHBOURS) {
    shade += weight * casterHeight(rows[tileY + dy]?.[tileX + dx])
  }
  return Math.min(1, shade)
}

export function shadowAlphaAt(rows: readonly string[], tileX: number, tileY: number): number {
  const tileCol = Math.floor(tileX)
  const tileRow = Math.floor(tileY)
  if (casterHeight(rows[tileRow]?.[tileCol]) > 0) return 0
  const shade = castShadowAt(rows, tileX, tileY) * 0.72 + contactShadowAt(rows, tileCol, tileRow) * 0.48
  return Math.min(MAX_SHADOW_ALPHA, Math.max(0, shade) * MAX_SHADOW_ALPHA)
}

export function lightSourcesForArea(
  areaId: string,
  rows: readonly string[],
  portals: readonly { x: number; y: number }[],
  stations: readonly { x: number; y: number; stationId: string }[] = [],
): readonly BakedLightSource[] {
  const sources: BakedLightSource[] = []

  for (const portal of portals) {
    sources.push({
      x: portal.x + 0.5,
      y: portal.y + 0.5,
      radius: 3.4,
      strength: 0.5,
      color: WAYSTONE_GLOW_COLOR,
    })
  }

  for (const station of stations) {
    const forge = station.stationId === 'forge'
    sources.push({
      x: station.x + 0.5,
      y: station.y + 0.5,
      radius: forge ? 3.2 : 2.8,
      strength: forge ? 0.65 : 0.35,
      color: forge ? 0xff9c4a : DOOR_GLOW_COLOR,
    })
  }

  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y] ?? ''
    for (let x = 0; x < row.length; x += 1) {
      const char = row[x]
      if (char === 'd') {
        sources.push({
          x: x + 0.5,
          y: y + 1.1,
          radius: 2.8,
          strength: 0.42,
          color: DOOR_GLOW_COLOR,
        })
      } else if (char === 'c' && areaId === 'cave') {
        sources.push({
          x: x + 0.5,
          y: y + 0.5,
          radius: 2.2,
          strength: 0.38,
          color: CRYSTAL_GLOW_COLOR,
        })
      }
    }
  }

  return sources
}

function quantize(alpha: number): number {
  return Math.round((alpha / MAX_SHADOW_ALPHA) * SHADOW_ALPHA_STEPS) / SHADOW_ALPHA_STEPS
}

export function bakeLightPlan(
  rows: readonly string[],
  sources: readonly BakedLightSource[] = [],
): BakedLightPlan {
  const width = (rows[0]?.length ?? 0) * TILE_SIZE
  const height = rows.length * TILE_SIZE
  const cellsX = Math.ceil(width / SHADOW_STEP)
  const cellsY = Math.ceil(height / SHADOW_STEP)
  const shadows: BakedShadowStamp[] = []

  for (let cy = 0; cy < cellsY; cy += 1) {
    const y = cy * SHADOW_STEP
    const tileY = (y + SHADOW_STEP / 2) / TILE_SIZE
    let runAlpha = 0
    let runStart = 0

    for (let cx = 0; cx <= cellsX; cx += 1) {
      const alpha =
        cx < cellsX
          ? quantize(shadowAlphaAt(rows, (cx * SHADOW_STEP + SHADOW_STEP / 2) / TILE_SIZE, tileY))
          : 0
      if (alpha === runAlpha) continue
      if (runAlpha > 0) {
        shadows.push({
          x: runStart * SHADOW_STEP,
          y,
          width: (cx - runStart) * SHADOW_STEP,
          height: SHADOW_STEP,
          alpha: Number((runAlpha * MAX_SHADOW_ALPHA).toFixed(3)),
        })
      }
      runAlpha = alpha
      runStart = cx
    }
  }

  const glows: BakedGlowStamp[] = sources.map((source) => ({
    x: source.x * TILE_SIZE,
    y: source.y * TILE_SIZE,
    radius: source.radius * TILE_SIZE,
    color: source.color,
    alpha: Math.min(0.5, Math.max(0, source.strength)),
  }))

  return { width, height, shadows, glows }
}
