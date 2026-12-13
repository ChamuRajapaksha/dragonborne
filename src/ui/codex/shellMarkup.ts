/**
 * Pure markup for the codex shell.
 *
 * The shell (`shell.ts`) owns the lifecycle and behaviour; this module only
 * composes the parchment book around it: the header, the tab rail, the swappable
 * tab panel, and the footer of key hints. It reads the shared tab metadata so
 * the rail always matches the registered tabs, and escapes every game string it
 * interpolates.
 */

import { button, escapeHtml, keycap } from '../chrome'
import { shortcutLabel } from '../controls'
import { icon } from '../icons'
import { CODEX_TABS } from './types'
import type { CodexTabId, CodexTabMeta } from './types'

export interface ShellMarkupOptions {
  /** Tab that should be selected when the book is first shown. */
  activeTab: CodexTabId
  /** Character name shown in the header meta line. */
  characterName: string
  /** Character class display name shown next to the name. */
  characterClass: string
}

function tabButton(tab: CodexTabMeta, active: boolean): string {
  const classes = active ? 'db-tab is-active' : 'db-tab'
  return (
    `<button class="${classes}" type="button" role="tab"` +
    ` id="codex-tab-${tab.id}"` +
    ` aria-selected="${active ? 'true' : 'false'}"` +
    ` aria-controls="codex-panel-${tab.id}"` +
    ` tabindex="${active ? '0' : '-1'}"` +
    ` data-tab="${tab.id}">` +
    `<span class="db-tab-icon">${icon(tab.icon, { size: 16 })}</span>` +
    `<span class="db-tab-label">${escapeHtml(tab.label)}</span>` +
    `<span class="db-tab-shortcut">${escapeHtml(tab.shortcut)}</span>` +
    '</button>'
  )
}

/**
 * Builds the inner HTML for the codex overlay. The caller owns the overlay
 * element itself (id, position) and writes this result into it.
 */
export function shellMarkup(options: ShellMarkupOptions): string {
  const active = CODEX_TABS.find((tab) => tab.id === options.activeTab) ?? CODEX_TABS[0]
  const page = CODEX_TABS.findIndex((tab) => tab.id === active.id) + 1
  const tabs = CODEX_TABS.map((tab) => tabButton(tab, tab.id === active.id)).join('')
  const close = button({
    label: 'Close journal',
    icon: 'close',
    iconOnly: true,
    variant: 'quiet',
    className: 'db-codex-close',
    attrs: { 'data-codex-close': true },
  })

  return (
    '<div class="db-codex-backdrop" aria-hidden="true"></div>' +
    '<div class="db-codex-book">' +
    '<header class="db-codex-header">' +
    '<div class="db-codex-heading">' +
    '<p class="db-kicker">DragonBorne</p>' +
    '<h1 class="db-codex-title">Field Journal</h1>' +
    `<p class="db-codex-meta">${escapeHtml(options.characterName)} &middot; ${escapeHtml(
      options.characterClass,
    )}</p>` +
    '</div>' +
    close +
    '</header>' +
    `<div class="db-codex-tabs db-tabs" role="tablist" aria-label="Journal sections">${tabs}</div>` +
    '<div class="db-codex-body">' +
    `<div class="db-codex-tabpanel" role="tabpanel" id="codex-panel-${active.id}"` +
    ` aria-labelledby="codex-tab-${active.id}" data-codex-panel></div>` +
    '</div>' +
    '<footer class="db-codex-footer">' +
    '<div class="db-codex-hints">' +
    `<span class="db-codex-hint">${keycap('Tab')} Switch tabs</span>` +
    `<span class="db-codex-hint">${keycap(shortcutLabel('close'))} Close</span>` +
    '</div>' +
    `<span class="db-codex-summary" data-codex-summary aria-live="polite">Page ${page} of ${CODEX_TABS.length}</span>` +
    '</footer>' +
    '</div>'
  )
}
