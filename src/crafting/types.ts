export type CraftStationId = 'hand' | 'workbench' | 'forge'

export type CraftCategory = 'materials' | 'tools' | 'weapons' | 'armour'

export interface CraftItemCost {
  itemId: string
  quantity: number
}

export interface CraftRecipe {
  id: string
  station: CraftStationId
  category: CraftCategory
  inputs: readonly CraftItemCost[]
  output: CraftItemCost
  /** One-time XP for the first craft of this recipe. 0 means no XP. */
  xp: number
}

export interface CraftingState {
  version: 1
  counts: Record<string, number>
}
