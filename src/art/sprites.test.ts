import { describe, expect, it } from 'vitest'
import {
  SPRITE_FRAME_COUNT,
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
})
