import { CRAFT_RECIPES } from './recipes'
import type { CraftRecipe, CraftingState } from './types'

export function createEmptyCraftingState(): CraftingState {
  return { version: 1, counts: {} }
}

export function countCraft(state: CraftingState, recipeId: string): number {
  return state.counts[recipeId] ?? 0
}

export interface RecordCraftResult {
  state: CraftingState
  firstCraft: boolean
  total: number
}

export function recordCraft(
  state: CraftingState,
  recipeId: string,
  times = 1,
): RecordCraftResult {
  const count = Number.isFinite(times) ? Math.floor(times) : 0
  if (count <= 0) {
    return { state, firstCraft: false, total: countCraft(state, recipeId) }
  }

  const previous = countCraft(state, recipeId)
  const total = previous + count
  return {
    state: { ...state, counts: { ...state.counts, [recipeId]: total } },
    firstCraft: previous === 0,
    total,
  }
}

export function discoveredRecipeCount(
  state: CraftingState,
  recipes: readonly CraftRecipe[] = CRAFT_RECIPES,
): number {
  return recipes.reduce(
    (total, recipe) => total + (countCraft(state, recipe.id) > 0 ? 1 : 0),
    0,
  )
}
