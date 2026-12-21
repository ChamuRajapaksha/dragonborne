import type Phaser from 'phaser'
import { CLASSES } from '../character/classes'
import { PIXEL_PALETTE, css } from './palette'
import { outline, put, rect } from './pixel'

export const SPRITE_FRAME_WIDTH = 16
export const SPRITE_FRAME_HEIGHT = 24
export const SPRITE_SHEET_COLUMNS = 6
export const SPRITE_SHEET_ROWS = 3
export const SPRITE_FRAME_COUNT = SPRITE_SHEET_COLUMNS * SPRITE_SHEET_ROWS
export const IDLE_FRAME_COUNT = 2
export const WALK_FRAME_COUNT = 4

export const SPRITE_DIRECTIONS = ['down', 'left', 'right', 'up'] as const

export type SpriteDirection = (typeof SPRITE_DIRECTIONS)[number]
export type SpriteAnimation = 'idle' | 'walk'
export type CharacterHat = 'helm' | 'hood' | 'point' | 'circlet' | 'cloak' | 'cap' | 'none'
export type CharacterProp = 'sword' | 'dagger' | 'staff' | 'mace' | 'bow' | 'lute' | 'none'

export interface CharacterStyle {
  primary: number
  secondary: number
  accent: number
  hat: CharacterHat
  prop: CharacterProp
  wide: boolean
}

export interface SpriteFramePosition {
  x: number
  y: number
}

export interface SpriteFrameInfo {
  animation: SpriteAnimation
  direction: SpriteDirection
  frame: number
}

export const CHARACTER_STYLES: Readonly<Record<string, CharacterStyle>> = {
  warrior: {
    primary: PIXEL_PALETTE.warriorSteel,
    secondary: PIXEL_PALETTE.redTrim,
    accent: PIXEL_PALETTE.gold,
    hat: 'helm',
    prop: 'sword',
    wide: true,
  },
  rogue: {
    primary: PIXEL_PALETTE.bark,
    secondary: PIXEL_PALETTE.rogueGreen,
    accent: PIXEL_PALETTE.leather,
    hat: 'hood',
    prop: 'dagger',
    wide: false,
  },
  mage: {
    primary: PIXEL_PALETTE.mageRobe,
    secondary: PIXEL_PALETTE.steel,
    accent: PIXEL_PALETTE.mageGlow,
    hat: 'point',
    prop: 'staff',
    wide: false,
  },
  cleric: {
    primary: PIXEL_PALETTE.clericCream,
    secondary: PIXEL_PALETTE.gold,
    accent: PIXEL_PALETTE.goldDark,
    hat: 'circlet',
    prop: 'mace',
    wide: false,
  },
  ranger: {
    primary: PIXEL_PALETTE.rangerGreen,
    secondary: PIXEL_PALETTE.skinDark,
    accent: PIXEL_PALETTE.leather,
    hat: 'cloak',
    prop: 'bow',
    wide: false,
  },
  bard: {
    primary: PIXEL_PALETTE.bardPlum,
    secondary: PIXEL_PALETTE.gold,
    accent: PIXEL_PALETTE.skinDark,
    hat: 'cap',
    prop: 'lute',
    wide: false,
  },
}

const DEFAULT_CHARACTER_STYLE: CharacterStyle = {
  primary: PIXEL_PALETTE.skinLight,
  secondary: PIXEL_PALETTE.bark,
  accent: PIXEL_PALETTE.leather,
  hat: 'none',
  prop: 'none',
  wide: false,
}

function normalizeIndex(index: number): number {
  return ((index % SPRITE_FRAME_COUNT) + SPRITE_FRAME_COUNT) % SPRITE_FRAME_COUNT
}

export function characterSpriteKey(classId: string): string {
  return `sprite:class:${classId}`
}

export function characterAnimationKey(
  classId: string,
  animation: SpriteAnimation,
  direction?: SpriteDirection,
): string {
  const suffix = direction ? `:${direction}` : ''
  return `${characterSpriteKey(classId)}:${animation}${suffix}`
}

export function spriteFrameIndex(
  animation: SpriteAnimation,
  direction: SpriteDirection = 'down',
  frame = 0,
): number {
  if (animation === 'idle') return frame % IDLE_FRAME_COUNT
  const directionIndex = Math.max(0, SPRITE_DIRECTIONS.indexOf(direction))
  return IDLE_FRAME_COUNT + directionIndex * WALK_FRAME_COUNT + (frame % WALK_FRAME_COUNT)
}

export function spriteFrameIndices(
  animation: SpriteAnimation,
  direction: SpriteDirection = 'down',
): number[] {
  const count = animation === 'idle' ? IDLE_FRAME_COUNT : WALK_FRAME_COUNT
  return Array.from({ length: count }, (_, frame) => spriteFrameIndex(animation, direction, frame))
}

export function spriteFramePosition(index: number): SpriteFramePosition {
  const normalized = normalizeIndex(index)
  return {
    x: (normalized % SPRITE_SHEET_COLUMNS) * SPRITE_FRAME_WIDTH,
    y: Math.floor(normalized / SPRITE_SHEET_COLUMNS) * SPRITE_FRAME_HEIGHT,
  }
}

export function spriteFrameInfo(index: number): SpriteFrameInfo {
  const normalized = normalizeIndex(index)
  if (normalized < IDLE_FRAME_COUNT) {
    return { animation: 'idle', direction: 'down', frame: normalized }
  }
  const walkIndex = normalized - IDLE_FRAME_COUNT
  return {
    animation: 'walk',
    direction: SPRITE_DIRECTIONS[Math.floor(walkIndex / WALK_FRAME_COUNT)],
    frame: walkIndex % WALK_FRAME_COUNT,
  }
}

function drawFace(ctx: CanvasRenderingContext2D, direction: SpriteDirection): void {
  if (direction === 'up') {
    rect(ctx, 5, 4, 6, 2, css(PIXEL_PALETTE.skinDark))
    return
  }
  if (direction === 'left') {
    put(ctx, 6, 6, css(PIXEL_PALETTE.ink))
    put(ctx, 5, 7, css(PIXEL_PALETTE.skinDark))
    return
  }
  if (direction === 'right') {
    put(ctx, 9, 6, css(PIXEL_PALETTE.ink))
    put(ctx, 10, 7, css(PIXEL_PALETTE.skinDark))
    return
  }
  put(ctx, 6, 6, css(PIXEL_PALETTE.ink))
  put(ctx, 9, 6, css(PIXEL_PALETTE.ink))
  put(ctx, 8, 8, css(PIXEL_PALETTE.skinDark))
}

function drawHat(ctx: CanvasRenderingContext2D, style: CharacterStyle): void {
  switch (style.hat) {
    case 'helm':
      rect(ctx, 4, 3, 8, 3, css(PIXEL_PALETTE.warriorSteel))
      rect(ctx, 4, 5, 8, 1, css(PIXEL_PALETTE.redTrim))
      put(ctx, 8, 3, css(PIXEL_PALETTE.gold))
      break
    case 'hood':
      rect(ctx, 4, 2, 8, 4, css(style.primary))
      rect(ctx, 3, 5, 2, 5, css(style.secondary))
      rect(ctx, 11, 5, 2, 5, css(style.secondary))
      break
    case 'point':
      rect(ctx, 5, 2, 6, 3, css(style.primary))
      rect(ctx, 6, 0, 4, 2, css(style.primary))
      put(ctx, 8, 1, css(PIXEL_PALETTE.mageGlow))
      break
    case 'circlet':
      rect(ctx, 5, 3, 6, 1, css(PIXEL_PALETTE.gold))
      put(ctx, 8, 2, css(PIXEL_PALETTE.clericCream))
      break
    case 'cloak':
      rect(ctx, 4, 3, 8, 2, css(style.primary))
      rect(ctx, 3, 9, 2, 7, css(style.primary))
      rect(ctx, 11, 9, 2, 7, css(style.primary))
      break
    case 'cap':
      rect(ctx, 5, 2, 6, 2, css(style.primary))
      rect(ctx, 10, 1, 3, 1, css(style.secondary))
      put(ctx, 12, 0, css(PIXEL_PALETTE.gold))
      break
    case 'none':
      rect(ctx, 5, 3, 6, 2, css(PIXEL_PALETTE.skinDark))
      break
  }
}

function drawProp(ctx: CanvasRenderingContext2D, style: CharacterStyle): void {
  switch (style.prop) {
    case 'sword':
      rect(ctx, 13, 5, 1, 10, css(PIXEL_PALETTE.warriorSteel))
      rect(ctx, 12, 14, 3, 1, css(PIXEL_PALETTE.gold))
      rect(ctx, 13, 15, 1, 2, css(PIXEL_PALETTE.leather))
      break
    case 'dagger':
      rect(ctx, 13, 11, 1, 5, css(PIXEL_PALETTE.steel))
      put(ctx, 13, 16, css(PIXEL_PALETTE.leather))
      break
    case 'staff':
      rect(ctx, 13, 3, 1, 17, css(PIXEL_PALETTE.bark))
      rect(ctx, 12, 1, 3, 3, css(PIXEL_PALETTE.mageGlow))
      break
    case 'mace':
      rect(ctx, 13, 8, 1, 10, css(PIXEL_PALETTE.bark))
      rect(ctx, 12, 5, 3, 3, css(PIXEL_PALETTE.stoneLight))
      put(ctx, 13, 6, css(PIXEL_PALETTE.gold))
      break
    case 'bow':
      rect(ctx, 13, 7, 1, 10, css(PIXEL_PALETTE.skinDark))
      put(ctx, 14, 9, css(PIXEL_PALETTE.rangerGreen))
      put(ctx, 14, 15, css(PIXEL_PALETTE.rangerGreen))
      rect(ctx, 12, 7, 1, 1, css(PIXEL_PALETTE.stoneLight))
      rect(ctx, 12, 16, 1, 1, css(PIXEL_PALETTE.stoneLight))
      break
    case 'lute':
      rect(ctx, 12, 11, 3, 4, css(PIXEL_PALETTE.bardPlum))
      rect(ctx, 13, 8, 1, 4, css(PIXEL_PALETTE.skinDark))
      put(ctx, 13, 12, css(PIXEL_PALETTE.gold))
      break
    case 'none':
      break
  }
}

export function drawCharacterFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  style: CharacterStyle = DEFAULT_CHARACTER_STYLE,
  frameIndex = 0,
): void {
  const info = spriteFrameInfo(frameIndex)
  const step = info.animation === 'walk' ? [0, 1, 0, -1][info.frame] : 0
  const bob = info.animation === 'walk' && (info.frame === 1 || info.frame === 3) ? 1 : 0
  const torsoX = style.wide ? 3 : 4
  const torsoWidth = style.wide ? 10 : 8
  const leftArmX = style.wide ? 2 : 3
  const rightArmX = style.wide ? 13 : 12

  ctx.save()
  ctx.translate(x, y)
  rect(ctx, 4, 21, 8, 1, css(PIXEL_PALETTE.shadow))
  ctx.save()
  ctx.translate(0, -bob)

  rect(ctx, 5 + step, 17, 2, 4, css(PIXEL_PALETTE.leather))
  rect(ctx, 9 - step, 17, 2, 4, css(PIXEL_PALETTE.leather))
  put(ctx, 5 + step, 21, css(PIXEL_PALETTE.ink))
  put(ctx, 10 - step, 21, css(PIXEL_PALETTE.ink))

  outline(ctx, torsoX, 10, torsoWidth, 8, css(PIXEL_PALETTE.ink))
  rect(ctx, torsoX + 1, 11, torsoWidth - 2, 6, css(style.primary))
  rect(ctx, torsoX + 1, 11, 2, 6, css(style.secondary))
  rect(ctx, torsoX + torsoWidth - 3, 11, 1, 6, css(PIXEL_PALETTE.shadow))
  rect(ctx, torsoX + 4, 13, 2, 1, css(style.accent))

  rect(ctx, leftArmX, 11, 2, 5, css(style.secondary))
  rect(ctx, rightArmX, 11, 2, 5, css(style.secondary))
  put(ctx, leftArmX, 16, css(PIXEL_PALETTE.skin))
  put(ctx, rightArmX + 1, 16, css(PIXEL_PALETTE.skin))

  outline(ctx, 4, 3, 8, 8, css(PIXEL_PALETTE.ink))
  rect(ctx, 5, 4, 6, 6, css(PIXEL_PALETTE.skin))
  rect(ctx, 5, 4, 6, 2, css(PIXEL_PALETTE.skinLight))
  drawFace(ctx, info.direction)
  drawHat(ctx, style)
  drawProp(ctx, style)

  ctx.restore()
  ctx.restore()
}

export function ensureCharacterSprites(
  scene: Phaser.Scene,
  classIds: readonly string[] = CLASSES.map((entry) => entry.id),
): void {
  for (const classId of classIds) {
    const key = characterSpriteKey(classId)
    if (scene.textures.exists(key)) continue
    const sheet = scene.textures.createCanvas(
      key,
      SPRITE_FRAME_WIDTH * SPRITE_SHEET_COLUMNS,
      SPRITE_FRAME_HEIGHT * SPRITE_SHEET_ROWS,
    )
    if (!sheet) continue
    sheet.context.imageSmoothingEnabled = false
    const style = CHARACTER_STYLES[classId] ?? DEFAULT_CHARACTER_STYLE
    for (let index = 0; index < SPRITE_FRAME_COUNT; index += 1) {
      const { x, y } = spriteFramePosition(index)
      drawCharacterFrame(sheet.context, x, y, style, index)
      sheet.add(index, 0, x, y, SPRITE_FRAME_WIDTH, SPRITE_FRAME_HEIGHT)
    }
    sheet.refresh()
  }
}
