/**
 * Shared shop ledger markup.
 *
 * The trader and the smith are separate contextual overlays, but both build
 * from the same `.db-shop-*` journal chrome: a header with a crest and wallet,
 * a strip of category tabs/chips, and a scrolling ledger of rows with cost,
 * held, and disabled-reason lines. These helpers return plain HTML so each
 * panel composes its own body while staying visually identical.
 */

import { escapeHtml } from './chrome'
import { icon } from './icons'
import type { IconId } from './icons'

export interface ShopHeaderView {
  /** The NPC's role, shown above the name. */
  role: string
  name: string
  greeting: string
  /** Faction standing line; omitted when the shop has no reputation tie. */
  standing?: string
  /** Pre-formatted wallet amount, e.g. `24 gold`. */
  gold: string
  /** Crest glyph; defaults to the generic standing crest. */
  crest?: IconId
}

/** Header shared by every shop overlay. */
export function shopHeader(view: ShopHeaderView): string {
  const standing = view.standing
    ? `<span class="db-shop-standing">${escapeHtml(view.standing)}</span>`
    : ''
  const crest = icon(view.crest ?? 'crest', { size: 22 })
  return (
    '<header class="db-shop-header">' +
    `<span class="db-shop-crest">${crest}</span>` +
    '<div class="db-shop-heading">' +
    `<p class="db-shop-giver-role">${escapeHtml(view.role)}</p>` +
    `<h2 class="db-shop-title">${escapeHtml(view.name)}</h2>` +
    `<p class="db-shop-greeting">${escapeHtml(view.greeting)}</p>` +
    '</div>' +
    '<div class="db-shop-wallet">' +
    standing +
    `<span class="db-shop-gold">${icon('gold', { size: 16 })}${escapeHtml(view.gold)}</span>` +
    '</div>' +
    '</header>'
  )
}

export interface ShopTabView {
  id: string
  label: string
  active?: boolean
}

export interface ShopTabsOptions {
  tabs: readonly ShopTabView[]
  /** Data attribute each button emits, e.g. `data-tab` or `data-chip`. */
  attr: string
}

/** Category tabs/chips shared by the trade and smith bodies. */
export function shopTabs(options: ShopTabsOptions): string {
  const buttons = options.tabs
    .map((tab) => {
      const classes = tab.active ? 'db-shop-tab is-active' : 'db-shop-tab'
      return (
        `<button type="button" class="${classes}"` +
        ` ${escapeHtml(options.attr)}="${escapeHtml(tab.id)}"` +
        ` aria-pressed="${tab.active ? 'true' : 'false'}">${escapeHtml(tab.label)}</button>`
      )
    })
    .join('')
  return `<div class="db-shop-tabs">${buttons}</div>`
}

export interface ShopCostPart {
  label: string
  /** True when the player can cover this part. */
  met: boolean
}

/** A `cost-met` / `cost-short` cost line, joined with `+`. */
export function shopCosts(parts: readonly ShopCostPart[]): string {
  if (parts.length === 0) return ''
  const spans = parts
    .map(
      (part) =>
        `<span class="${part.met ? 'cost-met' : 'cost-short'}">${escapeHtml(part.label)}</span>`,
    )
    .join(' + ')
  return `<span class="db-shop-cost">${spans}</span>`
}

export interface ShopRowView {
  itemId: string
  name: string
  /** Secondary line: effect or short blurb. */
  effect?: string
  /** Pre-rendered or plain text for the deal/cost column. Escaped. */
  deal?: string
  /** How many the player carries, e.g. `Have 3`. Escaped. */
  held?: string
  /** Pre-rendered action buttons. Trusted markup. */
  actions?: string
  /** Shown under the row when the action is unavailable. Escaped. */
  reason?: string | null
  disabled?: boolean
}

/** One ledger row: icon, name/effect, deal, held count, actions, reason. */
export function shopRow(view: ShopRowView): string {
  const classes = view.disabled ? 'db-shop-row is-disabled' : 'db-shop-row'
  const effect = view.effect
    ? `<span class="db-shop-row-effect">${escapeHtml(view.effect)}</span>`
    : ''
  const deal = view.deal ? `<span class="db-shop-row-deal">${escapeHtml(view.deal)}</span>` : ''
  const held = view.held ? `<span class="db-shop-row-have">${escapeHtml(view.held)}</span>` : ''
  const actions = view.actions
    ? `<span class="db-shop-row-actions">${view.actions}</span>`
    : ''
  const reason = view.reason
    ? `<span class="db-shop-row-reason">${escapeHtml(view.reason)}</span>`
    : ''

  return (
    `<div class="${classes}">` +
    `<span class="db-shop-row-icon"><span data-item-id="${escapeHtml(view.itemId)}"></span></span>` +
    '<span class="db-shop-row-main">' +
    `<span class="db-shop-row-name">${escapeHtml(view.name)}</span>` +
    effect +
    '</span>' +
    deal +
    held +
    actions +
    reason +
    '</div>'
  )
}

/** The quiet "nothing in this category" line. */
export function shopEmpty(message: string): string {
  return `<p class="db-shop-empty">${escapeHtml(message)}</p>`
}
