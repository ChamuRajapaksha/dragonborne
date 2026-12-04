import { describe, expect, it } from 'vitest'
import { getItemById } from '../inventory'
import { CRAFT_RECIPES, getCraftRecipe, getCraftRecipesForStation } from './recipes'
import { CRAFT_STATIONS } from './stations'
import type { CraftCategory, CraftStationId } from './types'

const STATION_IDS = CRAFT_STATIONS.map((station) => station.id)
const CATEGORIES: readonly CraftCategory[] = ['materials', 'tools', 'weapons', 'armour']

describe('crafting recipes', () => {
  it('gives every recipe a unique id', () => {
    const ids = CRAFT_RECIPES.map((recipe) => recipe.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('uses known stations and categories', () => {
    for (const recipe of CRAFT_RECIPES) {
      expect(STATION_IDS).toContain(recipe.station satisfies CraftStationId)
      expect(CATEGORIES).toContain(recipe.category)
    }
  })

  it('keeps every quantity a positive integer and every item id real', () => {
    for (const recipe of CRAFT_RECIPES) {
      expect(recipe.inputs.length).toBeGreaterThan(0)
      for (const cost of [...recipe.inputs, recipe.output]) {
        expect(getItemById(cost.itemId)).toBeDefined()
        expect(Number.isInteger(cost.quantity)).toBe(true)
        expect(cost.quantity).toBeGreaterThan(0)
      }
      expect(Number.isInteger(recipe.xp)).toBe(true)
      expect(recipe.xp).toBeGreaterThanOrEqual(0)
    }
  })

  it('provides at least one recipe for every station', () => {
    for (const station of CRAFT_STATIONS) {
      expect(getCraftRecipesForStation(station.id).length).toBeGreaterThan(0)
    }
  })

  it('chains planks and sticks from wood', () => {
    const planks = getCraftRecipe('oak-planks')
    const sticks = getCraftRecipe('wood-stick')
    expect(planks?.inputs).toEqual([{ itemId: 'wood', quantity: 1 }])
    expect(planks?.output).toEqual({ itemId: 'oak-planks', quantity: 4 })
    expect(sticks?.inputs).toEqual([{ itemId: 'oak-planks', quantity: 2 }])
    expect(sticks?.output).toEqual({ itemId: 'wood-stick', quantity: 4 })
  })

  it('makes every forge recipe consume steel and produce gear', () => {
    const forgeRecipes = getCraftRecipesForStation('forge')
    expect(forgeRecipes.length).toBeGreaterThan(0)
    for (const recipe of forgeRecipes) {
      expect(recipe.inputs.some((cost) => cost.itemId === 'steel-ingot')).toBe(true)
      const output = getItemById(recipe.output.itemId)
      expect(['weapon', 'armour']).toContain(output?.kind)
    }
  })

  it('resolves recipes by id and station', () => {
    expect(getCraftRecipe('pitch-torch')?.output.itemId).toBe('torch')
    expect(getCraftRecipe('missing')).toBeUndefined()
    for (const station of CRAFT_STATIONS) {
      expect(
        getCraftRecipesForStation(station.id).every(
          (recipe) => recipe.station === station.id,
        ),
        station.id,
      ).toBe(true)
    }
  })
})
