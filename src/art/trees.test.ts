import { describe, expect, it } from 'vitest'
import {
  STUMP_SPRITE_SIZE,
  TREE_ART_VARIANTS,
  TREE_SPRITE_HEIGHT,
  TREE_SPRITE_WIDTH,
  paintStump,
  paintTree,
  stumpTextureKey,
  treeTextureKey,
  treeVariantFor,
} from './trees'
import { seededRandom } from './pixel'

interface RectCall {
  x: number
  y: number
  w: number
  h: number
  color: string
}

function recordingContext(): { ctx: CanvasRenderingContext2D; calls: RectCall[] } {
  const calls: RectCall[] = []
  const ctx = {
    fillStyle: '',
    fillRect(this: { fillStyle: string }, x: number, y: number, w: number, h: number) {
      calls.push({ x, y, w, h, color: this.fillStyle })
    },
  } as unknown as CanvasRenderingContext2D
  return { ctx, calls }
}

describe('tree sprite painters', () => {
  it('paints shadow, trunk and shaded crown inside the sprite bounds', () => {
    const { ctx, calls } = recordingContext()
    paintTree(ctx, seededRandom(42), 0)

    expect(calls.length).toBeGreaterThan(100)
    for (const call of calls) {
      expect(call.x).toBeGreaterThanOrEqual(0)
      expect(call.y).toBeGreaterThanOrEqual(0)
      expect(call.x + call.w).toBeLessThanOrEqual(TREE_SPRITE_WIDTH)
      expect(call.y + call.h).toBeLessThanOrEqual(TREE_SPRITE_HEIGHT)
    }
    expect(calls.some((call) => call.color.startsWith('rgba(') && call.y >= 45)).toBe(true)
    expect(calls.some((call) => call.color === '#7a4a24' && call.y >= 36)).toBe(true)
    expect(calls.some((call) => call.color === '#123f1c' && call.y < 45)).toBe(true)
    expect(calls.some((call) => call.color === '#3c9b34' && call.y < 40)).toBe(true)
    expect(calls.some((call) => call.color === '#a8e85a' && call.y < 35)).toBe(true)
  })

  it('is deterministic for a given seed and variant', () => {
    const first = recordingContext()
    const second = recordingContext()
    paintTree(first.ctx, seededRandom(99), 2)
    paintTree(second.ctx, seededRandom(99), 2)
    expect(first.calls).toEqual(second.calls)
  })

  it('gives each variant a distinct silhouette', () => {
    const signatures = Array.from({ length: TREE_ART_VARIANTS }, (_, variant) => {
      const { ctx, calls } = recordingContext()
      paintTree(ctx, seededRandom((variant + 1) * 2654435761), variant)
      return JSON.stringify(calls)
    })
    expect(new Set(signatures).size).toBe(TREE_ART_VARIANTS)
  })

  it('paints a stump with bark, cut wood and a ground shadow', () => {
    const { ctx, calls } = recordingContext()
    paintStump(ctx, seededRandom(7), 1)
    expect(calls.length).toBeGreaterThan(12)
    for (const call of calls) {
      expect(call.x).toBeGreaterThanOrEqual(0)
      expect(call.y).toBeGreaterThanOrEqual(0)
      expect(call.x + call.w).toBeLessThanOrEqual(STUMP_SPRITE_SIZE)
      expect(call.y + call.h).toBeLessThanOrEqual(STUMP_SPRITE_SIZE)
    }
    expect(calls.some((call) => call.color.startsWith('rgba('))).toBe(true)
    expect(calls.some((call) => call.color === '#4a2e14')).toBe(true)
    expect(calls.some((call) => call.color === '#d8b07a')).toBe(true)
  })
})

describe('tree texture selection', () => {
  it('returns stable keys for every variant', () => {
    expect(treeTextureKey(0)).toBe('tree:0')
    expect(stumpTextureKey(3)).toBe('stump:3')
  })

  it('picks a deterministic variant in range for every tile', () => {
    for (let x = 0; x < 12; x += 1) {
      for (let y = 0; y < 12; y += 1) {
        const variant = treeVariantFor(x, y, 42)
        expect(variant).toBeGreaterThanOrEqual(0)
        expect(variant).toBeLessThan(TREE_ART_VARIANTS)
        expect(treeVariantFor(x, y, 42)).toBe(variant)
      }
    }
    const variants = new Set(
      Array.from({ length: 40 }, (_, index) => treeVariantFor(index, index * 3, 42)),
    )
    expect(variants.size).toBeGreaterThan(1)
  })
})
