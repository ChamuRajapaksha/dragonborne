import type { CraftRecipe } from './types'

export const CRAFT_RECIPES: readonly CraftRecipe[] = [
  {
    id: 'oak-planks',
    station: 'hand',
    category: 'materials',
    inputs: [{ itemId: 'wood', quantity: 1 }],
    output: { itemId: 'oak-planks', quantity: 4 },
    xp: 5,
  },
  {
    id: 'wood-stick',
    station: 'hand',
    category: 'materials',
    inputs: [{ itemId: 'oak-planks', quantity: 2 }],
    output: { itemId: 'wood-stick', quantity: 4 },
    xp: 5,
  },
  {
    id: 'pitch-torch',
    station: 'hand',
    category: 'tools',
    inputs: [
      { itemId: 'wood-stick', quantity: 1 },
      { itemId: 'oak-kindling', quantity: 1 },
    ],
    output: { itemId: 'torch', quantity: 1 },
    xp: 10,
  },
  {
    id: 'woodcutter-axe',
    station: 'workbench',
    category: 'tools',
    inputs: [
      { itemId: 'wood-stick', quantity: 3 },
      { itemId: 'oak-planks', quantity: 2 },
      { itemId: 'iron-ore', quantity: 2 },
    ],
    output: { itemId: 'axe', quantity: 1 },
    xp: 20,
  },
  {
    id: 'miners-pickaxe',
    station: 'workbench',
    category: 'tools',
    inputs: [
      { itemId: 'wood-stick', quantity: 3 },
      { itemId: 'oak-planks', quantity: 2 },
      { itemId: 'iron-ore', quantity: 2 },
    ],
    output: { itemId: 'pickaxe', quantity: 1 },
    xp: 20,
  },
  {
    id: 'shortbow',
    station: 'workbench',
    category: 'weapons',
    inputs: [
      { itemId: 'wood-stick', quantity: 4 },
      { itemId: 'coil-rope', quantity: 2 },
    ],
    output: { itemId: 'shortbow', quantity: 1 },
    xp: 20,
  },
  {
    id: 'leather-cap',
    station: 'workbench',
    category: 'armour',
    inputs: [
      { itemId: 'rough-hides', quantity: 3 },
      { itemId: 'wood-stick', quantity: 1 },
    ],
    output: { itemId: 'leather-cap', quantity: 1 },
    xp: 15,
  },
  {
    id: 'travel-boots',
    station: 'workbench',
    category: 'armour',
    inputs: [
      { itemId: 'rough-hides', quantity: 4 },
      { itemId: 'wood-stick', quantity: 2 },
    ],
    output: { itemId: 'travel-boots', quantity: 1 },
    xp: 15,
  },
  {
    id: 'rangers-jerkin',
    station: 'workbench',
    category: 'armour',
    inputs: [
      { itemId: 'rough-hides', quantity: 4 },
      { itemId: 'oak-planks', quantity: 2 },
      { itemId: 'coil-rope', quantity: 2 },
    ],
    output: { itemId: 'rangers-jerkin', quantity: 1 },
    xp: 30,
  },
  {
    id: 'iron-helm',
    station: 'forge',
    category: 'armour',
    inputs: [
      { itemId: 'steel-ingot', quantity: 2 },
      { itemId: 'rough-hides', quantity: 1 },
    ],
    output: { itemId: 'iron-helm', quantity: 1 },
    xp: 30,
  },
  {
    id: 'iron-greaves',
    station: 'forge',
    category: 'armour',
    inputs: [{ itemId: 'steel-ingot', quantity: 2 }],
    output: { itemId: 'iron-greaves', quantity: 1 },
    xp: 30,
  },
  {
    id: 'scale-cuirass',
    station: 'forge',
    category: 'armour',
    inputs: [
      { itemId: 'steel-ingot', quantity: 3 },
      { itemId: 'rough-hides', quantity: 2 },
    ],
    output: { itemId: 'scale-cuirass', quantity: 1 },
    xp: 40,
  },
  {
    id: 'iron-sword',
    station: 'forge',
    category: 'weapons',
    inputs: [
      { itemId: 'steel-ingot', quantity: 2 },
      { itemId: 'wood-stick', quantity: 1 },
    ],
    output: { itemId: 'iron-sword', quantity: 1 },
    xp: 35,
  },
  {
    id: 'flanged-mace',
    station: 'forge',
    category: 'weapons',
    inputs: [
      { itemId: 'steel-ingot', quantity: 3 },
      { itemId: 'wood-stick', quantity: 2 },
    ],
    output: { itemId: 'flanged-mace', quantity: 1 },
    xp: 40,
  },
  {
    id: 'ember-staff',
    station: 'forge',
    category: 'weapons',
    inputs: [
      { itemId: 'steel-ingot', quantity: 2 },
      { itemId: 'emberglass', quantity: 1 },
      { itemId: 'wood-stick', quantity: 1 },
    ],
    output: { itemId: 'ember-staff', quantity: 1 },
    xp: 50,
  },
]

export function getCraftRecipe(recipeId: string): CraftRecipe | undefined {
  return CRAFT_RECIPES.find((recipe) => recipe.id === recipeId)
}

export function getCraftRecipesForStation(station: CraftRecipe['station']): CraftRecipe[] {
  return CRAFT_RECIPES.filter((recipe) => recipe.station === station)
}
