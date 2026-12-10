import { EQUIP_SLOTS, getItemById } from '../../inventory'
import type { EquipSlot, InventoryState, ItemStack, SlotRef } from '../../inventory'

export interface PackCellView {
  kind: 'slot' | 'equip'
  ref?: SlotRef
  slot?: EquipSlot
  label: string
  itemId: string | null
  quantity: number
  name: string
  empty: boolean
}

const EQUIP_LABELS: Record<EquipSlot, string> = {
  mainhand: 'Main Hand',
  head: 'Head',
  chest: 'Chest',
  legs: 'Legs',
}

function stackView(stack: ItemStack | null): Pick<PackCellView, 'itemId' | 'quantity' | 'name' | 'empty'> {
  if (!stack) return { itemId: null, quantity: 0, name: 'Empty', empty: true }
  const item = getItemById(stack.itemId)
  return {
    itemId: stack.itemId,
    quantity: stack.quantity,
    name: item?.name ?? stack.itemId,
    empty: false,
  }
}

export function packEquipmentCells(state: InventoryState): PackCellView[] {
  return EQUIP_SLOTS.map((slot) => ({
    kind: 'equip',
    slot,
    label: EQUIP_LABELS[slot],
    ...stackView(state.equipment[slot]),
  }))
}

export function packSlotCells(state: InventoryState, container: 'hotbar' | 'slots'): PackCellView[] {
  const items = container === 'hotbar' ? state.hotbar : state.slots
  return items.map((stack, index) => ({
    kind: 'slot',
    ref: { container, index },
    label: container === 'hotbar' ? `Hotbar ${index + 1}` : `Pack ${index + 1}`,
    ...stackView(stack),
  }))
}

export interface PackViewModel {
  equipment: PackCellView[]
  hotbar: PackCellView[]
  slots: PackCellView[]
  hasCursor: boolean
  cursorName: string | null
}

export function buildPackViewModel(state: InventoryState): PackViewModel {
  const cursorItem = state.cursor ? getItemById(state.cursor.itemId) : null
  return {
    equipment: packEquipmentCells(state),
    hotbar: packSlotCells(state, 'hotbar'),
    slots: packSlotCells(state, 'slots'),
    hasCursor: state.cursor !== null,
    cursorName: cursorItem?.name ?? state.cursor?.itemId ?? null,
  }
}
