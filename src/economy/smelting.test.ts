import { describe, expect, it } from 'vitest'
import {
  SMELTING_RECIPES,
  formatSmeltingCost,
  getSmeltingRecipe,
  smeltBatch,
  smeltingRoom,
  smeltingShortfall,
} from './smelting'
import { getItemById } from '../inventory/catalog'
import { addItem, countItem, createEmptyInventory } from '../inventory/logic'
import { HOTBAR_SLOT_COUNT, INVENTORY_SLOT_COUNT } from '../inventory/types'
import type { InventoryState } from '../inventory/types'

describe('smelting recipes', () => {
  it('keeps the recipe table unique by id', () => {
    const ids = SMELTING_RECIPES.map((recipe) => recipe.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('asks for gold and at least one input on every recipe', () => {
    for (const recipe of SMELTING_RECIPES) {
      expect(recipe.gold).toBeGreaterThan(0)
      expect(recipe.inputs.length).toBeGreaterThan(0)
      for (const line of recipe.inputs) {
        expect(line.quantity).toBeGreaterThan(0)
      }
      expect(recipe.output.quantity).toBeGreaterThan(0)
    }
  })

  it('uses catalog items for every input and output', () => {
    for (const recipe of SMELTING_RECIPES) {
      for (const line of [...recipe.inputs, recipe.output]) {
        expect(getItemById(line.itemId)).toBeDefined()
      }
    }
  })

  it('resolves recipes by id and rejects unknown ones', () => {
    expect(getSmeltingRecipe('steel-ingot')).toBe(SMELTING_RECIPES[0])
    expect(getSmeltingRecipe('pickaxe')).toBeUndefined()
    expect(getSmeltingRecipe('')).toBeUndefined()
  })

  it('smelts three iron ore and six gold into one steel ingot', () => {
    expect(getSmeltingRecipe('steel-ingot')).toEqual({
      id: 'steel-ingot',
      inputs: [{ itemId: 'iron-ore', quantity: 3 }],
      gold: 6,
      output: { itemId: 'steel-ingot', quantity: 1 },
    })
  })
})

describe('formatSmeltingCost', () => {
  const nameFor = (itemId: string) => getItemById(itemId)?.name ?? itemId

  it('reads the steel recipe as inputs, fee and yield', () => {
    expect(formatSmeltingCost(getSmeltingRecipe('steel-ingot')!, nameFor)).toBe(
      '3 Iron Ore + 6 gold → 1 Steel Ingot',
    )
  })

  it('takes item names from the injected resolver only', () => {
    const label = formatSmeltingCost(getSmeltingRecipe('steel-ingot')!, (itemId) => `<${itemId}>`)
    expect(label).toBe('3 <iron-ore> + 6 gold → 1 <steel-ingot>')
  })

  it('labels every recipe with each input, the fee and the output', () => {
    for (const recipe of SMELTING_RECIPES) {
      const label = formatSmeltingCost(recipe, nameFor)
      for (const line of [...recipe.inputs, recipe.output]) {
        expect(label).toContain(`${line.quantity} ${nameFor(line.itemId)}`)
      }
      expect(label).toContain(`${recipe.gold} gold`)
    }
  })
})

describe('smeltingShortfall', () => {
  const recipe = getSmeltingRecipe('steel-ingot')!

  it('returns null when the ore and the fee are both covered', () => {
    expect(smeltingShortfall(6, { 'iron-ore': 3 }, recipe)).toBeNull()
    expect(smeltingShortfall(20, { 'iron-ore': 9 }, recipe)).toBeNull()
  })

  it('reports only the gold that is missing', () => {
    expect(smeltingShortfall(4, { 'iron-ore': 3 }, recipe)).toEqual({
      gold: 2,
      items: [],
    })
  })

  it('reports only the ore that is missing', () => {
    expect(smeltingShortfall(6, { 'iron-ore': 2 }, recipe)).toEqual({
      gold: 0,
      items: [{ itemId: 'iron-ore', quantity: 1 }],
    })
  })

  it('reports ore and gold together when both are short', () => {
    expect(smeltingShortfall(1, {}, recipe)).toEqual({
      gold: 5,
      items: [{ itemId: 'iron-ore', quantity: 3 }],
    })
  })

  it('treats unknown or negative held counts as none', () => {
    expect(smeltingShortfall(6, { 'steel-ingot': 9 }, recipe)?.items).toEqual([
      { itemId: 'iron-ore', quantity: 3 },
    ])
    expect(smeltingShortfall(6, { 'iron-ore': -1 }, recipe)?.items).toEqual([
      { itemId: 'iron-ore', quantity: 4 },
    ])
  })

  it('treats negative or absent gold as nothing to spend', () => {
    expect(smeltingShortfall(-2, { 'iron-ore': 3 }, recipe)?.gold).toBe(8)
    expect(smeltingShortfall(0, { 'iron-ore': 3 }, recipe)?.gold).toBe(6)
  })
})

describe('smeltingRoom', () => {
  const recipe = getSmeltingRecipe('steel-ingot')!

  function fillAll(state: InventoryState): InventoryState {
    let next = state
    for (let index = 0; index < HOTBAR_SLOT_COUNT; index += 1) {
      next = addItem(next, 'steel-ingot', 99, 'hotbar').state
    }
    for (let index = 0; index < INVENTORY_SLOT_COUNT; index += 1) {
      next = addItem(next, 'steel-ingot', 99).state
    }
    return next
  }

  it('counts room across the hotbar and the pack', () => {
    expect(smeltingRoom(createEmptyInventory(), recipe)).toBe(
      (HOTBAR_SLOT_COUNT + INVENTORY_SLOT_COUNT) * 99,
    )
  })

  it('counts the free space left in a partial stack', () => {
    const state = addItem(createEmptyInventory(), 'steel-ingot', 98, 'hotbar').state
    expect(smeltingRoom(state, recipe)).toBe((HOTBAR_SLOT_COUNT + INVENTORY_SLOT_COUNT) * 99 - 98)
  })

  it('returns no room when every slot is full', () => {
    expect(smeltingRoom(fillAll(createEmptyInventory()), recipe)).toBe(0)
  })

  it('returns no room for an output that is not in the catalog', () => {
    const unknown = { ...recipe, output: { itemId: 'unknown', quantity: 1 } }
    expect(smeltingRoom(createEmptyInventory(), unknown)).toBe(0)
  })
})

describe('smeltBatch', () => {
  const recipe = getSmeltingRecipe('steel-ingot')!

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

  it('consumes the ore and grants one ingot', () => {
    const state = addItem(createEmptyInventory(), 'iron-ore', 3).state
    const result = smeltBatch(state, recipe)
    expect(result.reason).toBe('ok')
    expect(result.crafted).toBe(1)
    expect(countItem(result.state, 'iron-ore')).toBe(0)
    expect(countItem(result.state, 'steel-ingot', 'hotbar')).toBe(1)
  })

  it('takes ore from the pack before the hotbar', () => {
    let state = addItem(createEmptyInventory(), 'iron-ore', 3, 'hotbar').state
    state = addItem(state, 'iron-ore', 3).state
    const result = smeltBatch(state, recipe)
    expect(result.reason).toBe('ok')
    expect(countItem(result.state, 'iron-ore', 'slots')).toBe(0)
    expect(countItem(result.state, 'iron-ore', 'hotbar')).toBe(3)
  })

  it('puts the output in the pack when the hotbar is full', () => {
    let state = createEmptyInventory()
    for (let index = 0; index < HOTBAR_SLOT_COUNT; index += 1) {
      state = addItem(state, 'steel-ingot', 99, 'hotbar').state
    }
    state = addItem(state, 'iron-ore', 3).state
    const bulk = { ...recipe, output: { itemId: 'steel-ingot', quantity: 2 } }
    const result = smeltBatch(state, bulk)
    expect(result.reason).toBe('ok')
    expect(countItem(result.state, 'steel-ingot', 'hotbar')).toBe(9 * 99)
    expect(countItem(result.state, 'steel-ingot', 'slots')).toBe(2)
  })

  it('leaves the input untouched and returns no output when ore is short', () => {
    const state = addItem(createEmptyInventory(), 'iron-ore', 2).state
    const before = JSON.stringify(state)
    const result = smeltBatch(state, recipe)
    expect(result).toEqual({ state, crafted: 0, reason: 'short' })
    expect(JSON.stringify(state)).toBe(before)
  })

  it('leaves the ore in place when every slot is occupied', () => {
    const state = fillAll(createEmptyInventory(), 'iron-ore')
    const before = JSON.stringify(state)
    const result = smeltBatch(state, recipe)
    expect(result).toEqual({ state, crafted: 0, reason: 'full' })
    expect(JSON.stringify(state)).toBe(before)
  })

  it('rejects a recipe with no inputs or no output', () => {
    const state = addItem(createEmptyInventory(), 'iron-ore', 3).state
    expect(smeltBatch(state, { ...recipe, inputs: [] }).reason).toBe('invalid')
    expect(smeltBatch(state, { ...recipe, output: { itemId: 'steel-ingot', quantity: 0 } }).reason).toBe(
      'invalid',
    )
  })
})
