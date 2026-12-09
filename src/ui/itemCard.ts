/**
 * Shared item row markup.
 *
 * One presentation for an item wherever it appears outside the inventory grid:
 * shop ledgers, the forge list, codex rows, and quest rewards. The icon is left as
 * a `data-item-id` placeholder so callers paint it with `paintItemIcons` after the
 * `innerHTML` write, exactly like the hotbar and pack panels.
 */

import { escapeHtml } from './chrome'

export interface ItemCardView {
  itemId: string
  name: string
  /** Secondary line: kind, equipment slot, or a short note. */
  meta?: string
  /** Stack quantity to badge. Values of one or below are not shown. */
  quantity?: number
  /** Pre-rendered markup on the right, e.g. cost chips or actions. Trusted. */
  trailing?: string
  /** Highlights the active/selected row. */
  selected?: boolean
  /** Dims the row and drops the pointer affordance, e.g. unaffordable. */
  disabled?: boolean
}

function quantityBadge(quantity: number | undefined): string {
  if (typeof quantity !== 'number' || quantity <= 1) return ''
  return `<span class="db-item-card-qty">\u00d7 ${escapeHtml(String(quantity))}</span>`
}

export function itemCard(view: ItemCardView): string {
  const classes = ['db-item-card']
  if (view.selected) classes.push('db-item-card--selected')
  if (view.disabled) classes.push('db-item-card--disabled')

  const meta = view.meta
    ? `<span class="db-item-card-meta">${escapeHtml(view.meta)}</span>`
    : ''
  const trailing = view.trailing
    ? `<div class="db-item-card-trailing">${view.trailing}</div>`
    : ''

  return (
    `<div class="${classes.join(' ')}" data-item-card="${escapeHtml(view.itemId)}">` +
    `<span class="db-item-card-icon inv-slot-glyph" data-item-id="${escapeHtml(view.itemId)}"></span>` +
    '<div class="db-item-card-main">' +
    `<span class="db-item-card-name">${escapeHtml(view.name)}</span>` +
    meta +
    '</div>' +
    quantityBadge(view.quantity) +
    trailing +
    '</div>'
  )
}
