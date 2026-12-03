import type { InventoryState } from '../inventory'
import { recipeRoom, recipeShortfall } from './logic'
import { getCraftStation } from './stations'
import type { CraftItemCost, CraftRecipe, CraftStationId } from './types'

export type CraftStatusKind = 'ready' | 'short' | 'full' | 'locked'

export interface CraftStatus {
  recipeId: string
  kind: CraftStatusKind
  missing: CraftItemCost[] | null
  reason: string
}

function costLine(missing: readonly CraftItemCost[], nameFor: (itemId: string) => string): string {
  return missing.map((cost) => `${cost.quantity} ${nameFor(cost.itemId)}`).join(', ')
}

export function craftStatus(
  held: Readonly<Record<string, number>>,
  state: InventoryState,
  recipe: CraftRecipe,
  stations: readonly CraftStationId[],
  nameFor: (itemId: string) => string,
): CraftStatus {
  if (!stations.includes(recipe.station)) {
    const station = getCraftStation(recipe.station)
    return {
      recipeId: recipe.id,
      kind: 'locked',
      missing: null,
      reason: station?.requirement ?? `Requires the ${recipe.station} station`,
    }
  }

  const missing = recipeShortfall(held, recipe, 1)
  if (missing) {
    return {
      recipeId: recipe.id,
      kind: 'short',
      missing,
      reason: `Need ${costLine(missing, nameFor)}`,
    }
  }

  if (recipeRoom(state, recipe, 1) < 1) {
    return {
      recipeId: recipe.id,
      kind: 'full',
      missing: null,
      reason: `No room for ${nameFor(recipe.output.itemId)}`,
    }
  }

  return {
    recipeId: recipe.id,
    kind: 'ready',
    missing: null,
    reason: 'Ready to craft',
  }
}
