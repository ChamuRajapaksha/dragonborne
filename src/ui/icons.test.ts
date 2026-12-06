import { describe, expect, it } from 'vitest'
import { ICON_IDS, icon } from './icons'
import type { IconId } from './icons'

describe('ICON_IDS', () => {
  it('lists a non-empty, unique catalog', () => {
    expect(ICON_IDS.length).toBeGreaterThan(0)
    expect(new Set(ICON_IDS).size).toBe(ICON_IDS.length)
  })

  it('draws a distinct glyph for every id', () => {
    const fallback = icon('info')
    for (const id of ICON_IDS) {
      if (id === 'info') continue
      expect(icon(id)).not.toBe(fallback)
    }
  })
})

describe('icon', () => {
  it('renders a decorative svg by default', () => {
    const svg = icon('journal')
    expect(svg).toContain('<svg')
    expect(svg).toContain('class="db-icon"')
    expect(svg).toContain('viewBox="0 0 24 24"')
    expect(svg).toContain('stroke="currentColor"')
    expect(svg).toContain('width="16"')
    expect(svg).toContain('height="16"')
    expect(svg).toContain('stroke-width="1.5"')
    expect(svg).toContain('aria-hidden="true"')
    expect(svg).not.toContain('role="img"')
    expect(svg).not.toContain('aria-label')
  })

  it('applies size, stroke, and extra classes', () => {
    const svg = icon('gold', { size: 24, strokeWidth: 2, className: 'hud-icon' })
    expect(svg).toContain('class="db-icon hud-icon"')
    expect(svg).toContain('width="24"')
    expect(svg).toContain('height="24"')
    expect(svg).toContain('stroke-width="2"')
  })

  it('ignores invalid numeric options', () => {
    const svg = icon('torch', { size: -4, strokeWidth: Number.NaN })
    expect(svg).toContain('width="16"')
    expect(svg).toContain('height="16"')
    expect(svg).toContain('stroke-width="1.5"')
  })

  it('labels an icon when asked and escapes the label', () => {
    const svg = icon('warning', { label: 'Watch "out" <now>' })
    expect(svg).toContain('role="img"')
    expect(svg).toContain('aria-label="Watch &quot;out&quot; &lt;now&gt;"')
    expect(svg).not.toContain('aria-hidden="true"')
  })

  it('treats a blank label as decorative', () => {
    const svg = icon('check', { label: '   ' })
    expect(svg).toContain('aria-hidden="true"')
    expect(svg).not.toContain('role="img"')
  })

  it('escapes class names', () => {
    const svg = icon('pack', { className: 'a"b' })
    expect(svg).toContain('class="db-icon a&quot;b"')
  })

  it('falls back to the info glyph for an unknown id', () => {
    expect(icon('nope' as IconId)).toBe(icon('info'))
  })
})
