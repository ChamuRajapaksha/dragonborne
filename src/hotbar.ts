import { getInventory, getItemById, type InventoryState } from './inventory'
import { buildHotbarViewModel } from './hotbarModel'
import type { HotbarSlotView } from './hotbarModel'
import { paintItemIcons } from './itemIcon'
import { buildTooltipModel } from './itemTooltipModel'
import { hideItemTooltip, moveItemTooltip, showItemTooltip } from './itemTooltip'
import { escapeHtml } from './ui/chrome'

const HOTBAR_ID = 'hotbar'

export function isHotbarMounted(): boolean {
  return document.getElementById(HOTBAR_ID) !== null
}

export function destroyHotbar(): void {
  hideItemTooltip()
  document.getElementById(HOTBAR_ID)?.remove()
}

function slotMarkup(slot: HotbarSlotView): string {
  const selected = slot.selected ? ' inv-slot-selected' : ''
  const classes = `hotbar-slot db-hotbar-slot${selected}`

  if (slot.empty) {
    return `<div class="${classes} inv-slot-empty" data-hotbar-index="${slot.index}" aria-label="${escapeHtml(slot.ariaLabel)}"><span class="hotbar-key">${slot.key}</span></div>`
  }

  return `
    <div class="${classes}" data-hotbar-index="${slot.index}" aria-label="${escapeHtml(slot.ariaLabel)}">
      <span class="hotbar-key">${slot.key}</span>
      <span class="inv-slot-glyph db-hotbar-glyph" data-item-id="${escapeHtml(slot.itemId ?? '')}"></span>
      ${slot.quantity > 1 ? `<span class="inv-slot-count">${slot.quantity}</span>` : ''}
    </div>`
}

function slotsMarkup(state: InventoryState): string {
  return buildHotbarViewModel(state).slots.map(slotMarkup).join('')
}

/**
 * Hover tooltips for the bottom hotbar. The hotbar element survives `renderHotbar`
 * (only its innerHTML is rewritten), so binding here once per mount is enough; the
 * same cached-slot pattern as the pack panel avoids rebuilding the tooltip on every
 * pixel of movement.
 */
function bindHotbarTooltips(element: HTMLElement): void {
  let hoveredSlot: Element | null = null

  element.addEventListener('mousemove', (event) => {
    const slot = (event.target as Element).closest('[data-hotbar-index]')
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

    const index = Number(slot.getAttribute('data-hotbar-index'))
    const stack = Number.isInteger(index) ? getInventory().hotbar[index] : null
    const item = stack ? getItemById(stack.itemId) : undefined
    if (!stack || !item) {
      hideItemTooltip()
      return
    }

    showItemTooltip(buildTooltipModel(item, { quantity: stack.quantity }), item.id)
    moveItemTooltip(slot.getBoundingClientRect())
  })

  element.addEventListener('mouseleave', () => {
    hoveredSlot = null
    hideItemTooltip()
  })
}

/**
 * Appends the hotbar to the page. Safe to call twice — an existing hotbar is torn
 * down first, so a `scene.restart` can't leave two sets of slots on screen.
 */
export function mountHotbar(state: InventoryState): void {
  destroyHotbar()

  const element = document.createElement('div')
  element.id = HOTBAR_ID
  element.className = 'db-hotbar'
  element.innerHTML = slotsMarkup(state)
  paintItemIcons(element)

  document.body.appendChild(element)
  bindHotbarTooltips(element)
}

/** Redraws the mounted hotbar in place. No-op when it is not mounted. */
export function renderHotbar(state: InventoryState): void {
  const element = document.getElementById(HOTBAR_ID)
  if (!element) return

  // Same stale-tooltip issue as the pack panel: the rewrite destroys the hovered slot.
  hideItemTooltip()
  element.innerHTML = slotsMarkup(state)
  paintItemIcons(element)
}