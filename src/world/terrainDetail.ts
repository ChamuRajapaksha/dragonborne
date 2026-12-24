import { TILE_VARIANT_COUNT, variantTileIndex } from './tileset'

const ORTHOGONAL: readonly { x: number; y: number }[] = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
]

const WATER_CHAR = '~'
const PATH_CHARS: ReadonlySet<string> = new Set(['-', '='])
const SHORE_CHARS: ReadonlySet<string> = new Set(['"', '^'])
const GRASS_CHARS: ReadonlySet<string> = new Set(['.', ',', ':', ';'])
const SURFACE_CHARS: ReadonlySet<string> = new Set([...GRASS_CHARS, '-', '=', '^', '"'])
const STRUCTURE_CHARS: ReadonlySet<string> = new Set([
  'r',
  'w',
  'f',
  'k',
  'd',
  'o',
  'v',
  'x',
  'c',
  's',
])

export function terrainHash(x: number, y: number, salt = 0): number {
  let hash = (Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(salt | 0, 0x9e3779b9)) >>> 0
  hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b) >>> 0
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35) >>> 0
  return (hash ^ (hash >>> 16)) >>> 0
}

function unitNoise(x: number, y: number, salt: number): number {
  return terrainHash(x, y, salt) / 0x100000000
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t)
}

/** Coherent value noise in [0, 1]; nearby tiles share similar values. */
export function terrainNoise(x: number, y: number, scale: number, salt = 0): number {
  const sx = x / scale
  const sy = y / scale
  const x0 = Math.floor(sx)
  const y0 = Math.floor(sy)
  const tx = smoothstep(sx - x0)
  const ty = smoothstep(sy - y0)
  const top = unitNoise(x0, y0, salt) * (1 - tx) + unitNoise(x0 + 1, y0, salt) * tx
  const bottom = unitNoise(x0, y0 + 1, salt) * (1 - tx) + unitNoise(x0 + 1, y0 + 1, salt) * tx
  return top * (1 - ty) + bottom * ty
}

function patchValue(x: number, y: number, seed: number): number {
  return (
    0.72 * terrainNoise(x, y, 7, seed + 1) +
    0.28 * terrainNoise(x, y, 2.5, seed + 2)
  )
}

function variantFromPatch(value: number): number {
  if (value < 0.28) return 0
  if (value < 0.5) return 1
  if (value < 0.72) return 2
  return 3
}

function neighbours(rows: readonly string[], x: number, y: number): string[] {
  return ORTHOGONAL.map((step) => rows[y + step.y]?.[x + step.x]).filter(
    (char): char is string => char !== undefined,
  )
}

/**
 * Picks a coherent tile variant for one cell. Broad noise forms meadow and
 * earth patches; neighbour checks lay down shorelines, worn path verges and
 * lit rock faces so natural features blend instead of reading as grid squares.
 */
export function detailVariant(
  char: string,
  x: number,
  y: number,
  rows?: readonly string[],
  seed = 0,
): number {
  const patch = patchValue(x, y, seed)
  const around = rows ? neighbours(rows, x, y) : []

  if (STRUCTURE_CHARS.has(char) || char === 't' || char === '#' || char === 'b') {
    return patch < 0.5 ? 0 : 1
  }

  if (char === WATER_CHAR) {
    if (around.some((other) => other !== WATER_CHAR && !SHORE_CHARS.has(other))) return 2
    return variantFromPatch(patch) % 3
  }

  if (SURFACE_CHARS.has(char)) {
    if (around.includes(WATER_CHAR)) return 3
    if (GRASS_CHARS.has(char) && around.some((other) => PATH_CHARS.has(other))) {
      return patch < 0.3 ? 0 : 1
    }
    if ((char === '-' || char === '=') && around.some((other) => GRASS_CHARS.has(other))) {
      return patch < 0.45 ? 0 : 2
    }
  }

  return variantFromPatch(patch)
}

/** Maps a base legend index and its chosen variant to the tileset frame index. */
export function detailTileIndex(
  baseIndex: number,
  char: string,
  x: number,
  y: number,
  rows?: readonly string[],
  seed = 0,
): number {
  const variant = detailVariant(char, x, y, rows, seed)
  return variantTileIndex(baseIndex, Math.min(variant, TILE_VARIANT_COUNT - 1))
}
