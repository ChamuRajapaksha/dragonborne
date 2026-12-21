import type Phaser from 'phaser'
import { TILE_LEGEND, TILE_SIZE } from '../world/tileset'
import { PIXEL_PALETTE, css } from './palette'
import { createCanvas, outline, put, rect, seededRandom } from './pixel'

const SURFACE_VARIANTS = 3

type TilePainter = (
  ctx: CanvasRenderingContext2D,
  random: () => number,
  char: string,
  variant: number,
) => void

export function tileTextureKey(char: string, variant = 0): string {
  return variant === 0 ? `tile:${char}` : `tile:${char}:${variant}`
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

function drawTile(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  char: string,
  variant: number,
): void {
  switch (char) {
    case '.':
      fill(ctx, PIXEL_PALETTE.grass)
      for (let index = 0; index < 14; index += 1) {
        const x = Math.floor(random() * TILE_SIZE)
        const y = Math.floor(random() * TILE_SIZE)
        put(ctx, x, y, css(random() > 0.55 ? PIXEL_PALETTE.grassLight : PIXEL_PALETTE.grassDark))
        if (random() > 0.7) put(ctx, x, Math.max(0, y - 1), css(PIXEL_PALETTE.grassLight))
      }
      break
    case ',':
      fill(ctx, PIXEL_PALETTE.grassDark)
      for (let index = 0; index < 18; index += 1) {
        const x = Math.floor(random() * TILE_SIZE)
        const y = Math.floor(random() * (TILE_SIZE - 2)) + 2
        rect(ctx, x, y - 2, 1, 2, css(PIXEL_PALETTE.grassLight))
        put(ctx, x, y, css(PIXEL_PALETTE.grass))
      }
      break
    case 'T':
      fill(ctx, PIXEL_PALETTE.grassDeep)
      scatter(ctx, random, [PIXEL_PALETTE.grass, PIXEL_PALETTE.grassDark], 26)
      rect(ctx, 2, 2, 12, 11, css(PIXEL_PALETTE.grassDark))
      rect(ctx, 4, 3, 8, 6, css(PIXEL_PALETTE.grass))
      scatter(ctx, random, [PIXEL_PALETTE.grassLight], 8)
      break
    case 't':
      rect(ctx, 0, 0, TILE_SIZE, TILE_SIZE, css(PIXEL_PALETTE.grassDeep))
      rect(ctx, 4, 0, 8, TILE_SIZE, css(PIXEL_PALETTE.bark))
      rect(ctx, 6, 0, 4, TILE_SIZE, css(PIXEL_PALETTE.skinDark))
      for (let y = 2; y < TILE_SIZE; y += 3) {
        put(ctx, 7 + Math.floor(random() * 2), y, css(PIXEL_PALETTE.leather))
      }
      break
    case '#':
      fill(ctx, PIXEL_PALETTE.stone)
      outline(ctx, 2, 2, 12, 12, css(PIXEL_PALETTE.ink))
      rect(ctx, 3, 3, 9, 8, css(PIXEL_PALETTE.stoneLight))
      rect(ctx, 9, 8, 3, 5, css(PIXEL_PALETTE.stoneDark))
      put(ctx, 5, 6, css(PIXEL_PALETTE.stone))
      break
    case '~': {
      fill(ctx, PIXEL_PALETTE.water)
      const offset = (variant * 3) % 5
      for (let y = 3; y < TILE_SIZE; y += 4) {
        rect(ctx, (offset + y) % 5, y, 9, 1, css(PIXEL_PALETTE.waterLight))
        rect(ctx, (offset + y + 6) % 5, y + 1, 5, 1, css(PIXEL_PALETTE.waterDark))
      }
      break
    }
    case '-':
      fill(ctx, PIXEL_PALETTE.path)
      scatter(ctx, random, [PIXEL_PALETTE.pathDark, PIXEL_PALETTE.pathLight], 20)
      break
    case 'b':
      fill(ctx, PIXEL_PALETTE.grassDark)
      rect(ctx, 2, 4, 12, 9, css(PIXEL_PALETTE.grass))
      rect(ctx, 4, 3, 8, 8, css(PIXEL_PALETTE.grassDeep))
      scatter(ctx, random, [PIXEL_PALETTE.grassLight, PIXEL_PALETTE.grass], 12)
      rect(ctx, 3, 13, 10, 2, css(PIXEL_PALETTE.ink))
      break
    case 'r':
      fill(ctx, PIXEL_PALETTE.redTrim)
      for (let y = 0; y < TILE_SIZE; y += 4) {
        rect(ctx, 0, y + 3, TILE_SIZE, 1, css(PIXEL_PALETTE.shadow))
        rect(ctx, 1, y + 1, 5, 1, css(PIXEL_PALETTE.pathLight))
      }
      break
    case 'w':
      fill(ctx, PIXEL_PALETTE.skin)
      for (let x = 0; x < TILE_SIZE; x += 4) {
        rect(ctx, x, 0, 1, TILE_SIZE, css(PIXEL_PALETTE.bark))
        rect(ctx, x + 1, 2, 1, 5, css(PIXEL_PALETTE.skinLight))
      }
      break
    case 'f':
      fill(ctx, PIXEL_PALETTE.pathLight)
      for (let y = 0; y < TILE_SIZE; y += 5) {
        rect(ctx, 0, y, TILE_SIZE, 1, css(PIXEL_PALETTE.path))
        rect(ctx, (y * 3) % TILE_SIZE, y + 2, 3, 1, css(PIXEL_PALETTE.skinLight))
      }
      break
    case 'k':
      fill(ctx, PIXEL_PALETTE.stone)
      rect(ctx, 0, 5, TILE_SIZE, 1, css(PIXEL_PALETTE.stoneDark))
      rect(ctx, 0, 11, TILE_SIZE, 1, css(PIXEL_PALETTE.stoneDark))
      rect(ctx, 7, 0, 1, 6, css(PIXEL_PALETTE.stoneDark))
      rect(ctx, 3, 6, 1, 5, css(PIXEL_PALETTE.stoneDark))
      rect(ctx, 11, 12, 1, 4, css(PIXEL_PALETTE.stoneDark))
      rect(ctx, 1, 1, 5, 3, css(PIXEL_PALETTE.warriorSteel))
      break
    case 's':
      fill(ctx, PIXEL_PALETTE.bark)
      rect(ctx, 3, 3, 10, 9, css(PIXEL_PALETTE.skinDark))
      rect(ctx, 5, 5, 6, 5, css(PIXEL_PALETTE.path))
      rect(ctx, 7, 6, 2, 3, css(PIXEL_PALETTE.bark))
      rect(ctx, 3, 12, 10, 2, css(PIXEL_PALETTE.leather))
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
    const variants = ['.', ',', '~'].includes(tile.char) ? SURFACE_VARIANTS : 1
    for (let variant = 0; variant < variants; variant += 1) {
      createPixelTexture(scene, tileTextureKey(tile.char, variant), tile.char, variant, drawTile)
    }
  }
  for (const accent of ['chest', 'workbench', 'forge']) {
    createPixelTexture(scene, tileTextureKey(accent), accent, 0, drawTile)
  }
}
