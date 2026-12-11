import { describe, expect, it } from 'vitest'
import { addItem, createEmptyInventory, type InventoryState } from '../../inventory'
import { buildCraftingViewModel } from './craftingView'

function withItems(...items: { itemId: string; quantity: number }[]): InventoryState {
  let state = createEmptyInventory()
  for (const item of items) {
    const hotbar = addItem(state, item.itemId, item.quantity, 'hotbar')
    const pack = addItem(hotbar.state, item.itemId, hotbar.remainder, 'slots')
    if (pack.remainder > 0) throw new Error(`could not fit ${item.itemId}`)
    state = pack.state
  }
  return state
}

function categoryIds(model: ReturnType<typeof buildCraftingViewModel>): string[] {
  return model.categories.map((category) => category.id)
}

describe('buildCraftingViewModel', () => {
  it('groups recipes into the four ordered categories', () => {
    const model = buildCraftingViewModel(createEmptyInventory(), ['hand'], () => 0)
    expect(categoryIds(model)).toEqual(['materials', 'tools', 'weapons', 'armour'])
    expect(model.categories.map((category) => category.label)).toEqual([
      'Materials',
      'Tools',
      'Weapons',
      'Armour',
    ])
  })

  it('keeps workbench recipes visible but locked when the bench is out of reach', () => {
    const model = buildCraftingViewModel(createEmptyInventory(), ['hand'], () => 0)
    const tools = model.categories.find((category) => category.id === 'tools')
    const axe = tools?.rows.find((row) => row.recipeId === 'woodcutter-axe')

    expect(axe).toBeDefined()
    expect(axe?.kind).toBe('locked')
    expect(axe?.canCraft).toBe(false)
    expect(axe?.reason).toBe('Use the Emberhold workbench')
  })

  it('excludes forge recipes so they stay in the smith panel', () => {
    const model = buildCraftingViewModel(
      createEmptyInventory(),
      ['hand', 'workbench', 'forge'],
      () => 0,
    )
    const everyRow = model.categories.flatMap((category) => category.rows)
    expect(everyRow.some((row) => row.station === 'forge')).toBe(false)
    expect(everyRow.some((row) => row.recipeId === 'iron-sword')).toBe(false)
  })

  it('marks a ready hand recipe with its output, station, and craft ceiling', () => {
    const model = buildCraftingViewModel(
      withItems({ itemId: 'wood', quantity: 3 }),
      ['hand'],
      () => 0,
    )
    const materials = model.categories.find((category) => category.id === 'materials')
    const planks = materials?.rows.find((row) => row.recipeId === 'oak-planks')

    expect(planks).toMatchObject({
      outputItemId: 'oak-planks',
      outputName: 'Oak Planks',
      station: 'hand',
      stationName: 'Hand',
      kind: 'ready',
      canCraft: true,
      maxCraftable: 3,
    })
  })

  it('reports the craft count from the injected lookup', () => {
    const model = buildCraftingViewModel(createEmptyInventory(), ['hand'], () => 4)
    const planks = model.categories
      .find((category) => category.id === 'materials')
      ?.rows.find((row) => row.recipeId === 'oak-planks')
    expect(planks?.crafted).toBe(4)
  })

  it('lists the in-reach station names for the header', () => {
    const model = buildCraftingViewModel(
      createEmptyInventory(),
      ['hand', 'workbench'],
      () => 0,
    )
    expect(model.stationNames).toEqual(['Hand', 'Workbench'])
  })
})
