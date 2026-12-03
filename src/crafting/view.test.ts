import { describe, expect, it } from 'vitest'
import { addItem, createEmptyInventory, getItemById, type InventoryState } from '../inventory'
import { heldCounts } from './logic'
import { getCraftRecipe } from './recipes'
import { craftRowView } from './view'

const planks = getCraftRecipe('oak-planks')
const torch = getCraftRecipe('pitch-torch')

if (!planks || !torch) throw new Error('expected crafting recipes to exist')

const nameFor = (itemId: string): string => getItemById(itemId)?.name ?? itemId

function withItems(...items: { itemId: string; quantity: number }[]): InventoryState {
  let state = createEmptyInventory()
  for (const item of items) {
    const hotbar = addItem(state, item.itemId, item.quantity, 'hotbar')
    const pack = addItem(hotbar.state, item.itemId, hotbar.remainder, 'slots')
    if (pack.remainder > 0) throw new Error(`could not fit ${item.itemId}`)
    state = pack.state
  }
  return state
}

describe('craft row view', () => {
  it('marks a ready row and its met costs', () => {
    const state = withItems({ itemId: 'wood', quantity: 1 })
    const row = craftRowView(planks, heldCounts(state), state, ['hand'], 2, nameFor)
    expect(row).toMatchObject({
      recipeId: 'oak-planks',
      outputItemId: 'oak-planks',
      station: 'hand',
      category: 'materials',
      kind: 'ready',
      outputQuantity: 4,
      canCraft: true,
      crafted: 2,
      xp: 5,
    })
    expect(row.cost).toEqual([{ itemId: 'wood', quantity: 1, met: true }])
  })

  it('marks missing costs and a short row', () => {
    const state = createEmptyInventory()
    const row = craftRowView(planks, heldCounts(state), state, ['hand'], 0, nameFor)
    expect(row.kind).toBe('short')
    expect(row.canCraft).toBe(false)
    expect(row.cost[0]).toEqual({ itemId: 'wood', quantity: 1, met: false })
  })

  it('keeps a locked row locked even when the inputs exist', () => {
    const state = withItems({ itemId: 'wood', quantity: 1 })
    const row = craftRowView(planks, heldCounts(state), state, ['workbench'], 0, nameFor)
    expect(row.kind).toBe('locked')
    expect(row.canCraft).toBe(false)
    expect(row.reason).toContain('Craft anywhere')
  })

  it('reports a full pack row', () => {
    let state = withItems({ itemId: 'torch', quantity: 36 })
    state = {
      ...state,
      hotbar: [
        { itemId: 'wood-stick', quantity: 1 },
        { itemId: 'oak-kindling', quantity: 1 },
        ...state.hotbar.slice(2),
      ],
    }
    const row = craftRowView(torch, heldCounts(state), state, ['hand'], 0, nameFor)
    expect(row.kind).toBe('full')
    expect(row.canCraft).toBe(false)
  })
})
