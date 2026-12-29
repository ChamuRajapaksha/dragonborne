import { describe, expect, it } from 'vitest'
import { itemSpriteMarkup } from './itemIcon'
import { ITEMS } from './inventory'

describe('itemSpriteMarkup', () => {
  it('renders a crisp pixel SVG for every catalog item', () => {
    for (const item of ITEMS) {
      const markup = itemSpriteMarkup(item.id)
      expect(markup, item.id).toContain('viewBox="0 0 16 16"')
      expect(markup, item.id).toContain('shape-rendering="crispEdges"')
      expect(markup, item.id).toContain('<rect')
    }
  })

  it('falls back to a question-mark sprite for unknown items', () => {
    const markup = itemSpriteMarkup('not-a-real-item')
    expect(markup).toContain('shape-rendering="crispEdges"')
    expect(markup).toContain('<rect')
  })
})
