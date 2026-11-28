import { describe, expect, it } from 'vitest'
import {
  SMELTING_RECIPES,
  formatSmeltingCost,
  getSmeltingRecipe,
} from './smelting'
import { getItemById } from '../inventory/catalog'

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
