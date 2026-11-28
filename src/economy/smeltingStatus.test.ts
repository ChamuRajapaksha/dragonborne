import { describe, expect, it } from 'vitest'
import { getSmeltingRecipe } from './smelting'
import { smeltingStatus } from './smeltingStatus'
import { addItem, createEmptyInventory } from '../inventory/logic'
import { HOTBAR_SLOT_COUNT, INVENTORY_SLOT_COUNT } from '../inventory/types'
import type { InventoryState } from '../inventory/types'

const recipe = getSmeltingRecipe('steel-ingot')!
const nameFor = (itemId: string) => `<${itemId}>`

function fillAll(state: InventoryState, itemId: string): InventoryState {
  let next = state
  for (let index = 0; index < HOTBAR_SLOT_COUNT; index += 1) {
    next = addItem(next, itemId, 99, 'hotbar').state
  }
  for (let index = 0; index < INVENTORY_SLOT_COUNT; index += 1) {
    next = addItem(next, itemId, 99).state
  }
  return next
}

describe('smeltingStatus', () => {
  it('is ready when ore, gold and pack room are all there', () => {
    const state = addItem(createEmptyInventory(), 'iron-ore', 3).state
    expect(smeltingStatus(6, { 'iron-ore': 3 }, state, recipe, nameFor)).toEqual({
      recipeId: 'steel-ingot',
      kind: 'ready',
      missing: null,
      reason: 'Smelts 1 <steel-ingot>',
    })
  })

  it('reports gold before materials when both are short', () => {
    const status = smeltingStatus(2, {}, createEmptyInventory(), recipe, nameFor)
    expect(status.kind).toBe('short')
    expect(status.missing).toEqual({
      gold: 4,
      items: [{ itemId: 'iron-ore', quantity: 3 }],
    })
    expect(status.reason).toBe(
      'needs 4 more gold (you have 2), needs 3 <iron-ore> (you have 0)',
    )
  })

  it('reports the missing ore when only materials are short', () => {
    const status = smeltingStatus(6, { 'iron-ore': 2 }, createEmptyInventory(), recipe, nameFor)
    expect(status.kind).toBe('short')
    expect(status.reason).toBe('needs 1 <iron-ore> (you have 2)')
  })

  it('checks pack room only after the cost is covered', () => {
    const full = fillAll(createEmptyInventory(), 'iron-ore')
    const status = smeltingStatus(6, { 'iron-ore': 3 }, full, recipe, nameFor)
    expect(status.kind).toBe('full')
    expect(status.missing).toBeNull()
    expect(status.reason).toBe('Your pack is full')
  })

  it('uses the injected item names in every label', () => {
    const state = addItem(createEmptyInventory(), 'iron-ore', 3).state
    expect(smeltingStatus(6, { 'iron-ore': 3 }, state, recipe, nameFor).reason).toContain(
      '<steel-ingot>',
    )
    expect(
      smeltingStatus(6, { 'iron-ore': 1 }, createEmptyInventory(), recipe, nameFor).reason,
    ).toContain('<iron-ore>')
  })
})
