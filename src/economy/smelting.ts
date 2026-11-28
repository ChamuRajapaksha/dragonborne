import { addItem, countItem, remainingCapacity, removeItemEverywhere } from '../inventory/logic'
import type { InventoryState } from '../inventory/types'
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

export interface SmeltingShortfall {
  gold: number
  items: SmithItemCost[]
}

export function smeltingShortfall(
  gold: number,
  held: Readonly<Record<string, number>>,
  recipe: SmeltingRecipe,
): SmeltingShortfall | null {
  const missingGold = Math.max(0, recipe.gold - gold)
  const missingItems: SmithItemCost[] = []
  for (const line of recipe.inputs) {
    const missing = Math.max(0, line.quantity - (held[line.itemId] ?? 0))
    if (missing > 0) missingItems.push({ itemId: line.itemId, quantity: missing })
  }
  if (missingGold === 0 && missingItems.length === 0) return null
  return { gold: missingGold, items: missingItems }
}

export function smeltingRoom(state: InventoryState, recipe: SmeltingRecipe): number {
  return (
    remainingCapacity(state, recipe.output.itemId, 'hotbar') +
    remainingCapacity(state, recipe.output.itemId, 'slots')
  )
}

export interface SmeltResult {
  state: InventoryState
  crafted: number
  reason: 'ok' | 'short' | 'full' | 'invalid'
}

export function smeltBatch(state: InventoryState, recipe: SmeltingRecipe): SmeltResult {
  if (recipe.inputs.length === 0 || recipe.output.quantity <= 0) {
    return { state, crafted: 0, reason: 'invalid' }
  }

  const held: Record<string, number> = {}
  for (const line of recipe.inputs) {
    held[line.itemId] =
      countItem(state, line.itemId, 'slots') + countItem(state, line.itemId, 'hotbar')
  }
  for (const line of recipe.inputs) {
    if ((held[line.itemId] ?? 0) < line.quantity) {
      return { state, crafted: 0, reason: 'short' }
    }
  }
  if (smeltingRoom(state, recipe) < recipe.output.quantity) {
    return { state, crafted: 0, reason: 'full' }
  }

  let next = state
  for (const line of recipe.inputs) {
    next = removeItemEverywhere(next, line.itemId, line.quantity).state
  }

  const intoHotbar = addItem(next, recipe.output.itemId, recipe.output.quantity, 'hotbar')
  next = intoHotbar.state
  if (intoHotbar.remainder > 0) {
    const intoPack = addItem(next, recipe.output.itemId, intoHotbar.remainder, 'slots')
    if (intoPack.remainder > 0) return { state, crafted: 0, reason: 'full' }
    next = intoPack.state
  }

  return { state: next, crafted: recipe.output.quantity, reason: 'ok' }
}
