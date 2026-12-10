import { describe, expect, it } from 'vitest'
import { createEmptyInventory } from '../../inventory'
import { buildPackViewModel, packEquipmentCells, packSlotCells } from './packView'

describe('packEquipmentCells', () => {
  it('returns one cell per equipment slot in order', () => {
    const cells = packEquipmentCells(createEmptyInventory())
    expect(cells.map((cell) => cell.slot)).toEqual(['mainhand', 'head', 'chest', 'legs'])
    expect(cells.every((cell) => cell.kind === 'equip')).toBe(true)
    expect(cells.every((cell) => cell.empty)).toBe(true)
  })

  it('includes equipped item details', () => {
    const state = createEmptyInventory()
    state.equipment.mainhand = { itemId: 'rusty-sword', quantity: 1 }
    const cells = packEquipmentCells(state)
    expect(cells[0]).toMatchObject({
      kind: 'equip',
      slot: 'mainhand',
      itemId: 'rusty-sword',
      quantity: 1,
      name: 'rusty-sword',
      empty: false,
    })
  })
})

describe('packSlotCells', () => {
  it('maps hotbar slots with labels', () => {
    const state = createEmptyInventory()
    state.hotbar[0] = { itemId: 'wood', quantity: 5 }
    const cells = packSlotCells(state, 'hotbar')
    expect(cells).toHaveLength(9)
    expect(cells[0]).toMatchObject({
      kind: 'slot',
      ref: { container: 'hotbar', index: 0 },
      label: 'Hotbar 1',
      itemId: 'wood',
      quantity: 5,
      empty: false,
    })
    expect(cells[1].empty).toBe(true)
  })

  it('maps pack slots with labels', () => {
    const cells = packSlotCells(createEmptyInventory(), 'slots')
    expect(cells).toHaveLength(27)
    expect(cells[0].label).toBe('Pack 1')
    expect(cells[26].label).toBe('Pack 27')
  })
})

describe('buildPackViewModel', () => {
  it('builds a full view model with no cursor', () => {
    const model = buildPackViewModel(createEmptyInventory())
    expect(model.equipment).toHaveLength(4)
    expect(model.hotbar).toHaveLength(9)
    expect(model.slots).toHaveLength(27)
    expect(model.hasCursor).toBe(false)
    expect(model.cursorName).toBeNull()
  })

  it('reports cursor item name', () => {
    const state = createEmptyInventory()
    state.cursor = { itemId: 'wood', quantity: 3 }
    const model = buildPackViewModel(state)
    expect(model.hasCursor).toBe(true)
    expect(model.cursorName).toBe('Wood Log')
  })
})
