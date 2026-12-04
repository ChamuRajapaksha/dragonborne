import { describe, expect, it } from 'vitest'
import { matchesTrigger, tipForTrigger, unseenTipIds } from './logic'
import type { OnboardingTip } from './types'

const areaTip: OnboardingTip = {
  id: 'area:forest',
  trigger: { kind: 'area', areaId: 'forest' },
  title: 'Forest',
  body: ['one'],
}

const npcTip: OnboardingTip = {
  id: 'npc:guide',
  trigger: { kind: 'npc', npcId: 'forest-guide' },
  title: 'Guide',
  body: ['one'],
}

const treeTip: OnboardingTip = {
  id: 'tree:first',
  trigger: { kind: 'tree' },
  title: 'Trees',
  body: ['one'],
}

const caveTreeTip: OnboardingTip = {
  id: 'tree:cave',
  trigger: { kind: 'tree', areaId: 'cave' },
  title: 'Cave trees',
  body: ['one'],
  priority: 5,
}

const tips = [areaTip, npcTip, treeTip, caveTreeTip]
const none = new Set<string>()

describe('matchesTrigger', () => {
  it('matches an area only in the same area', () => {
    expect(matchesTrigger(areaTip, { kind: 'area', areaId: 'forest' })).toBe(true)
    expect(matchesTrigger(areaTip, { kind: 'area', areaId: 'village' })).toBe(false)
  })

  it('matches an npc only by id', () => {
    expect(matchesTrigger(npcTip, { kind: 'npc', npcId: 'forest-guide' })).toBe(true)
    expect(matchesTrigger(npcTip, { kind: 'npc', npcId: 'village-smith' })).toBe(false)
  })

  it('lets a global tree tip fire in any area', () => {
    expect(matchesTrigger(treeTip, { kind: 'tree' })).toBe(true)
    expect(matchesTrigger(treeTip, { kind: 'tree', areaId: 'cave' })).toBe(true)
  })

  it('keeps an area-scoped tree tip inside its area', () => {
    expect(matchesTrigger(caveTreeTip, { kind: 'tree', areaId: 'cave' })).toBe(true)
    expect(matchesTrigger(caveTreeTip, { kind: 'tree', areaId: 'forest' })).toBe(false)
  })

  it('does not cross trigger kinds', () => {
    expect(matchesTrigger(areaTip, { kind: 'tree', areaId: 'forest' })).toBe(false)
    expect(matchesTrigger(treeTip, { kind: 'area', areaId: 'forest' })).toBe(false)
  })
})

describe('tipForTrigger', () => {
  it('returns null when nothing matches', () => {
    expect(tipForTrigger(tips, { kind: 'area', areaId: 'cave' }, none)).toBeNull()
  })

  it('skips tips already seen', () => {
    const seen = new Set(['area:forest'])
    expect(tipForTrigger(tips, { kind: 'area', areaId: 'forest' }, seen)).toBeNull()
  })

  it('prefers the higher-priority tree tip in the cave', () => {
    expect(tipForTrigger(tips, { kind: 'tree', areaId: 'cave' }, none)).toBe(caveTreeTip)
  })

  it('falls back to the global tree tip elsewhere', () => {
    expect(tipForTrigger(tips, { kind: 'tree', areaId: 'forest' }, none)).toBe(treeTip)
  })

  it('keeps data order when priorities tie', () => {
    const first: OnboardingTip = { ...areaTip, id: 'first' }
    const second: OnboardingTip = { ...areaTip, id: 'second' }
    expect(tipForTrigger([first, second], { kind: 'area', areaId: 'forest' }, none)).toBe(first)
  })
})

describe('unseenTipIds', () => {
  it('lists only ids that have not been seen, in data order', () => {
    const seen = new Set(['npc:guide', 'tree:cave'])
    expect(unseenTipIds(tips, seen)).toEqual(['area:forest', 'tree:first'])
  })
})
