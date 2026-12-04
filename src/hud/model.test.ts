import { describe, expect, it } from 'vitest'
import { buildHudRows, formatStatsLine } from './model'
import type { HudSnapshot } from './types'

function snap(overrides: Partial<HudSnapshot> = {}): HudSnapshot {
  return {
    name: 'Bran',
    className: 'Warrior',
    levelText: 'Lv 2 · 10/100 XP',
    xpRatio: 0.1,
    xpDetail: '90 XP to next level',
    goldText: '24g',
    areaText: 'Forest',
    waypointText: 'Emberhold: east, 42 tiles',
    clockText: 'Day 1 08:00 · morning',
    weatherText: 'Weather: clear',
    selectedText: 'Selected: Axe',
    standingText: 'Standing: Neutral',
    trackedQuestText: 'Quest: Find the cave',
    compassText: 'Quest: Find the cave · NE 120px',
    compassVisible: true,
    escortText: '',
    torchText: 'Torch: none',
    torchVisible: false,
    craftedText: 'Crafted: none',
    stats: { strength: 7, agility: 4, intellect: 2 },
    ...overrides,
  }
}

const allVisible = {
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
  stats: true,
}

describe('formatStatsLine', () => {
  it('formats core stats first and extra stats after', () => {
    expect(formatStatsLine({ strength: 7, agility: 4, intellect: 2, guard: 1 })).toBe(
      'STR 7  AGI 4  INT 2  GUA 1',
    )
  })

  it('handles missing stats gracefully', () => {
    expect(formatStatsLine({ intellect: 3 })).toBe('INT 3')
  })
})

describe('buildHudRows', () => {
  it('includes visible rows with formatted text', () => {
    const rows = buildHudRows(snap(), allVisible)
    expect(rows.find((r) => r.id === 'level')?.text).toBe('Lv 2 · 10/100 XP')
    expect(rows.find((r) => r.id === 'crafted')?.text).toBe('Crafted: none')
    expect(rows.find((r) => r.id === 'stats')?.text).toContain('STR 7')
  })

  it('hides rows disabled by preferences', () => {
    const rows = buildHudRows(snap(), { ...allVisible, gold: false })
    expect(rows.find((r) => r.id === 'gold')?.visible).toBe(false)
  })

  it('hides contextual rows when no content applies', () => {
    const rows = buildHudRows(
      snap({ waypointText: '', trackedQuestText: '', compassText: '', compassVisible: false, escortText: '', torchVisible: false }),
      allVisible,
    )
    expect(rows.find((r) => r.id === 'waypoint')?.visible).toBe(false)
    expect(rows.find((r) => r.id === 'trackedQuest')?.visible).toBe(false)
    expect(rows.find((r) => r.id === 'compass')?.visible).toBe(false)
    expect(rows.find((r) => r.id === 'escort')?.visible).toBe(false)
    expect(rows.find((r) => r.id === 'torch')?.visible).toBe(false)
  })
})
