import type { CraftRecipe } from './types'

export function craftXp(recipe: CraftRecipe, firstCraft: boolean): number {
  if (!firstCraft) return 0
  if (!Number.isFinite(recipe.xp) || recipe.xp <= 0) return 0
  return Math.floor(recipe.xp)
}
