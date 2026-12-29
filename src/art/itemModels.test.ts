import { describe, expect, it } from 'vitest'
import { ITEMS } from '../inventory'
import {
  getItemModel,
  ITEM_MODEL_PALETTE,
  ITEM_MODEL_SIZE,
  ITEM_MODELS,
  itemSpriteSvg,
} from './itemModels'

describe('item pixel models', () => {
  it('covers every item in the catalog', () => {
    for (const item of ITEMS) {
      expect(ITEM_MODELS[item.id], `missing model for ${item.id}`).toBeDefined()
    }
    expect(Object.keys(ITEM_MODELS)).toHaveLength(ITEMS.length)
  })

  it('uses 16x16 grids with known palette keys', () => {
    for (const [id, model] of Object.entries(ITEM_MODELS)) {
      expect(model, `${id} row count`).toHaveLength(ITEM_MODEL_SIZE)
      let opaque = 0
      model.forEach((row, y) => {
        expect(row, `${id} row ${y} width`).toHaveLength(ITEM_MODEL_SIZE)
        for (const key of row) {
          expect(ITEM_MODEL_PALETTE[key], `${id} unknown palette key "${key}"`).toBeDefined()
          if (key !== '.') opaque += 1
        }
      })
      expect(opaque, `${id} has visible pixels`).toBeGreaterThan(8)
    }
  })

  it('falls back to a question mark for unknown items', () => {
    expect(getItemModel('does-not-exist')).toBeUndefined()
    const svg = itemSpriteSvg('does-not-exist')
    expect(svg).toContain('viewBox="0 0 16 16"')
    expect(svg).toContain('fill="#2a1f14"')
  })

  it('renders pixel runs as crisp SVG rects', () => {
    const svg = itemSpriteSvg('iron-sword')
    expect(svg).toContain('shape-rendering="crispEdges"')
    expect(svg).toContain('<rect x="10" y="1" width="2" height="1" fill="#2a1f14"/>')
    expect(svg).not.toContain('transparent')
  })
})
