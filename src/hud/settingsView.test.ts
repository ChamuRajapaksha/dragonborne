import { describe, expect, it } from 'vitest'
import { defaultHudPreferences } from './config'
import { HUD_SETTINGS_GROUPS, hudSettingsMarkup } from './settingsView'

describe('HUD_SETTINGS_GROUPS', () => {
  it('covers every hud widget exactly once', () => {
    const ids = HUD_SETTINGS_GROUPS.flatMap((group) => group.widgets.map((widget) => widget.id))
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.sort()).toEqual([
      'area',
      'clock',
      'compass',
      'crafted',
      'escort',
      'gold',
      'level',
      'selected',
      'standing',
      'stats',
      'torch',
      'trackedQuest',
      'waypoint',
      'weather',
    ])
  })

  it('uses stable group labels', () => {
    expect(HUD_SETTINGS_GROUPS.map((group) => group.label)).toEqual([
      'Player',
      'World',
      'Objective',
      'Status',
    ])
  })
})

describe('hudSettingsMarkup', () => {
  it('renders group headings and widget labels', () => {
    const html = hudSettingsMarkup(defaultHudPreferences(), true)
    expect(html).toContain('Player')
    expect(html).toContain('World')
    expect(html).toContain('Objective')
    expect(html).toContain('Status')
    expect(html).toContain('data-hud-widget="gold"')
    expect(html).toContain('Compact mode')
  })

  it('marks the panel open and checked values', () => {
    const prefs = defaultHudPreferences()
    const html = hudSettingsMarkup({ ...prefs, compact: true }, true)
    expect(html).toContain('class="hud-settings open"')
    expect(html).toContain('data-hud-compact="1" checked')
  })

  it('can render closed', () => {
    const html = hudSettingsMarkup(defaultHudPreferences(), false)
    expect(html).toContain('class="hud-settings "')
  })
})
