import { describe, expect, it } from 'vitest'
import { createEmptyInventory } from './inventory'
import { buildHotbarViewModel, EMPTY_SLOT_LABEL } from './hotbarModel'

describe('buildHotbarViewModel', () => {
  it('builds one view per hotbar slot', () => {
    const view = buildHotbarViewModel(createEmptyInventory())

    expect(view.slots).toHaveLength(9)
    expect(view.slots[0].key).toBe('1')
    expect(view.slots[8].key).toBe('9')
    expect(view.slots.every((slot) => slot.empty)).toBe(true)
  })

  it('labels the empty selected slot', () => {
    const view = buildHotbarViewModel(createEmptyInventory())

    expect(view.selectedLabel).toBe(EMPTY_SLOT_LABEL)
    expect(view.selected.ariaLabel).toBe('Slot 1: empty')
  })

  it('shows the selected item name', () => {
    const state = createEmptyInventory()
    state.hotbar[0] = { itemId: 'iron-sword', quantity: 1 }

    const view = buildHotbarViewModel(state)

    expect(view.selected.itemName).toBe('Iron Sword')
    expect(view.selected.empty).toBe(false)
    expect(view.selectedLabel).toBe('Iron Sword')
    expect(view.selected.ariaLabel).toBe('Slot 1: Iron Sword')
  })

  it('appends the quantity to the selected label above one', () => {
    const state = createEmptyInventory()
    state.hotbar[2] = { itemId: 'heath-herb', quantity: 5 }
    state.selectedHotbarSlot = 2

    const view = buildHotbarViewModel(state)

    expect(view.selectedIndex).toBe(2)
    expect(view.selected.selected).toBe(true)
    expect(view.selectedLabel).toBe('Heath Herb \u00d7 5')
    expect(view.selected.ariaLabel).toBe('Slot 3: Heath Herb \u00d7 5')
  })

  it('falls back to the item id for unknown catalog entries', () => {
    const state = createEmptyInventory()
    state.hotbar[0] = { itemId: 'mystery-thing', quantity: 1 }

    const view = buildHotbarViewModel(state)

    expect(view.selectedLabel).toBe('mystery-thing')
  })

  it('clamps an out-of-range selection to the first slot', () => {
    const state = createEmptyInventory()
    state.selectedHotbarSlot = 99

    const view = buildHotbarViewModel(state)

    expect(view.selectedIndex).toBe(0)
    expect(view.selected.index).toBe(0)
  })
})
