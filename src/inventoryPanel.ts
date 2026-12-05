import type { EquipSlot, InventoryState, SlotRef } from './inventory'
import {
  EQUIP_SLOT_LABELS,
  equipCursor,
  equipFromSlot,
  getInventory,
  getItemById,
  moveGearToSlot,
  moveStack,
  pickUpGear,
  pickUpHalf,
  pickUpSlot,
  placeCursor,
  placeOne,
  returnCursor,
  subscribeInventory,
  updateInventory,
} from './inventory'
import { paintItemIcons } from './itemIcon'
import { buildTooltipModel } from './itemTooltipModel'
import { hideItemTooltip, moveItemTooltip, showItemTooltip } from './itemTooltip'
import { showToast } from './toast'
import { pushModal, restoreFocus, snapshotFocus } from './ui/modal'

const PANEL_ID = 'inventory-panel'

/** What the pointer is dragging, while a drag is in flight. */
type DragSource =
  | { kind: 'slot'; ref: SlotRef }
  | { kind: 'gear'; slot: EquipSlot }

let dragSource: DragSource | null = null

/** Last pointer position, so the held stack can be placed again after a re-render. */
let lastPointer: { x: number; y: number } | null = null

let unsubscribe: (() => void) | null = null
let releaseModal: (() => void) | null = null

export function isInventoryPanelOpen(): boolean {
  return document.getElementById(PANEL_ID) !== null
}

export function closeInventoryPanel(): void {
  const wasOpen = isInventoryPanelOpen()

  document.getElementById(PANEL_ID)?.remove()
  releaseModal?.()
  releaseModal = null
  unsubscribe?.()
  unsubscribe = null
  dragSource = null
  lastPointer = null
  hideItemTooltip()

  // Park whatever the pointer was carrying. Runs after the panel is gone so the
  // store update reaches the hotbar and HUD without redrawing a removed panel.
  if (wasOpen) updateInventory(returnCursor)
}

function slotMarkup(
  container: 'hotbar' | 'slots',
  index: number,
  state: InventoryState,
): string {
  const stack = container === 'hotbar' ? state.hotbar[index] : state.slots[index]
  const label = `${container} ${index}`
  const accessible = stack
    ? `${label}: ${getItemById(stack.itemId)?.name ?? stack.itemId} x${stack.quantity}`
    : `${label}: empty`

  if (!stack) {
    return `<div class="inv-slot inv-slot-empty" role="button" tabindex="0" data-container="${container}" data-index="${index}" aria-label="${accessible}"></div>`
  }

  return `
    <div class="inv-slot" role="button" tabindex="0" draggable="true" data-container="${container}" data-index="${index}" aria-label="${accessible}">
      <span class="inv-slot-glyph" data-item-id="${stack.itemId}"></span>
      <span class="inv-slot-count">${stack.quantity}</span>
    </div>`
}

function equipSlotMarkup(
  slot: keyof typeof EQUIP_SLOT_LABELS,
  state: InventoryState,
): string {
  const stack = state.equipment[slot]
  const label = EQUIP_SLOT_LABELS[slot]
  const accessible = stack
    ? `${label}: ${getItemById(stack.itemId)?.name ?? stack.itemId} x${stack.quantity}`
    : `${label}: empty`

  if (!stack) {
    return `
      <div class="inv-equip-slot inv-slot-empty" role="button" tabindex="0" data-equip="${slot}" aria-label="${accessible}">
        <span class="inv-equip-label">${label}</span>
      </div>`
  }

  return `
    <div class="inv-equip-slot" role="button" tabindex="0" draggable="true" data-equip="${slot}" aria-label="${accessible}">
      <span class="inv-slot-glyph" data-item-id="${stack.itemId}"></span>
      <span class="inv-equip-label">${label}</span>
    </div>`
}

/**
 * The stack riding the pointer. Sits after `.inv-panel` so it paints over it without
 * needing a `z-index`, and is empty while nothing is held.
 */
function cursorMarkup(state: InventoryState): string {
  const cursor = state.cursor
  if (!cursor) return ''

  return `
    <div class="inv-cursor" aria-hidden="true">
      <span class="inv-slot-glyph" data-item-id="${cursor.itemId}"></span>
      ${cursor.quantity > 1 ? `<span class="inv-slot-count">${cursor.quantity}</span>` : ''}
    </div>`
}

/**
 * Builds the panel's markup into a detached element. Slot contents are painted by
 * `renderInventoryPanel`, so opening and re-rendering share one code path.
 */
function panelContent(state: InventoryState): string {
  return `
    <div class="inv-panel">
      <h2 class="inv-title">Pack</h2>

      <div class="inv-equip">
        ${(Object.keys(EQUIP_SLOT_LABELS) as (keyof typeof EQUIP_SLOT_LABELS)[])
          .map((slot) => equipSlotMarkup(slot, state))
          .join('')}
      </div>

      <div class="inv-section-label">Hotbar</div>
      <div class="inv-grid inv-grid-hotbar">
        ${state.hotbar
          .map((_, index) => slotMarkup('hotbar', index, state))
          .join('')}
      </div>

      <div class="inv-section-label">Pack</div>
      <div class="inv-grid">
        ${state.slots.map((_, index) => slotMarkup('slots', index, state)).join('')}
      </div>

      <button id="inventory-close">Close</button>
    </div>
    ${cursorMarkup(state)}
  `
}

/**
 * A left or right click on a gear slot. With empty hands it lifts the worn item into
 * the cursor; while carrying it equips the item when it belongs in that slot, and
 * toasts otherwise. Gear stacks are always one, so both mouse buttons do the same.
 */
function activateGearSlot(equipSlot: EquipSlot): void {
  let refused = false

  updateInventory((current) => {
    if (!current.cursor) return pickUpGear(current, equipSlot)

    const result = equipCursor(current, equipSlot)
    refused = !result.ok
    return result.state
  })

  if (refused) showToast('That item does not fit there')
}

/** Parks the held-stack element under the last known pointer position. */
function positionCursor(overlay: HTMLElement): void {
  const cursor = overlay.querySelector<HTMLElement>('.inv-cursor')
  if (!cursor || !lastPointer) return
  cursor.style.left = `${lastPointer.x}px`
  cursor.style.top = `${lastPointer.y}px`
}

function readSlotRef(element: Element): SlotRef | null {
  const container = element.getAttribute('data-container')
  const index = Number(element.getAttribute('data-index'))
  if ((container !== 'slots' && container !== 'hotbar') || !Number.isInteger(index)) return null
  return { container, index }
}

/**
 * Resolves the item a hovered slot holds straight from the store, never from the
 * DOM — the panel's innerHTML is rewritten on every store change, so node identity is
 * not stable.
 */
function resolveHoveredSlot(
  element: Element,
): { itemId: string; quantity: number } | null {
  const state = getInventory()

  const gear = element.closest('[data-equip]')
  if (gear) {
    const slot = gear.getAttribute('data-equip') as EquipSlot
    const stack = state.equipment[slot]
    return stack ? { itemId: stack.itemId, quantity: stack.quantity } : null
  }

  const target = element.closest('[data-container]')
  const ref = target ? readSlotRef(target) : null
  if (!ref) return null

  const stack = state[ref.container][ref.index]
  return stack ? { itemId: stack.itemId, quantity: stack.quantity } : null
}

/**
 * Arrow keys walk the focused slot group, so the pack is usable without a mouse.
 * Space/Enter activation of the slots comes from the shared modal helper.
 */
function bindKeyboard(overlay: HTMLElement): void {
  overlay.addEventListener('keydown', (event) => {
    const key = event.key
    if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'ArrowUp' && key !== 'ArrowDown') {
      return
    }

    const target = (event.target as Element).closest('[data-container], [data-equip]')
    if (!(target instanceof HTMLElement)) return

    const equip = target.getAttribute('data-equip') !== null
    const container = target.getAttribute('data-container')
    const selector = equip ? '[data-equip]' : `[data-container="${container}"]`
    const group = Array.from(overlay.querySelectorAll<HTMLElement>(selector))
    const index = group.indexOf(target)
    if (index < 0) return

    const columns = equip ? 4 : 9
    let next = index
    if (key === 'ArrowLeft') next = index - 1
    else if (key === 'ArrowRight') next = index + 1
    else if (key === 'ArrowUp') next = index - columns
    else next = index + columns

    // Claim the arrow at the edges too, so Phaser never treats it as movement.
    event.preventDefault()
    if (next < 0 || next >= group.length) return
    group[next].focus()
  })
}

/**
 * Drag and drop, bound by delegation on the overlay so it survives the innerHTML
 * rewrite in `renderInventoryPanel`.
 *
 * Every drop routes through `updateInventory`, which persists and notifies — so the
 * panel redraws from the store rather than from a local guess, and the no-duplication
 * invariant is enforced by `moveStack`/`equipFromSlot` rather than by the DOM.
 */
function bindDragAndDrop(overlay: HTMLElement): void {
  overlay.addEventListener('dragstart', (event) => {
    // A held stack and a drag are two ways to move an item; letting both run at once
    // makes the drop destination ambiguous. The pointer carries one thing at a time.
    if (getInventory().cursor) {
      event.preventDefault()
      return
    }

    hideItemTooltip()

    const element = event.target as Element

    const gearTarget = element.closest('[data-equip]')
    if (gearTarget) {
      const slot = gearTarget.getAttribute('data-equip') as EquipSlot
      dragSource = { kind: 'gear', slot }
      event.dataTransfer?.setData('text/plain', `gear:${slot}`)
      if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
      gearTarget.classList.add('inv-slot-dragging')
      return
    }

    const target = element.closest('[data-container]')
    const ref = target ? readSlotRef(target) : null
    if (!ref) return

    dragSource = { kind: 'slot', ref }
    event.dataTransfer?.setData('text/plain', `${ref.container}:${ref.index}`)
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
    target?.classList.add('inv-slot-dragging')
  })

  overlay.addEventListener('dragend', () => {
    dragSource = null
    overlay.querySelectorAll('.inv-slot-dragging').forEach((node) => {
      node.classList.remove('inv-slot-dragging')
    })
  })

  overlay.addEventListener('dragover', (event) => {
    if (!dragSource) return
    const target = (event.target as Element).closest(
      '[data-container], [data-equip]',
    )
    if (!target) return
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
    target.classList.add('inv-slot-dragover')
  })

  overlay.addEventListener('dragleave', (event) => {
    const target = (event.target as Element).closest(
      '[data-container], [data-equip]',
    )
    target?.classList.remove('inv-slot-dragover')
  })

  // While a stack rides the pointer, outline whatever slot it is over so the player
  // can see where a click would put it. `relatedTarget` guards against the flicker
  // that a bare mouseout causes when moving onto a slot's own children.
  overlay.addEventListener('mouseover', (event) => {
    if (!getInventory().cursor) return
    const target = (event.target as Element).closest('[data-container], [data-equip]')
    target?.classList.add('inv-slot-hover')
  })

  overlay.addEventListener('mouseout', (event) => {
    const target = (event.target as Element).closest('[data-container], [data-equip]')
    if (!target) return
    const related = event.relatedTarget as Node | null
    if (related && target.contains(related)) return
    target.classList.remove('inv-slot-hover')
  })

  overlay.addEventListener('mousemove', (event) => {
    lastPointer = { x: event.clientX, y: event.clientY }
    positionCursor(overlay)
  })

  overlay.addEventListener('drop', (event) => {
    const target = (event.target as Element).closest(
      '[data-container], [data-equip]',
    )
    if (!target || !dragSource) return
    event.preventDefault()
    target.classList.remove('inv-slot-dragover')

    const from = dragSource
    dragSource = null

    const equipSlot = target.getAttribute('data-equip') as EquipSlot | null
    if (equipSlot) {
      // Worn gear cannot be dropped onto another gear slot; only carryable slots feed
      // the gear slots, and `equipFromSlot` picks the slot from the item itself.
      if (from.kind === 'gear') {
        showToast('Gear goes back to the pack')
        return
      }

      let fitted = true
      updateInventory((current) => {
        const source = current[from.ref.container][from.ref.index]
        const item = source ? getItemById(source.itemId) : undefined
        if (!item || item.equipSlot !== equipSlot) {
          fitted = false
          return current
        }
        return equipFromSlot(current, from.ref).state
      })
      if (!fitted) showToast('That item does not fit there')
      return
    }

    const to = readSlotRef(target)
    if (!to) return

    if (from.kind === 'gear') {
      let moved = false
      updateInventory((current) => {
        const result = moveGearToSlot(current, from.slot, to)
        moved = result.ok
        return result.state
      })
      if (!moved) showToast('That slot holds something else')
      return
    }

    updateInventory((current) => moveStack(current, from.ref, to))
  })

  // Clicking a slot or a gear slot: an empty hand picks the stack up, a full one
  // places it. Gear slots equip or unequip instead; see `activateGearSlot`.
  overlay.addEventListener('click', (event) => {
    const element = event.target as Element

    const gear = element.closest('[data-equip]')
    if (gear) {
      activateGearSlot(gear.getAttribute('data-equip') as EquipSlot)
      return
    }

    const target = element.closest('[data-container]')
    const ref = target ? readSlotRef(target) : null
    if (!ref) return

    updateInventory((current) =>
      current.cursor ? placeCursor(current, ref) : pickUpSlot(current, ref),
    )
  })

  // Right-clicking behaves like left-clicking on gear: half a stack comes up from the
  // pack with empty hands, and one unit goes down from the hand that holds it.
  overlay.addEventListener('contextmenu', (event) => {
    const element = event.target as Element

    const gear = element.closest('[data-equip]')
    if (gear) {
      event.preventDefault()
      activateGearSlot(gear.getAttribute('data-equip') as EquipSlot)
      return
    }

    const target = element.closest('[data-container]')
    const ref = target ? readSlotRef(target) : null
    if (!ref) return
    event.preventDefault()
    updateInventory((current) =>
      current.cursor ? placeOne(current, ref) : pickUpHalf(current, ref),
    )
  })
}

/**
 * Hover tooltips, bound by delegation so they survive the panel's innerHTML rewrites.
 * A cached reference to the hovered slot means the tooltip is only rebuilt when the
 * pointer moves onto a different slot; moving within the same slot just repositions it.
 */
function bindTooltips(overlay: HTMLElement): void {
  let hoveredSlot: Element | null = null

  overlay.addEventListener('mousemove', (event) => {
    // While a drag is in flight the hovered slot and the tooltip would fight the drop
    // highlight (and `mousemove` can stutter mid-drag) — leave them off entirely.
    if (dragSource) {
      hoveredSlot = null
      hideItemTooltip()
      return
    }

    const slot = (event.target as Element).closest('[data-container], [data-equip]')

    if (!slot) {
      hoveredSlot = null
      hideItemTooltip()
      return
    }

    if (slot === hoveredSlot) {
      moveItemTooltip(slot.getBoundingClientRect())
      return
    }

    hoveredSlot = slot

    const resolved = resolveHoveredSlot(slot)
    const item = resolved ? getItemById(resolved.itemId) : undefined
    if (!resolved || !item) {
      hideItemTooltip()
      return
    }

    showItemTooltip(buildTooltipModel(item, { quantity: resolved.quantity }), item.id)
    moveItemTooltip(slot.getBoundingClientRect())
  })

  overlay.addEventListener('mouseleave', () => {
    hoveredSlot = null
    hideItemTooltip()
  })
}

/**
 * Opens the panel if it is closed. Idempotent — calling it twice does not stack
 * overlays.
 */
export function showInventoryPanel(state: InventoryState): void {
  if (isInventoryPanelOpen()) return

  const overlay = document.createElement('div')
  overlay.id = PANEL_ID
  overlay.innerHTML = panelContent(state)
  paintItemIcons(overlay)
  document.body.appendChild(overlay)

  bindDragAndDrop(overlay)
  bindTooltips(overlay)
  bindKeyboard(overlay)

  unsubscribe = subscribeInventory((next) => {
    renderInventoryPanel(next)
  })

  overlay.querySelector('#inventory-close')?.addEventListener('click', () => {
    closeInventoryPanel()
  })

  releaseModal = pushModal(overlay, {
    onClose: closeInventoryPanel,
    ariaLabel: 'Pack',
  })
}

/** Rewrites the panel's slots in place. No-op when the panel is closed. */
export function renderInventoryPanel(state: InventoryState): void {
  // A live native drag holds a reference to a DOM node; rewriting the panel's
  // innerHTML would detach it and the drag would die mid-flight. Slot-selection
  // changes (the 1–9 keys still fire while the panel is open) must wait for dragend.
  if (dragSource) return

  const overlay = document.getElementById(PANEL_ID)
  if (!overlay) return
  // The innerHTML rewrite destroys the hovered slot's DOM node; a tooltip still
  // pointing at it would linger with stale content until the pointer moves.
  hideItemTooltip()
  const focus = snapshotFocus(overlay)
  overlay.innerHTML = panelContent(state)
  paintItemIcons(overlay)
  positionCursor(overlay)
  overlay.querySelector('#inventory-close')?.addEventListener('click', () => {
    closeInventoryPanel()
  })
  restoreFocus(overlay, focus)
}
