import type Phaser from 'phaser'
import { TILE_LEGEND, TILE_SIZE } from '../world/tileset'
import { PIXEL_PALETTE, css } from './palette'
import { createCanvas, outline, put, rect, seededRandom } from './pixel'

export const TILE_VARIANTS = 4

const ROOF_SHEET_CHAR = 'roof-sheet'
const WAYSTONE_CHAR = 'waystone'
const PLINTH_CHAR = 'portal-plinth'
const DOOR_FACADE_CHAR = 'door-facade'
const WALL_BAND_CHAR = 'wall-band'

type TilePainter = (
  ctx: CanvasRenderingContext2D,
  random: () => number,
  char: string,
  variant: number,
) => void

export function tileTextureKey(char: string, variant = 0): string {
  return variant === 0 ? `tile:${char}` : `tile:${char}:${variant}`
}

export function roofSheetTextureKey(): string {
  return tileTextureKey(ROOF_SHEET_CHAR)
}

export function waystoneTextureKey(): string {
  return tileTextureKey(WAYSTONE_CHAR)
}

export function portalPlinthTextureKey(): string {
  return tileTextureKey(PLINTH_CHAR)
}

export function doorFacadeTextureKey(): string {
  return tileTextureKey(DOOR_FACADE_CHAR)
}

export function wallBandTextureKey(): string {
  return tileTextureKey(WALL_BAND_CHAR)
}

function seedFor(char: string, variant: number): number {
  let seed = (variant + 1) * 2654435761
  for (let index = 0; index < char.length; index += 1) {
    seed = (seed * 31 + char.charCodeAt(index)) >>> 0
  }
  return seed >>> 0
}

function fill(ctx: CanvasRenderingContext2D, color: number): void {
  rect(ctx, 0, 0, TILE_SIZE, TILE_SIZE, css(color))
}

function scatter(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  colors: readonly number[],
  count: number,
): void {
  for (let index = 0; index < count; index += 1) {
    const color = colors[Math.floor(random() * colors.length)]
    put(ctx, Math.floor(random() * TILE_SIZE), Math.floor(random() * TILE_SIZE), css(color))
  }
}

function circle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
): void {
  for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y += 1) {
    const dy = (y + 0.5 - cy) / radius
    if (Math.abs(dy) > 1) continue
    const half = radius * Math.sqrt(1 - dy * dy)
    const left = Math.ceil(cx - half - 0.5)
    const right = Math.floor(cx + half - 0.5)
    if (right >= left) rect(ctx, left, y, right - left + 1, 1, color)
  }
}

function drawGrass(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  variant: number,
): void {
  const base = [PIXEL_PALETTE.grass, 0x56ad3e, 0x499c37, 0x62b442][variant] ?? PIXEL_PALETTE.grass
  fill(ctx, base)
  for (let index = 0; index < 16; index += 1) {
    const x = Math.floor(random() * TILE_SIZE)
    const y = Math.floor(random() * TILE_SIZE)
    put(ctx, x, y, css(random() > 0.45 ? PIXEL_PALETTE.grassLight : PIXEL_PALETTE.grassDark))
    if (random() > 0.72 && y > 0) {
      put(ctx, x, y - 1, css(PIXEL_PALETTE.grassLight))
    }
  }
  if (variant === 3 && random() > 0.4) {
    put(ctx, 4 + Math.floor(random() * 8), 4 + Math.floor(random() * 8), css(0xf0c86a))
  }
}

function drawFlowers(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  variant: number,
): void {
  drawGrass(ctx, random, variant)
  const blooms =
    variant % 2 === 0 ? [0xf0c86a, 0xf5deb0, 0xe88aa0] : [0xe88aa0, 0xf5deb0, 0x9fd3ff]
  for (let index = 0; index < 4 + variant; index += 1) {
    const x = 2 + Math.floor(random() * (TILE_SIZE - 4))
    const y = 2 + Math.floor(random() * (TILE_SIZE - 4))
    put(ctx, x, y, css(blooms[Math.floor(random() * blooms.length)] ?? 0xf0c86a))
    if (x > 0) put(ctx, x - 1, y, css(PIXEL_PALETTE.grassLight))
    if (y > 0) put(ctx, x, y - 1, css(PIXEL_PALETTE.grassDark))
  }
}

function drawLeaves(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  variant: number,
): void {
  fill(ctx, variant >= 2 ? PIXEL_PALETTE.grassDark : 0x3c8a30)
  for (let index = 0; index < 12; index += 1) {
    const x = Math.floor(random() * (TILE_SIZE - 2))
    const y = Math.floor(random() * (TILE_SIZE - 1))
    const leaf = random() > 0.5 ? 0xa86a3a : random() > 0.4 ? 0xc47a3a : PIXEL_PALETTE.bark
    rect(ctx, x, y, 2, 1, css(leaf))
  }
  scatter(ctx, random, [PIXEL_PALETTE.grassLight, PIXEL_PALETTE.grass], 5)
}

function drawCobble(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  variant: number,
): void {
  fill(ctx, PIXEL_PALETTE.stoneDark)
  const stones = [
    [1, 1, 6, 5],
    [8, 1, 7, 5],
    [1, 7, 4, 4],
    [6, 7, 6, 4],
    [13, 7, 2, 4],
    [1, 12, 7, 3],
    [9, 12, 6, 3],
  ]
  for (const [x, y, w, h] of stones) {
    const tone = random() > 0.55 ? PIXEL_PALETTE.stone : PIXEL_PALETTE.stoneLight
    rect(ctx, x, y, w, h, css(tone))
    if (h > 3) rect(ctx, x, y, w, 1, css(PIXEL_PALETTE.stoneLight))
    if (variant % 2 === 1 && w > 4) put(ctx, x + 2, y + 2, css(PIXEL_PALETTE.stoneDark))
  }
}

function drawReeds(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  variant: number,
): void {
  fill(ctx, PIXEL_PALETTE.pathDark)
  scatter(ctx, random, [PIXEL_PALETTE.waterDark, PIXEL_PALETTE.grassDark], 8)
  for (let index = 0; index < 6; index += 1) {
    const x = 1 + Math.floor(random() * (TILE_SIZE - 2))
    const top = 2 + Math.floor(random() * 5)
    const height = (variant % 2 === 0 ? 8 : 11) - top + 4
    rect(ctx, x, top, 1, Math.max(2, height), css(PIXEL_PALETTE.grassDark))
    put(ctx, x, top, css(PIXEL_PALETTE.grassLight))
  }
}

function drawPebbles(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  variant: number,
): void {
  fill(ctx, variant >= 2 ? PIXEL_PALETTE.pathDark : PIXEL_PALETTE.path)
  scatter(ctx, random, [PIXEL_PALETTE.pathLight, PIXEL_PALETTE.stone], 10)
  for (let index = 0; index < 4; index += 1) {
    const x = 2 + Math.floor(random() * 11)
    const y = 2 + Math.floor(random() * 11)
    rect(ctx, x, y, 2, 2, css(PIXEL_PALETTE.stoneLight))
    put(ctx, x + 1, y + 1, css(PIXEL_PALETTE.stoneDark))
  }
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  char: string,
  variant: number,
): void {
  switch (char) {
    case '.':
      drawGrass(ctx, random, variant)
      break
    case ',':
      fill(ctx, PIXEL_PALETTE.grassDark)
      for (let index = 0; index < 18; index += 1) {
        const x = Math.floor(random() * TILE_SIZE)
        const y = Math.floor(random() * (TILE_SIZE - 2)) + 2
        rect(ctx, x, y - 2 - (variant % 2), 1, 2, css(PIXEL_PALETTE.grassLight))
        put(ctx, x, y, css(PIXEL_PALETTE.grass))
      }
      break
    case ':':
      drawFlowers(ctx, random, variant)
      break
    case ';':
      drawLeaves(ctx, random, variant)
      break
    case '=':
      drawCobble(ctx, random, variant)
      break
    case '"':
      drawReeds(ctx, random, variant)
      break
    case '^':
      drawPebbles(ctx, random, variant)
      break
    case 'T': {
      fill(ctx, PIXEL_PALETTE.leafDeep)
      scatter(ctx, random, [PIXEL_PALETTE.leafShadow, PIXEL_PALETTE.grassDark], 14)
      const lobes = [
        { x: 8, y: 8, r: 6 },
        { x: 4 + (variant % 2), y: 6 + (variant % 2), r: 4.5 },
        { x: 12 - (variant % 2), y: 7, r: 4.5 },
        { x: 7, y: 11, r: 4 },
      ]
      for (const lobe of lobes) {
        circle(ctx, lobe.x, lobe.y, lobe.r, css(PIXEL_PALETTE.leafShadow))
      }
      for (const lobe of lobes) {
        circle(ctx, lobe.x - 1, lobe.y - 1, lobe.r - 1, css(PIXEL_PALETTE.leafMid))
      }
      circle(ctx, 6, 5, 2.5, css(PIXEL_PALETTE.grassLight))
      rect(ctx, 5, 4, 2, 1, css(PIXEL_PALETTE.leafBright))
      rect(ctx, 9, 6, 2, 1, css(PIXEL_PALETTE.leafBright))
      scatter(ctx, random, [PIXEL_PALETTE.leafDeep, PIXEL_PALETTE.grassLight], 5)
      break
    }
    case 't':
      drawGrass(ctx, random, variant)
      break
    case '#': {
      fill(ctx, variant % 2 === 0 ? PIXEL_PALETTE.stone : PIXEL_PALETTE.stoneDark)
      outline(ctx, 1, 2, 14, 12, css(PIXEL_PALETTE.ink))
      rect(ctx, 2, 3, 10, 8, css(PIXEL_PALETTE.stoneLight))
      rect(ctx, 9, 7, 5, 6, css(PIXEL_PALETTE.stone))
      rect(ctx, 3 + variant, 5, 4, 1, css(PIXEL_PALETTE.stoneDark))
      put(ctx, 11, 4, css(PIXEL_PALETTE.stoneLight))
      break
    }
    case '~': {
      fill(ctx, variant >= 2 ? 0x2292cc : PIXEL_PALETTE.water)
      const offset = (variant * 3) % 5
      for (let y = 2; y < TILE_SIZE; y += 4) {
        rect(ctx, (offset + y) % 5, y, 9, 1, css(PIXEL_PALETTE.waterLight))
        rect(ctx, (offset + y + 6) % 5, y + 1, 5, 1, css(PIXEL_PALETTE.waterDark))
      }
      if (variant === 3) rect(ctx, 2, 13, 7, 1, css(PIXEL_PALETTE.waterLight))
      break
    }
    case '-': {
      fill(ctx, variant % 2 === 0 ? PIXEL_PALETTE.path : 0xcf9d52)
      scatter(ctx, random, [PIXEL_PALETTE.pathDark, PIXEL_PALETTE.pathLight], 16)
      if (variant >= 2) {
        rect(ctx, 2, 6, 5, 1, css(PIXEL_PALETTE.pathDark))
        rect(ctx, 9, 11, 5, 1, css(PIXEL_PALETTE.pathDark))
      }
      break
    }
    case 'b':
      fill(ctx, PIXEL_PALETTE.grassDark)
      rect(ctx, 2, 4, 12, 9, css(PIXEL_PALETTE.grass))
      rect(ctx, 4, 3, 8, 8, css(PIXEL_PALETTE.grassDeep))
      scatter(ctx, random, [PIXEL_PALETTE.grassLight, PIXEL_PALETTE.grass], 12)
      if (variant % 2 === 0) put(ctx, 6, 9, css(0xe88aa0))
      rect(ctx, 3, 13, 10, 2, css(PIXEL_PALETTE.ink))
      break
    case 'r':
      fill(ctx, PIXEL_PALETTE.redTrim)
      for (let y = 0; y < TILE_SIZE; y += 4) {
        rect(ctx, 0, y + 3, TILE_SIZE, 1, css(0x8a3020))
        rect(ctx, 1 + (variant % 2) * 2, y + 1, 5, 1, css(PIXEL_PALETTE.pathLight))
      }
      break
    case 'w': {
      fill(ctx, PIXEL_PALETTE.skin)
      for (let x = 0; x < TILE_SIZE; x += 4) {
        rect(ctx, x, 0, 1, TILE_SIZE, css(PIXEL_PALETTE.bark))
        rect(ctx, x + 1, 2, 1, 5, css(PIXEL_PALETTE.skinLight))
      }
      if (variant === 3) rect(ctx, 0, 14, TILE_SIZE, 2, css(PIXEL_PALETTE.stoneDark))
      break
    }
    case 'f':
      fill(ctx, PIXEL_PALETTE.pathLight)
      for (let y = 0; y < TILE_SIZE; y += 5) {
        rect(ctx, 0, y, TILE_SIZE, 1, css(PIXEL_PALETTE.path))
        rect(ctx, (y * 3 + variant * 4) % TILE_SIZE, y + 2, 3, 1, css(PIXEL_PALETTE.skinLight))
      }
      break
    case 'k': {
      fill(ctx, PIXEL_PALETTE.stone)
      rect(ctx, 0, 5, TILE_SIZE, 1, css(PIXEL_PALETTE.stoneDark))
      rect(ctx, 0, 11, TILE_SIZE, 1, css(PIXEL_PALETTE.stoneDark))
      rect(ctx, 7, 0, 1, 6, css(PIXEL_PALETTE.stoneDark))
      rect(ctx, 3, 6, 1, 5, css(PIXEL_PALETTE.stoneDark))
      rect(ctx, 11, 12, 1, 4, css(PIXEL_PALETTE.stoneDark))
      rect(ctx, 1, 1, 5, 3, css(PIXEL_PALETTE.warriorSteel))
      break
    }
    case 's':
      drawGrass(ctx, random, variant)
      break
    case 'o':
      fill(ctx, PIXEL_PALETTE.stoneDark)
      rect(ctx, 2, 2, 12, 11, css(PIXEL_PALETTE.stone))
      scatter(ctx, random, [PIXEL_PALETTE.iron, PIXEL_PALETTE.pathLight], 12)
      rect(ctx, 4, 4, 6, 2, css(PIXEL_PALETTE.stoneLight))
      break
    case 'v':
      fill(ctx, PIXEL_PALETTE.stoneDark)
      rect(ctx, 2, 2, 12, 11, css(PIXEL_PALETTE.stone))
      scatter(ctx, random, [PIXEL_PALETTE.steel, PIXEL_PALETTE.waterLight], 12)
      rect(ctx, 5, 3, 5, 2, css(PIXEL_PALETTE.stoneLight))
      break
    case 'x':
      fill(ctx, PIXEL_PALETTE.stoneDark)
      rect(ctx, 3, 3, 10, 10, css(PIXEL_PALETTE.shadow))
      rect(ctx, 5, 5, 2, 2, css(PIXEL_PALETTE.stone))
      rect(ctx, 9, 8, 3, 1, css(PIXEL_PALETTE.stone))
      put(ctx, 7, 11, css(PIXEL_PALETTE.stone))
      break
    case 'c':
      fill(ctx, PIXEL_PALETTE.stoneDark)
      rect(ctx, 2, 11, 12, 3, css(PIXEL_PALETTE.grassDeep))
      rect(ctx, 4, 5, 3, 7, css(PIXEL_PALETTE.water))
      rect(ctx, 5, 3, 2, 5, css(PIXEL_PALETTE.waterLight))
      rect(ctx, 9, 6, 3, 6, css(PIXEL_PALETTE.steel))
      rect(ctx, 10, 4, 2, 4, css(PIXEL_PALETTE.waterLight))
      break
    case 'd':
      fill(ctx, PIXEL_PALETTE.bark)
      rect(ctx, 2, 1, 12, 14, css(PIXEL_PALETTE.skinDark))
      rect(ctx, 3, 2, 10, 12, css(PIXEL_PALETTE.skin))
      rect(ctx, 7, 2, 1, 12, css(PIXEL_PALETTE.bark))
      rect(ctx, 11, 8, 2, 2, css(PIXEL_PALETTE.gold))
      break
    case ROOF_SHEET_CHAR:
      fill(ctx, PIXEL_PALETTE.redTrim)
      for (let y = 0; y < TILE_SIZE; y += 4) {
        rect(ctx, 0, y, TILE_SIZE, 1, css(0x8a3020))
        rect(ctx, 0, y + 1, TILE_SIZE, 2, css(PIXEL_PALETTE.redTrim))
        rect(ctx, 2 + (y % 8 === 0 ? 0 : 4), y + 2, 4, 1, css(PIXEL_PALETTE.pathLight))
      }
      break
    case WAYSTONE_CHAR:
      rect(ctx, 3, 11, 10, 5, css(PIXEL_PALETTE.stoneDark))
      rect(ctx, 4, 4, 8, 9, css(PIXEL_PALETTE.stone))
      rect(ctx, 5, 2, 6, 3, css(PIXEL_PALETTE.stoneLight))
      rect(ctx, 5, 5, 6, 1, css(PIXEL_PALETTE.stoneLight))
      rect(ctx, 7, 7, 2, 4, css(PIXEL_PALETTE.mageGlow))
      rect(ctx, 6, 8, 1, 2, css(PIXEL_PALETTE.waterLight))
      rect(ctx, 9, 8, 1, 2, css(PIXEL_PALETTE.waterLight))
      break
    case PLINTH_CHAR: {
      rect(ctx, 2, 3, 12, 10, css(PIXEL_PALETTE.stoneDark))
      rect(ctx, 3, 4, 10, 8, css(PIXEL_PALETTE.stone))
      rect(ctx, 5, 5, 6, 6, css(PIXEL_PALETTE.stoneLight))
      rect(ctx, 6, 6, 4, 4, css(PIXEL_PALETTE.mageRobe))
      put(ctx, 7, 7, css(PIXEL_PALETTE.mageGlow))
      put(ctx, 8, 8, css(PIXEL_PALETTE.mageGlow))
      break
    }
    case DOOR_FACADE_CHAR:
      rect(ctx, 2, 3, 12, 13, css(PIXEL_PALETTE.bark))
      rect(ctx, 3, 4, 10, 12, css(PIXEL_PALETTE.skinDark))
      rect(ctx, 4, 5, 8, 11, css(PIXEL_PALETTE.skin))
      rect(ctx, 7, 5, 1, 11, css(PIXEL_PALETTE.bark))
      rect(ctx, 4, 9, 8, 1, css(PIXEL_PALETTE.bark))
      rect(ctx, 10, 10, 2, 2, css(PIXEL_PALETTE.gold))
      break
    case WALL_BAND_CHAR:
      rect(ctx, 0, 0, TILE_SIZE, 3, css(PIXEL_PALETTE.bark))
      rect(ctx, 0, 3, TILE_SIZE, 1, css(PIXEL_PALETTE.skinLight))
      rect(ctx, 0, 4, TILE_SIZE, 9, css(PIXEL_PALETTE.skin))
      for (let x = 0; x < TILE_SIZE; x += 4) {
        rect(ctx, x, 4, 1, 9, css(PIXEL_PALETTE.bark))
        rect(ctx, x + 1, 5, 1, 6, css(PIXEL_PALETTE.skinLight))
      }
      rect(ctx, 0, 13, TILE_SIZE, 3, css(PIXEL_PALETTE.stoneDark))
      rect(ctx, 0, 13, TILE_SIZE, 1, css(PIXEL_PALETTE.stone))
      break
    case 'chest':
      outline(ctx, 2, 6, 12, 8, css(PIXEL_PALETTE.ink))
      rect(ctx, 3, 7, 10, 6, css(PIXEL_PALETTE.skinDark))
      rect(ctx, 3, 7, 10, 2, css(PIXEL_PALETTE.skin))
      rect(ctx, 7, 8, 2, 4, css(PIXEL_PALETTE.gold))
      put(ctx, 8, 10, css(PIXEL_PALETTE.goldDark))
      break
    case 'workbench':
      rect(ctx, 1, 5, 14, 4, css(PIXEL_PALETTE.skin))
      rect(ctx, 1, 5, 14, 1, css(PIXEL_PALETTE.skinLight))
      rect(ctx, 3, 9, 2, 6, css(PIXEL_PALETTE.bark))
      rect(ctx, 11, 9, 2, 6, css(PIXEL_PALETTE.bark))
      rect(ctx, 5, 8, 1, 5, css(PIXEL_PALETTE.warriorSteel))
      rect(ctx, 9, 7, 1, 5, css(PIXEL_PALETTE.stone))
      break
    case 'forge':
      outline(ctx, 2, 5, 12, 10, css(PIXEL_PALETTE.ink))
      rect(ctx, 3, 6, 10, 8, css(PIXEL_PALETTE.stoneDark))
      rect(ctx, 5, 9, 6, 4, css(PIXEL_PALETTE.redTrim))
      rect(ctx, 6, 10, 4, 2, css(PIXEL_PALETTE.pathLight))
      rect(ctx, 4, 4, 8, 2, css(PIXEL_PALETTE.warriorSteel))
      break
    default:
      fill(ctx, PIXEL_PALETTE.shadow)
      break
  }
}

function createPixelTexture(
  scene: Phaser.Scene,
  key: string,
  char: string,
  variant: number,
  painter: TilePainter,
): void {
  if (scene.textures.exists(key)) return
  const { canvas, ctx } = createCanvas(TILE_SIZE, TILE_SIZE)
  painter(ctx, seededRandom(seedFor(char, variant)), char, variant)
  scene.textures.addCanvas(key, canvas)
}

export function ensurePixelTiles(scene: Phaser.Scene): void {
  for (const tile of TILE_LEGEND) {
    for (let variant = 0; variant < TILE_VARIANTS; variant += 1) {
      createPixelTexture(scene, tileTextureKey(tile.char, variant), tile.char, variant, drawTile)
    }
  }
  for (const accent of [
    ROOF_SHEET_CHAR,
    WAYSTONE_CHAR,
    PLINTH_CHAR,
    DOOR_FACADE_CHAR,
    WALL_BAND_CHAR,
    'chest',
    'workbench',
    'forge',
  ]) {
    createPixelTexture(scene, tileTextureKey(accent), accent, 0, drawTile)
  }
}
