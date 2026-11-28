import type { InventoryState } from '../inventory/types'
import { smeltBatch, smeltingShortfall } from './smelting'
import type { SmeltingRecipe, SmeltingShortfall } from './smelting'

export type SmeltingStatusKind = 'ready' | 'short' | 'full'

export interface SmeltingStatus {
  recipeId: string
  kind: SmeltingStatusKind
  missing: SmeltingShortfall | null
  reason: string
}

export function smeltingStatus(
  gold: number,
  held: Readonly<Record<string, number>>,
  state: InventoryState,
  recipe: SmeltingRecipe,
  nameFor: (itemId: string) => string,
): SmeltingStatus {
  const missing = smeltingShortfall(gold, held, recipe)
  if (missing) {
    const parts: string[] = []
    if (missing.gold > 0) {
      parts.push(`needs ${missing.gold} more gold (you have ${Math.max(0, gold)})`)
    }
    for (const line of missing.items) {
      parts.push(
        `needs ${line.quantity} ${nameFor(line.itemId)} (you have ${Math.max(0, held[line.itemId] ?? 0)})`,
      )
    }
    return { recipeId: recipe.id, kind: 'short', missing, reason: parts.join(', ') }
  }

  const result = smeltBatch(state, recipe)
  if (result.reason === 'full') {
    return { recipeId: recipe.id, kind: 'full', missing: null, reason: 'Your pack is full' }
  }
  if (result.reason !== 'ok') {
    const short: SmeltingShortfall = { gold: 0, items: [...recipe.inputs] }
    return {
      recipeId: recipe.id,
      kind: 'short',
      missing: short,
      reason: `needs ${short.items.map((line) => `${line.quantity} ${nameFor(line.itemId)}`).join(' and ')}`,
    }
  }

  return {
    recipeId: recipe.id,
    kind: 'ready',
    missing: null,
    reason: `Smelts ${recipe.output.quantity} ${nameFor(recipe.output.itemId)}`,
  }
}
