import { getInventory, getItemById, updateInventory } from '../inventory'
import { grantXp } from '../progression'
import { getCraftCount, recordCraft } from './historyStore'
import { craftBatch, heldCounts } from './logic'
import { getCraftRecipe } from './recipes'
import { craftXp } from './rewards'
import { craftStatus } from './status'
import type { CraftRecipe, CraftStationId } from './types'

export type CraftOutcomeReason = 'ok' | 'short' | 'full' | 'locked' | 'invalid'

export interface CraftOutcome {
  recipeId: string
  crafted: number
  reason: CraftOutcomeReason
  firstCraft: boolean
  xp: number
  levelsGained: number
}

function nameFor(itemId: string): string {
  return getItemById(itemId)?.name ?? itemId
}

function failure(recipeId: string, reason: CraftOutcomeReason): CraftOutcome {
  return { recipeId, crafted: 0, reason, firstCraft: false, xp: 0, levelsGained: 0 }
}

export function performCraft(
  recipeId: string,
  times: number,
  stations: readonly CraftStationId[],
): CraftOutcome {
  const recipe: CraftRecipe | undefined = getCraftRecipe(recipeId)
  if (!recipe) return failure(recipeId, 'invalid')

  const state = getInventory()
  const status = craftStatus(
    heldCounts(state),
    state,
    recipe,
    stations,
    nameFor,
  )
  if (status.kind !== 'ready') return failure(recipeId, status.kind)

  const result = craftBatch(state, recipe, times)
  if (result.reason !== 'ok' || result.crafted <= 0) {
    return failure(recipeId, result.reason)
  }

  const firstCraft = getCraftCount(recipe.id) === 0
  updateInventory(() => result.state)
  recordCraft(recipe.id, result.crafted)

  const xp = craftXp(recipe, firstCraft)
  const levelsGained = xp > 0 ? grantXp(xp) : 0

  return {
    recipeId,
    crafted: result.crafted,
    reason: 'ok',
    firstCraft,
    xp,
    levelsGained,
  }
}
