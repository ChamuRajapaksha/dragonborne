import { describe, expect, it } from 'vitest'
import { FACTIONS } from '../../factions'
import { buildReputationRows } from '../../reputation/reputationPanelModel'
import { buildStandingView } from './standingView'

describe('buildStandingView', () => {
  it('renders one neutral card per faction with a zero bar', () => {
    const view = buildStandingView({})

    expect(view.factions).toHaveLength(FACTIONS.length)
    for (const faction of view.factions) {
      expect(faction.value).toBe(0)
      expect(faction.tier).toBe('neutral')
      expect(faction.tone).toBe('neutral')
      expect(faction.barDirection).toBe('positive')
      expect(faction.valueLabel).toBe('Neutral \u00b7 0 / 100')
      expect(faction.description).toBeTruthy()
    }
    expect(view.summary).toBe('5 neutral')
  })

  it('maps tiers to friendly, neutral, and hostile tones', () => {
    const view = buildStandingView({
      emberhold: 35,
      forge: -20,
      archive: 0,
      wardens: 80,
      traders: -60,
    })
    const toneById = new Map(view.factions.map((faction) => [faction.factionId, faction.tone]))

    expect(toneById.get('emberhold')).toBe('friendly')
    expect(toneById.get('wardens')).toBe('friendly')
    expect(toneById.get('archive')).toBe('neutral')
    expect(toneById.get('forge')).toBe('hostile')
    expect(toneById.get('traders')).toBe('hostile')
  })

  it('points the bar in the direction of the standing', () => {
    const view = buildStandingView({ emberhold: 35, forge: -40 })
    const byId = new Map(view.factions.map((faction) => [faction.factionId, faction]))

    expect(byId.get('emberhold')?.barDirection).toBe('positive')
    expect(byId.get('forge')?.barDirection).toBe('negative')
  })

  it('formats the tier and value label for the card header', () => {
    const view = buildStandingView({ emberhold: 35 })
    const emberhold = view.factions.find((faction) => faction.factionId === 'emberhold')

    expect(emberhold?.valueLabel).toBe('Friendly \u00b7 35 / 100')
  })

  it('keeps the reputation panel ordering', () => {
    const values = { archive: 10, emberhold: 35, forge: -20, traders: 35, wardens: 0 }
    const expected = buildReputationRows(values).map((row) => row.factionId)
    const actual = buildStandingView(values).factions.map((faction) => faction.factionId)

    expect(actual).toEqual(expected)
  })

  it('carries the price note through for price-moving factions', () => {
    const view = buildStandingView({ forge: 35, traders: -35 })
    const byId = new Map(view.factions.map((faction) => [faction.factionId, faction]))

    expect(byId.get('forge')?.priceNote).toBe('\u221210% buy, +10% sell')
    expect(byId.get('traders')?.priceNote).toBe('+15% buy, \u221215% sell')
    expect(byId.get('emberhold')?.priceNote).toBeNull()
  })

  it('summarises tiers in row order', () => {
    const view = buildStandingView({ emberhold: 25, wardens: 25, forge: -30 })
    expect(view.summary).toBe('2 friendly \u00b7 2 neutral \u00b7 1 hostile')
  })
})
