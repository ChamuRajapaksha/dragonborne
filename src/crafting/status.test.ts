import { describe, expect, it } from 'vitest'
import { addItem, createEmptyInventory, getItemById, type InventoryState } from '../inventory'
import { getCraftRecipe } from './recipes'
import { craftStatus } from './status'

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

describe('craft status', () => {
  it('locks a recipe when its station is unavailable', () => {
    const state = withItems({ itemId: 'wood', quantity: 1 })
    const status = craftStatus({ wood: 1 }, state, planks, ['workbench'], nameFor)
    expect(status.kind).toBe('locked')
    expect(status.reason).toBe('Craft anywhere')
  })

  it('reports the missing inputs before anything else', () => {
    const state = createEmptyInventory()
    const status = craftStatus({}, state, planks, ['hand'], nameFor)
    expect(status.kind).toBe('short')
    expect(status.missing).toEqual([{ itemId: 'wood', quantity: 1 }])
    expect(status.reason).toContain('Wood Log')
  })

  it('reports a full pack when the output cannot fit', () => {
    let state = withItems({ itemId: 'torch', quantity: 36 })
    state = {
      ...state,
      hotbar: [
        { itemId: 'wood-stick', quantity: 1 },
        { itemId: 'oak-kindling', quantity: 1 },
        ...state.hotbar.slice(2),
      ],
    }
    const held = { 'wood-stick': 1, 'oak-kindling': 1 }
    const status = craftStatus(held, state, torch, ['hand'], nameFor)
    expect(status.kind).toBe('full')
    expect(status.reason).toContain('Pitch Torch')
  })

  it('is ready when station, inputs and room all check out', () => {
    const state = withItems({ itemId: 'wood', quantity: 1 })
    const status = craftStatus({ wood: 1 }, state, planks, ['hand'], nameFor)
    expect(status).toMatchObject({ kind: 'ready', missing: null, reason: 'Ready to craft' })
  })
})
