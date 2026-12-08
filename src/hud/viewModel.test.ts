import { describe, expect, it } from 'vitest'
import { buildHudViewModel, hudRenderKey } from './viewModel'
import type { HudPreferences, HudSnapshot } from './types'

function prefs(overrides: Partial<HudPreferences> = {}): HudPreferences {
  return {
    version: 1,
    panelOpen: true,
    compact: false,
    visible: {
      level: true,
      gold: true,
      area: true,
      waypoint: true,
      clock: true,
      weather: true,
      selected: true,
      standing: true,
      trackedQuest: true,
      compass: true,
      escort: true,
      torch: true,
      crafted: true,
      stats: false,
    },
    ...overrides,
  }
}

function snapshot(overrides: Partial<HudSnapshot> = {}): HudSnapshot {
  return {
    name: 'Bran',
    className: 'Warrior',
    levelText: 'Lv 2  10/100 XP',
    xpRatio: 0.1,
    xpDetail: '90 XP to next level',
    goldText: '24g',
    areaText: 'Forest',
    waypointText: 'Emberhold: east, 42 tiles',
    clockText: 'Day 1 08:00 morning',
    weatherText: 'Weather: clear',
    selectedText: 'Selected: Axe',
    standingText: 'Standing: Neutral',
    trackedQuestText: 'Quest: Find the cave',
    compassText: 'Quest: Find the cave  NE 120px',
    compassVisible: true,
    escortText: '',
    torchText: 'Torch: none',
    torchVisible: false,
    craftedText: 'Crafted: none',
    stats: { strength: 7, agility: 4, intellect: 2 },
    ...overrides,
  }
}

describe('buildHudViewModel', () => {
  it('builds a view model from legacy snapshot fields', () => {
    const view = buildHudViewModel(snapshot(), prefs())
    expect(view.name).toBe('Bran')
    expect(view.goldText).toBe('24g')
    expect(view.areaText).toBe('Forest')
    expect(view.xpRatio).toBe(0.1)
    expect(view.statsText).toContain('STR 7')
  })

  it('prefers structured detail when present', () => {
    const view = buildHudViewModel(
      snapshot({
        detail: {
          level: { value: 3, max: 10, currentXp: 20, neededXp: 100, remainingXp: 80, maxLevel: false },
          wallet: { gold: 99, text: '99g' },
          world: { area: 'The Thornwood', room: null, clock: '08:15', phase: 'morning', weather: 'rain', underground: false },
          objective: { title: 'Road', detail: 'Reach Emberhold', compass: 'Emberhold E', compassVisible: true, waypoint: 'Emberhold east' },
          status: { standing: 'Friendly (120)', standingTone: 'friendly', escort: '', torch: '', crafted: '2 recipes', stats: { strength: 8, agility: 4, intellect: 2 } },
          hotbar: { slot: 0, itemName: 'Axe', quantity: 1 },
        },
      }),
      prefs(),
    )
    expect(view.goldText).toBe('24g') // gold text remains from snapshot string for now
    expect(view.areaText).toBe('The Thornwood')
    expect(view.clockText).toBe('08:15')
    expect(view.weatherText).toBe('rain')
    expect(view.trackedQuestText).toBe('Reach Emberhold')
    expect(view.standingText).toBe('Friendly (120)')
    expect(view.chips.find((chip) => chip.id === 'standing')?.tone).toBe('friendly')
  })

  it('hides contextual chips when not applicable', () => {
    const view = buildHudViewModel(snapshot({ torchVisible: false, escortText: '' }), prefs())
    expect(view.chips.find((chip) => chip.id === 'torch')?.visible).toBe(false)
    expect(view.chips.find((chip) => chip.id === 'escort')?.visible).toBe(false)
  })

  it('shows torch chip when visible', () => {
    const view = buildHudViewModel(snapshot({ torchVisible: true, torchText: 'Torch: 1:20' }), prefs())
    expect(view.chips.find((chip) => chip.id === 'torch')?.visible).toBe(true)
  })
})

describe('hudRenderKey', () => {
  it('changes when a visible snapshot field changes', () => {
    const a = hudRenderKey(snapshot(), prefs())
    const b = hudRenderKey(snapshot({ goldText: '25g' }), prefs())
    expect(a).not.toBe(b)
  })

  it('changes when preferences change', () => {
    const a = hudRenderKey(snapshot(), prefs())
    const b = hudRenderKey(snapshot(), prefs({ compact: true }))
    expect(a).not.toBe(b)
  })

  it('stays stable for identical inputs', () => {
    const a = hudRenderKey(snapshot(), prefs())
    const b = hudRenderKey(snapshot(), prefs())
    expect(a).toBe(b)
  })
})
