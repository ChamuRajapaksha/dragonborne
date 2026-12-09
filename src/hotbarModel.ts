/**
 * Pure hotbar view model.
 *
 * The hotbar element, the HUD selected-item line, and tests all read the same
 * shape so slot labels and selected-item text stay consistent. No DOM here: the
 * 9 slots plus the current selection are derived from an `InventoryState`.
 */

import { getItemById, HOTBAR_SLOT_COUNT } from './inventory'
import type { InventoryState } from './inventory'

export const EMPTY_SLOT_LABEL = 'Empty slot'

export interface HotbarSlotView {
  index: number
  /** The digit key shown in the corner, `1`-`9`. */
  key: string
  empty: boolean
  selected: boolean
  itemId: string | null
  itemName: string | null
  quantity: number
  /** Full accessible name for the slot. */
  ariaLabel: string
}

export interface HotbarViewModel {
  slots: HotbarSlotView[]
  selectedIndex: number
  /** The selected slot, always defined even if the index is out of range. */
  selected: HotbarSlotView
  /** Short label for the selected stack, or `Empty slot`. */
  selectedLabel: string
}

function stackLabel(itemName: string | null, quantity: number): string {
  if (!itemName) return EMPTY_SLOT_LABEL
  return quantity > 1 ? `${itemName} \u00d7 ${quantity}` : itemName
}

function buildSlot(state: InventoryState, index: number): HotbarSlotView {
  const stack = state.hotbar[index] ?? null
  const item = stack ? getItemById(stack.itemId) : undefined
  const itemName = stack ? (item ? item.name : stack.itemId) : null
  const quantity = stack ? stack.quantity : 0
  const key = String(index + 1)
  const selected = state.selectedHotbarSlot === index

  const ariaLabel = stack
    ? `Slot ${key}: ${stackLabel(itemName, quantity)}`
    : `Slot ${key}: empty`

  return {
    index,
    key,
    empty: !stack,
    selected,
    itemId: stack ? stack.itemId : null,
    itemName,
    quantity,
    ariaLabel,
  }
}

export function buildHotbarViewModel(state: InventoryState): HotbarViewModel {
  const slots = Array.from({ length: HOTBAR_SLOT_COUNT }, (_, index) =>
    buildSlot(state, index),
  )
  const selectedIndex =
    state.selectedHotbarSlot >= 0 && state.selectedHotbarSlot < slots.length
      ? state.selectedHotbarSlot
      : 0
  const selected = slots[selectedIndex]

  return {
    slots,
    selectedIndex,
    selected,
    selectedLabel: stackLabel(selected.itemName, selected.quantity),
  }
}
