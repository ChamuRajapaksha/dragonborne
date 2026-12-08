import { describe, expect, it } from 'vitest'
import { clamp01, standingToneFromText } from './detail'

describe('clamp01', () => {
  it('clamps numbers into the 0..1 range', () => {
    expect(clamp01(0.4)).toBe(0.4)
    expect(clamp01(0)).toBe(0)
    expect(clamp01(1)).toBe(1)
    expect(clamp01(-1)).toBe(0)
    expect(clamp01(2)).toBe(1)
  })

  it('treats non-finite values as zero', () => {
    expect(clamp01(Number.NaN)).toBe(0)
    expect(clamp01(Number.POSITIVE_INFINITY)).toBe(0)
  })
})

describe('standingToneFromText', () => {
  it('maps friendly standings', () => {
    expect(standingToneFromText('Friendly (120)')).toBe('friendly')
    expect(standingToneFromText('Allied')).toBe('friendly')
    expect(standingToneFromText('Honored')).toBe('friendly')
  })

  it('maps hostile standings', () => {
    expect(standingToneFromText('Hostile (-50)')).toBe('hostile')
    expect(standingToneFromText('Hated')).toBe('hostile')
    expect(standingToneFromText('Unfriendly')).toBe('hostile')
  })

  it('defaults to neutral', () => {
    expect(standingToneFromText('Neutral (0)')).toBe('neutral')
    expect(standingToneFromText('')).toBe('neutral')
    expect(standingToneFromText('Unknown')).toBe('neutral')
  })
})
