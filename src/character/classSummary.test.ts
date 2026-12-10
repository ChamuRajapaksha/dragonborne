import { describe, expect, it } from 'vitest'
import { CLASSES } from './classes'
import { summarizeClass } from './classSummary'

describe('summarizeClass', () => {
  it('summarizes every class from its highest stat', () => {
    expect(summarizeClass(CLASSES[0])).toEqual({
      classId: 'warrior',
      name: 'Warrior',
      leadStat: 'strength',
      leadValue: 5,
      focus: 'Strength-led',
    })
    expect(summarizeClass(CLASSES[1])).toEqual({
      classId: 'rogue',
      name: 'Rogue',
      leadStat: 'agility',
      leadValue: 5,
      focus: 'Agility-led',
    })
    expect(summarizeClass(CLASSES[2])).toEqual({
      classId: 'mage',
      name: 'Mage',
      leadStat: 'intellect',
      leadValue: 5,
      focus: 'Intellect-led',
    })
  })

  it('is data-driven for class-specific leads', () => {
    expect(summarizeClass(CLASSES[4]).focus).toBe('Agility-led')
    expect(summarizeClass(CLASSES[5]).focus).toBe('Intellect-led')
  })

  it('labels unknown stats by capitalizing them', () => {
    const summary = summarizeClass({
      id: 'custom',
      name: 'Custom',
      stats: { vitality: 7, strength: 2 },
      statGains: {},
    })
    expect(summary).toEqual({
      classId: 'custom',
      name: 'Custom',
      leadStat: 'vitality',
      leadValue: 7,
      focus: 'Vitality-led',
    })
  })
})
