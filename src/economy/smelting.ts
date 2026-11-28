import type { SmithItemCost } from './smith'

export interface SmeltingRecipe {
  id: string
  inputs: readonly SmithItemCost[]
  gold: number
  output: SmithItemCost
}

const recipeData = [
  {
    id: 'steel-ingot',
    inputs: [{ itemId: 'iron-ore', quantity: 3 }],
    gold: 6,
    output: { itemId: 'steel-ingot', quantity: 1 },
  },
] as const satisfies readonly SmeltingRecipe[]

export const SMELTING_RECIPES: readonly SmeltingRecipe[] = recipeData

export function getSmeltingRecipe(recipeId: string): SmeltingRecipe | undefined {
  return SMELTING_RECIPES.find((recipe) => recipe.id === recipeId)
}

export function formatSmeltingCost(
  recipe: SmeltingRecipe,
  nameFor: (itemId: string) => string,
): string {
  const parts = [
    ...recipe.inputs.map((line) => `${line.quantity} ${nameFor(line.itemId)}`),
    `${recipe.gold} gold`,
  ]
  return `${parts.join(' + ')} → ${recipe.output.quantity} ${nameFor(recipe.output.itemId)}`
}
