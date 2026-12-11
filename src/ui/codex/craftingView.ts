/**
 * Pure Crafting tab view model.
 *
 * The codex Crafting tab covers hand and workbench recipes only; forge work stays
 * in Brennan's smith panel. This module folds the live inventory, the unlocked
 * stations, and the crafting history into category-grouped rows the tab can paint.
 * Workbench recipes are kept visible when the bench is out of reach so the row can
 * explain why it is locked, rather than silently disappearing.
 */

import {
  CRAFT_RECIPES,
  craftRowView,
  getCraftStation,
  getCraftCount,
  heldCounts,
  maxCraftable,
  type CraftCategory,
  type CraftRowView,
  type CraftStationId,
} from '../../crafting'
import { getItemById, type InventoryState } from '../../inventory'

export interface CraftingRowView extends CraftRowView {
  outputName: string
  stationName: string
  /** How many times this recipe can be crafted with the current inventory. */
  maxCraftable: number
}

export interface CraftingCategoryView {
  id: CraftCategory
  label: string
  rows: CraftingRowView[]
}

export interface CraftingViewModel {
  categories: CraftingCategoryView[]
  /** Names of the stations currently in reach, for the tab header. */
  stationNames: string[]
}

const CATEGORY_ORDER: readonly { id: CraftCategory; label: string }[] = [
  { id: 'materials', label: 'Materials' },
  { id: 'tools', label: 'Tools' },
  { id: 'weapons', label: 'Weapons' },
  { id: 'armour', label: 'Armour' },
]

const FORGE: CraftStationId = 'forge'

function nameFor(itemId: string): string {
  const item = getItemById(itemId)
  return item?.name ?? itemId
}

export function buildCraftingViewModel(
  state: InventoryState,
  stations: readonly CraftStationId[],
  craftedFor: (recipeId: string) => number = getCraftCount,
): CraftingViewModel {
  const held = heldCounts(state)

  const categories = CATEGORY_ORDER.map((category) => ({
    id: category.id,
    label: category.label,
    rows: CRAFT_RECIPES.filter(
      (recipe) => recipe.category === category.id && recipe.station !== FORGE,
    ).map((recipe) => {
      const row = craftRowView(
        recipe,
        held,
        state,
        stations,
        craftedFor(recipe.id),
        nameFor,
      )
      return {
        ...row,
        outputName: nameFor(row.outputItemId),
        stationName: getCraftStation(row.station)?.name ?? row.station,
        maxCraftable: maxCraftable(state, recipe),
      }
    }),
  }))

  return {
    categories,
    stationNames: stations.map((station) => getCraftStation(station)?.name ?? station),
  }
}
