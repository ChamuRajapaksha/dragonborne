import { describe, expect, it } from 'vitest'
import { HUD_WIDGET_GROUPS, HUD_WIDGETS } from './config'

describe('HUD_WIDGET_GROUPS', () => {
  it('covers every widget id exactly once', () => {
    const ids = HUD_WIDGET_GROUPS.flatMap((group) => group.widgetIds)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.sort()).toEqual(HUD_WIDGETS.map((widget) => widget.id).sort())
  })

  it('uses the expected group order', () => {
    expect(HUD_WIDGET_GROUPS.map((group) => group.id)).toEqual(['player', 'world', 'objective', 'status'])
  })
})
