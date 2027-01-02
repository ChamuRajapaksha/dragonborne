import type Phaser from 'phaser'
import { PIXEL_PALETTE, css } from './palette'
import { rect, seededRandom } from './pixel'

export const TREE_SPRITE_WIDTH = 48
export const TREE_SPRITE_HEIGHT = 60
export const STUMP_SPRITE_SIZE = 16
export const TREE_ART_VARIANTS = 4

const SHADOW_RGBA = 'rgba(22, 18, 13, 0.3)'

export function treeTextureKey(variant: number): string {
  return `tree:${variant}`
}

export function stumpTextureKey(variant: number): string {
  return `stump:${variant}`
}

function fillEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
    const dy = (y + 0.5 - cy) / ry
    if (Math.abs(dy) > 1) continue
    const half = rx * Math.sqrt(1 - dy * dy)
    const left = Math.ceil(cx - half - 0.5)
    const right = Math.floor(cx + half - 0.5)
    if (right >= left) rect(ctx, left, y, right - left + 1, 1, color)
  }
}

interface LeafLobe {
  x: number
  y: number
  rx: number
  ry: number
  lit: boolean
}

function lobesFor(variant: number, random: () => number): LeafLobe[] {
  const count = 5 + (variant % 2)
  const lobes: LeafLobe[] = [
    { x: 24, y: 24, rx: 12, ry: 11, lit: true },
  ]
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2 + variant * 0.37 + (random() - 0.5) * 0.35
    const radiusX = 9.5 + random() * 2.5
    const radiusY = 7.5 + random() * 2
    lobes.push({
      x: 24 + Math.cos(angle) * radiusX,
      y: 26 + Math.sin(angle) * radiusY * 0.8,
      rx: 7 + random() * 2.5,
      ry: 6.5 + random() * 2,
      lit: Math.cos(angle) < 0.1 && Math.sin(angle) < 0.4,
    })
  }
  return lobes
}

function paintTrunk(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  variant: number,
): void {
  const lean = variant % 2 === 0 ? 0 : variant === 1 ? -1 : 1
  for (let y = 34; y < 57; y += 1) {
    const progress = (y - 34) / 23
    const half = Math.round(2.5 + progress * 2)
    const x = 24 + lean + Math.round(lean * progress)
    rect(ctx, x - half - 1, y, half * 2 + 3, 1, css(PIXEL_PALETTE.leather))
    rect(ctx, x - half, y, half * 2 + 1, 1, css(PIXEL_PALETTE.skinDark))
    rect(ctx, x - half + 1, y, Math.max(1, half), 1, css(PIXEL_PALETTE.skin))
    if (half > 2) rect(ctx, x - half + 1, y, 1, 1, css(PIXEL_PALETTE.skinLight))
    if (random() > 0.78) {
      rect(ctx, x + Math.floor(random() * (half + 1)), y, 1, 1, css(PIXEL_PALETTE.leather))
    }
  }
  rect(ctx, 21 + lean, 55, 3, 2, css(PIXEL_PALETTE.skinDark))
  rect(ctx, 25 + lean, 55, 3, 2, css(PIXEL_PALETTE.leather))
}

function paintCrown(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  variant: number,
): void {
  const lobes = lobesFor(variant, random)

  for (const lobe of lobes) {
    fillEllipse(ctx, lobe.x + 1, lobe.y + 2, lobe.rx, lobe.ry, css(PIXEL_PALETTE.leafDeep))
  }
  for (const lobe of lobes) {
    fillEllipse(ctx, lobe.x, lobe.y + 1, lobe.rx - 0.5, lobe.ry - 0.5, css(PIXEL_PALETTE.leafShadow))
  }
  for (const lobe of lobes) {
    fillEllipse(ctx, lobe.x - 1, lobe.y - 1, lobe.rx - 1.5, lobe.ry - 1.5, css(PIXEL_PALETTE.leafMid))
  }
  fillEllipse(ctx, 23, 24, 11, 9, css(PIXEL_PALETTE.leafMid))

  for (const lobe of lobes) {
    if (!lobe.lit) continue
    fillEllipse(
      ctx,
      lobe.x - lobe.rx * 0.35,
      lobe.y - lobe.ry * 0.45,
      lobe.rx * 0.4,
      lobe.ry * 0.3,
      css(PIXEL_PALETTE.grassLight),
    )
    fillEllipse(
      ctx,
      lobe.x - lobe.rx * 0.4,
      lobe.y - lobe.ry * 0.5,
      lobe.rx * 0.22,
      lobe.ry * 0.16,
      css(PIXEL_PALETTE.leafBright),
    )
  }

  for (let index = 0; index < 14; index += 1) {
    const angle = random() * Math.PI * 2
    const x = Math.round(24 + Math.cos(angle) * 20)
    const y = Math.round(26 + Math.sin(angle) * 16)
    rect(ctx, x, y, 2, 1, css(PIXEL_PALETTE.leafDeep))
  }
  for (let index = 0; index < 5; index += 1) {
    const angle = -Math.PI * 0.75 + random() * Math.PI * 0.75
    const x = Math.round(24 + Math.cos(angle) * 18)
    const y = Math.round(26 + Math.sin(angle) * 14)
    rect(ctx, x, y, 2, 2, css(PIXEL_PALETTE.leafBright))
  }
}

export function paintTree(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  variant: number,
): void {
  const safeVariant = Math.abs(variant) % TREE_ART_VARIANTS
  fillEllipse(ctx, 26, 54, 15, 5, SHADOW_RGBA)
  paintTrunk(ctx, random, safeVariant)
  paintCrown(ctx, random, safeVariant)
}

export function paintStump(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  variant: number,
): void {
  const safeVariant = Math.abs(variant) % TREE_ART_VARIANTS
  fillEllipse(ctx, 9, 13, 6, 2, SHADOW_RGBA)
  rect(ctx, 4, 9, 8, 4, css(PIXEL_PALETTE.leather))
  rect(ctx, 5, 9, 6, 4, css(PIXEL_PALETTE.skinDark))
  rect(ctx, 5, 10, 1, 3, css(PIXEL_PALETTE.skin))
  rect(ctx, 3, 12, 2, 2, css(PIXEL_PALETTE.leather))
  rect(ctx, 11, 12, 2, 2, css(PIXEL_PALETTE.leather))
  fillEllipse(ctx, 8, 9, 4, 2.5, css(PIXEL_PALETTE.skin))
  fillEllipse(ctx, 7.5, 8.5, 2.5, 1.5, css(PIXEL_PALETTE.skinLight))
  rect(ctx, 8 + (safeVariant % 2), 8, 2, 1, css(PIXEL_PALETTE.pathDark))
  if (random() > 0.5) rect(ctx, 6, 9, 1, 1, css(PIXEL_PALETTE.skinDark))
}

export function treeVariantFor(x: number, y: number, seed = 0): number {
  let hash = (Math.imul(x + 17, 0x27d4eb2d) ^ Math.imul(y + 31, 0x165667b1) ^ Math.imul(seed, 0x9e3779b9)) >>> 0
  hash = Math.imul(hash ^ (hash >>> 15), 0x85ebca6b) >>> 0
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35) >>> 0
  return ((hash ^ (hash >>> 16)) >>> 0) % TREE_ART_VARIANTS
}

function createTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  painter: (ctx: CanvasRenderingContext2D, random: () => number, variant: number) => void,
  variant: number,
): void {
  if (scene.textures.exists(key)) return
  const canvas = scene.textures.createCanvas(key, width, height)
  if (!canvas) return
  canvas.context.imageSmoothingEnabled = false
  painter(canvas.context, seededRandom((variant + 1) * 2654435761 + width * 31), variant)
  canvas.refresh()
}

export function ensureTreeTextures(scene: Phaser.Scene): void {
  for (let variant = 0; variant < TREE_ART_VARIANTS; variant += 1) {
    createTexture(
      scene,
      treeTextureKey(variant),
      TREE_SPRITE_WIDTH,
      TREE_SPRITE_HEIGHT,
      paintTree,
      variant,
    )
    createTexture(
      scene,
      stumpTextureKey(variant),
      STUMP_SPRITE_SIZE,
      STUMP_SPRITE_SIZE,
      paintStump,
      variant,
    )
  }
}
