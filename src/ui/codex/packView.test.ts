import { describe, expect, it } from 'vitest'
import { createEmptyInventory } from '../../inventory'
import {
  buildPackViewModel,
  HOTBAR_KEYS,
  PACK_COLUMNS,
  PACK_ROWS,
  packCellAriaLabel,
  packCellMarkup,
  packEquipmentCells,
  packRows,
  packSlotCells,
} from './packView'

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

describe('pack grid helpers', () => {
  it('chunks slots into 9x3 pack rows', () => {
    const cells = packSlotCells(createEmptyInventory(), 'slots')
    const rows = packRows(cells)
    expect(PACK_COLUMNS).toBe(9)
    expect(PACK_ROWS).toBe(3)
    expect(rows).toHaveLength(PACK_ROWS)
    expect(rows.every((row) => row.length === PACK_COLUMNS)).toBe(true)
    expect(rows[0][0].ref).toEqual({ container: 'slots', index: 0 })
    expect(rows[2][8].ref).toEqual({ container: 'slots', index: 26 })
  })

  it('provides hotbar keycaps for nine slots', () => {
    expect(HOTBAR_KEYS).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9'])
  })

  it('labels empty and filled cells for assistive text', () => {
    const state = createEmptyInventory()
    state.hotbar[0] = { itemId: 'wood', quantity: 5 }
    state.equipment.head = { itemId: 'iron-helm', quantity: 1 }
    const [hotbar] = packSlotCells(state, 'hotbar')
    const [, helm, , legs] = packEquipmentCells(state)
    expect(packCellAriaLabel(hotbar)).toBe('Wood Log x5 (Hotbar 1)')
    expect(packCellAriaLabel(packSlotCells(state, 'hotbar')[1])).toBe('Empty Hotbar 2')
    expect(packCellAriaLabel(helm)).toBe('Head: Iron Helm')
    expect(packCellAriaLabel(legs)).toBe('Empty Legs')
  })

  it('renders filled slot markup with pixel sprite, stack count and keycap', () => {
    const state = createEmptyInventory()
    state.hotbar[0] = { itemId: 'wood', quantity: 7 }
    const html = packCellMarkup(packSlotCells(state, 'hotbar')[0], (id) => `<svg data-sprite="${id}"/>`, {
      hotkey: '1',
    })
    expect(html).toContain('class="db-pack-cell"')
    expect(html).toContain('data-container="hotbar" data-index="0"')
    expect(html).toContain('data-cell-item="wood" data-cell-qty="7"')
    expect(html).toContain('<svg data-sprite="wood"/>')
    expect(html).toContain('<span class="db-pack-cell-qty">7</span>')
    expect(html).toContain('<span class="db-pack-hotkey">1</span>')
    expect(html).toContain('aria-label="Wood Log x7 (Hotbar 1)"')
  })

  it('renders empty equipment slots with a placeholder and no item attributes', () => {
    const html = packCellMarkup(packEquipmentCells(createEmptyInventory())[0], () => '<svg/>')
    expect(html).toContain('class="db-pack-cell db-pack-cell--empty"')
    expect(html).toContain('data-equip="mainhand"')
    expect(html).toContain('db-pack-equip-placeholder')
    expect(html).not.toContain('data-cell-item')
    expect(html).toContain('draggable="false"')
  })
})
