import { describe, expect, it } from 'vitest'
import { addItem, createEmptyInventory, type InventoryState } from '../inventory'
import {
  craftBatch,
  craftOnce,
  heldCounts,
  maxCraftable,
  recipeRoom,
  recipeShortfall,
} from './logic'
import { getCraftRecipe } from './recipes'

const planks = getCraftRecipe('oak-planks')
const torch = getCraftRecipe('pitch-torch')

if (!planks || !torch) throw new Error('expected crafting recipes to exist')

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

function fullOf(itemId: string): InventoryState {
  return withItems({ itemId, quantity: 36 })
}

describe('held counts and shortfall', () => {
  it('counts the hotbar and pack but not equipment', () => {
    const state: InventoryState = {
      ...createEmptyInventory(),
      hotbar: [{ itemId: 'wood', quantity: 2 }, ...createEmptyInventory().hotbar.slice(1)],
      slots: [{ itemId: 'wood', quantity: 3 }, ...createEmptyInventory().slots.slice(1)],
      equipment: {
        ...createEmptyInventory().equipment,
        mainhand: { itemId: 'wood', quantity: 1 },
      },
    }
    expect(heldCounts(state).wood).toBe(5)
  })

  it('scales the missing cost by the batch size', () => {
    expect(recipeShortfall({ wood: 1 }, planks, 2)).toEqual([{ itemId: 'wood', quantity: 1 }])
  })

  it('returns null when the whole batch is covered', () => {
    expect(recipeShortfall({ wood: 3 }, planks, 3)).toBeNull()
  })
})

describe('capacity helpers', () => {
  it('reports the output room in craft units', () => {
    expect(recipeRoom(createEmptyInventory(), planks, 1)).toBeGreaterThan(1)
    expect(recipeRoom(createEmptyInventory(), planks, 3)).toBe(
      Math.floor(recipeRoom(createEmptyInventory(), planks, 1) / 3),
    )
  })

  it('bounds the craft count by inputs and output room', () => {
    expect(maxCraftable(withItems({ itemId: 'wood', quantity: 3 }), planks)).toBe(3)
    expect(maxCraftable(createEmptyInventory(), planks)).toBe(0)
  })

  it('returns zero room when the pack is full of other items', () => {
    const state = fullOf('bedroll')
    expect(recipeRoom(state, planks, 1)).toBe(0)
    expect(maxCraftable(state, planks)).toBe(0)
  })
})

describe('atomic batch crafting', () => {
  it('removes inputs and adds the output to the hotbar first', () => {
    const state = withItems({ itemId: 'wood', quantity: 2 })
    const result = craftBatch(state, planks, 2)
    expect(result.reason).toBe('ok')
    expect(result.crafted).toBe(2)
    expect(heldCounts(result.state).wood).toBeUndefined()
    expect(result.state.hotbar[0]).toEqual({ itemId: 'oak-planks', quantity: 8 })
  })

  it('does not mutate the input state', () => {
    const state = withItems({ itemId: 'wood', quantity: 1 })
    const before = JSON.stringify(state)
    craftBatch(state, planks, 1)
    expect(JSON.stringify(state)).toBe(before)
  })

  it('refuses a batch with missing inputs and consumes nothing', () => {
    const state = withItems({ itemId: 'wood', quantity: 1 })
    const result = craftBatch(state, planks, 2)
    expect(result).toMatchObject({ crafted: 0, reason: 'short' })
    expect(result.state).toBe(state)
  })

  it('refuses a batch when the output cannot fit and consumes nothing', () => {
    let state = fullOf('torch')
    state = {
      ...state,
      hotbar: [
        { itemId: 'wood-stick', quantity: 1 },
        { itemId: 'oak-kindling', quantity: 1 },
        ...state.hotbar.slice(2),
      ],
    }
    const result = craftBatch(state, torch, 1)
    expect(result).toMatchObject({ crafted: 0, reason: 'full' })
    expect(result.state).toBe(state)
  })

  it('treats non-positive and non-finite batch sizes as invalid', () => {
    const state = withItems({ itemId: 'wood', quantity: 1 })
    expect(craftBatch(state, planks, 0)).toMatchObject({ crafted: 0, reason: 'invalid' })
    expect(craftBatch(state, planks, Number.NaN)).toMatchObject({
      crafted: 0,
      reason: 'invalid',
    })
  })

  it('crafts a single batch through the helper', () => {
    const result = craftOnce(withItems({ itemId: 'wood', quantity: 1 }), planks)
    expect(result.crafted).toBe(1)
    expect(result.state.hotbar[0]).toEqual({ itemId: 'oak-planks', quantity: 4 })
  })
})
