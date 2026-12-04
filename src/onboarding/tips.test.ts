import { describe, expect, it } from 'vitest'
import { AREA_IDS } from '../world/maps'
import { getOnboardingTipById, ONBOARDING_TIPS } from './tips'

describe('onboarding tip data', () => {
  it('uses unique ids', () => {
    const ids = ONBOARDING_TIPS.map((tip) => tip.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('gives every tip a title and at least one body line', () => {
    for (const tip of ONBOARDING_TIPS) {
      expect(tip.title.trim().length).toBeGreaterThan(0)
      expect(tip.body.length).toBeGreaterThan(0)
      expect(tip.body.every((line) => line.trim().length > 0)).toBe(true)
    }
  })

  it('covers every area with an area tip', () => {
    for (const areaId of AREA_IDS) {
      const tip = ONBOARDING_TIPS.find(
        (entry) => entry.trigger.kind === 'area' && entry.trigger.areaId === areaId,
      )
      expect(tip, `missing onboarding tip for ${areaId}`).toBeDefined()
    }
  })

  it('points every area tip at a real area', () => {
    for (const tip of ONBOARDING_TIPS) {
      if (tip.trigger.kind !== 'area') continue
      expect(AREA_IDS).toContain(tip.trigger.areaId)
    }
  })

  it('looks tips up by id', () => {
    expect(getOnboardingTipById('area:forest')?.title).toBe('Getting started')
    expect(getOnboardingTipById('missing')).toBeUndefined()
  })
})
