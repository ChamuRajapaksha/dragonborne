import { describe, expect, it } from 'vitest'
import { getCraftRecipe } from './recipes'
import { craftXp } from './rewards'
import type { CraftRecipe } from './types'

const planks: CraftRecipe = getCraftRecipe('oak-planks')!

function recipeWithXp(xp: number): CraftRecipe {
  return { ...planks, xp }
}

describe('craft xp rewards', () => {
  it('grants the recipe xp only on the first craft', () => {
    expect(craftXp(planks, true)).toBe(5)
    expect(craftXp(planks, false)).toBe(0)
  })

  it('floors fractional xp', () => {
    expect(craftXp(recipeWithXp(12.9), true)).toBe(12)
  })

  it('ignores zero, negative and non-finite xp', () => {
    expect(craftXp(recipeWithXp(0), true)).toBe(0)
    expect(craftXp(recipeWithXp(-5), true)).toBe(0)
    expect(craftXp(recipeWithXp(Number.NaN), true)).toBe(0)
    expect(craftXp(recipeWithXp(Number.POSITIVE_INFINITY), true)).toBe(0)
  })
})
