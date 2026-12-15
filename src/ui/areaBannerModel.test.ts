import { describe, expect, it } from 'vitest'
import { areaBannerView } from './areaBannerModel'

describe('areaBannerView', () => {
  it('returns null when unchanged or missing', () => {
    expect(areaBannerView(null, null)).toBeNull()
    expect(areaBannerView('forest|camp', 'forest|camp')).toBeNull()
  })

  it('builds a label for area and room', () => {
    expect(areaBannerView(null, 'village|emberhold')).toEqual({
      area: 'village',
      room: 'emberhold',
      label: 'village — emberhold',
    })
    expect(areaBannerView('village|emberhold', 'forest')).toEqual({
      area: 'forest',
      room: null,
      label: 'forest',
    })
  })
})