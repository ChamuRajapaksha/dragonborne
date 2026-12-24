import { describe, expect, it } from 'vitest'
import { CLASSES } from '../character/classes'
import {
  CHARACTER_STYLES,
  SPRITE_FRAME_COUNT,
  SPRITE_FRAME_HEIGHT,
  SPRITE_FRAME_WIDTH,
  SPRITE_SHEET_COLUMNS,
  SPRITE_SHEET_ROWS,
  SPRITE_DIRECTIONS,
  characterAnimationKey,
  characterSpriteKey,
  spriteFrameIndex,
  spriteFrameIndices,
  spriteFrameInfo,
  spriteFramePosition,
} from './sprites'

describe('sprite frame layout', () => {
  it('maps idle frames independently of direction', () => {
    expect(spriteFrameIndex('idle')).toBe(0)
    expect(spriteFrameIndex('idle', 'up', 1)).toBe(1)
    expect(spriteFrameIndex('idle', 'down', 2)).toBe(0)
  })

  it('maps walk frames by direction', () => {
    expect(spriteFrameIndex('walk', 'down', 0)).toBe(2)
    expect(spriteFrameIndex('walk', 'left', 0)).toBe(6)
    expect(spriteFrameIndex('walk', 'right', 0)).toBe(10)
    expect(spriteFrameIndex('walk', 'up', 0)).toBe(14)
    expect(spriteFrameIndex('walk', 'up', 4)).toBe(14)
  })

  it('lays frames out on a six by three sheet', () => {
    expect(spriteFramePosition(0)).toEqual({ x: 0, y: 0 })
    expect(spriteFramePosition(5)).toEqual({ x: 80, y: 0 })
    expect(spriteFramePosition(6)).toEqual({ x: 0, y: 24 })
    expect(spriteFramePosition(17)).toEqual({ x: 80, y: 48 })
    expect(spriteFramePosition(SPRITE_FRAME_COUNT)).toEqual({ x: 0, y: 0 })
    expect(spriteFramePosition(-1)).toEqual({ x: 80, y: 48 })
  })

  it('recovers animation metadata from frame index', () => {
    expect(spriteFrameInfo(0)).toEqual({ animation: 'idle', direction: 'down', frame: 0 })
    expect(spriteFrameInfo(6)).toEqual({ animation: 'walk', direction: 'left', frame: 0 })
    expect(spriteFrameInfo(17)).toEqual({ animation: 'walk', direction: 'up', frame: 3 })
  })

  it('lists frames for animation setup', () => {
    expect(spriteFrameIndices('idle')).toEqual([0, 1])
    expect(spriteFrameIndices('walk', 'up')).toEqual([14, 15, 16, 17])
  })

  it('builds stable texture and animation keys', () => {
    expect(characterSpriteKey('mage')).toBe('sprite:class:mage')
    expect(characterAnimationKey('mage', 'idle')).toBe('sprite:class:mage:idle')
    expect(characterAnimationKey('warrior', 'walk', 'left')).toBe('sprite:class:warrior:walk:left')
  })

  it('round-trips all 18 frames between index and animation metadata', () => {
    for (let index = 0; index < SPRITE_FRAME_COUNT; index += 1) {
      const info = spriteFrameInfo(index)
      expect(spriteFrameIndex(info.animation, info.direction, info.frame)).toBe(index)
      const { x, y } = spriteFramePosition(index)
      expect(x % SPRITE_FRAME_WIDTH).toBe(0)
      expect(y % SPRITE_FRAME_HEIGHT).toBe(0)
      expect(x).toBeLessThan(SPRITE_FRAME_WIDTH * SPRITE_SHEET_COLUMNS)
      expect(y).toBeLessThan(SPRITE_FRAME_HEIGHT * SPRITE_SHEET_ROWS)
    }
  })

  it('maps every direction to a contiguous four-frame walk range', () => {
    SPRITE_DIRECTIONS.forEach((direction, directionIndex) => {
      const start = 2 + directionIndex * 4
      expect(spriteFrameIndices('walk', direction)).toEqual([start, start + 1, start + 2, start + 3])
      for (let frame = 0; frame < 4; frame += 1) {
        expect(spriteFrameInfo(start + frame)).toEqual({ animation: 'walk', direction, frame })
      }
    })
  })

  it('normalizes out-of-range frame positions', () => {
    expect(spriteFramePosition(SPRITE_FRAME_COUNT + 3)).toEqual(spriteFramePosition(3))
    expect(spriteFramePosition(-SPRITE_FRAME_COUNT - 2)).toEqual(spriteFramePosition(16))
  })

  it('defines a character style for every class', () => {
    expect(CLASSES.length).toBeGreaterThan(0)
    for (const entry of CLASSES) {
      expect(CHARACTER_STYLES[entry.id]).toBeDefined()
    }
  })
})
