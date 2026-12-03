import type { InventoryState } from '../inventory'
import { craftStatus, type CraftStatusKind } from './status'
import type { CraftCategory, CraftItemCost, CraftRecipe, CraftStationId } from './types'

export interface CraftRowCost extends CraftItemCost {
  met: boolean
}

export interface CraftRowView {
  recipeId: string
  outputItemId: string
  station: CraftStationId
  category: CraftCategory
  kind: CraftStatusKind
  cost: readonly CraftRowCost[]
  outputQuantity: number
  canCraft: boolean
  crafted: number
  xp: number
  reason: string
}

export function craftRowView(
  recipe: CraftRecipe,
  held: Readonly<Record<string, number>>,
  state: InventoryState,
  stations: readonly CraftStationId[],
  crafted: number,
  nameFor: (itemId: string) => string,
): CraftRowView {
  const status = craftStatus(held, state, recipe, stations, nameFor)
  return {
    recipeId: recipe.id,
    outputItemId: recipe.output.itemId,
    station: recipe.station,
    category: recipe.category,
    kind: status.kind,
    cost: recipe.inputs.map((cost) => ({
      ...cost,
      met: (held[cost.itemId] ?? 0) >= cost.quantity,
    })),
    outputQuantity: recipe.output.quantity,
    canCraft: status.kind === 'ready',
    crafted,
    xp: recipe.xp,
    reason: status.reason,
  }
}
