/**
 * Codex shell lifecycle.
 *
 * One module-level codex owns the overlay DOM, the active tab handle, and the
 * modal registration. Opening mounts a tab into the shared panel; closing
 * disposes that tab (so it releases subscriptions and any carried cursor) and
 * removes the overlay. `pushModal` owns Escape, focus trapping, and focus
 * restoration, so the shell never adds its own Escape listener.
 */

import { getClassById } from '../../character'
import { pushModal } from '../modal'
import { findCodexTabById } from './nav'
import { codexTabDefinition } from './registry'
import { shellMarkup } from './shellMarkup'
import { CODEX_TABS } from './types'
import type { CodexContext, CodexTabHandle, CodexTabId } from './types'

const OVERLAY_ID = 'codex-overlay'

let overlay: HTMLElement | null = null
let panelRoot: HTMLElement | null = null
let tabRail: HTMLElement | null = null
let context: CodexContext | null = null
let handle: CodexTabHandle | null = null
let activeTabId: CodexTabId | null = null
let releaseModal: (() => void) | null = null

function classLabel(next: CodexContext): string {
  return getClassById(next.character.classId)?.name ?? next.character.classId
}

function mountTab(tabId: CodexTabId): void {
  if (!panelRoot || !context) return
  handle?.destroy()
  handle = null
  const definition = codexTabDefinition(tabId)
  panelRoot.id = `codex-panel-${tabId}`
  panelRoot.setAttribute('aria-labelledby', `codex-tab-${tabId}`)
  handle = definition.mount(panelRoot, context)
  activeTabId = tabId
}

/** Mirrors the active tab onto the rail without rebuilding the whole shell. */
function syncTabState(tabId: CodexTabId): void {
  tabRail?.querySelectorAll<HTMLElement>('[data-tab]').forEach((button) => {
    const selected = button.getAttribute('data-tab') === tabId
    button.classList.toggle('is-active', selected)
    button.setAttribute('aria-selected', selected ? 'true' : 'false')
    button.setAttribute('tabindex', selected ? '0' : '-1')
  })
  overlay?.querySelector<HTMLElement>('.db-codex-book')?.setAttribute('data-active-tab', tabId)
}

function updateSummary(tabId: CodexTabId): void {
  const index = CODEX_TABS.findIndex((tab) => tab.id === tabId)
  const tab = CODEX_TABS[index]
  const summary = overlay?.querySelector<HTMLElement>('[data-codex-summary]')
  if (summary && tab) {
    summary.textContent = `${tab.label} \u2014 ${tab.hint} \u00b7 Page ${index + 1} of ${
      CODEX_TABS.length
    }`
  }
}

/** The rail button currently marked selected, so focus can follow the tab. */
function activeTabElement(): HTMLElement | null {
  return tabRail?.querySelector<HTMLElement>('[data-tab][aria-selected="true"]') ?? null
}

/** Destroys the mounted tab, mounts `tabId`, and refreshes the rail/footer. */
function switchTab(tabId: CodexTabId): void {
  if (!overlay || tabId === activeTabId) return
  mountTab(tabId)
  syncTabState(tabId)
  updateSummary(tabId)
  activeTabElement()?.focus()
}

function onTabClick(event: Event): void {
  const target = (event.target as Element | null)?.closest('[data-tab]')
  const id = target?.getAttribute('data-tab')
  const meta = id ? findCodexTabById(id) : undefined
  if (meta) switchTab(meta.id)
}

/** Opens the codex on `tab`, switching tabs if one is already showing. */
export function openCodex(tab: CodexTabId, next: CodexContext): void {
  if (overlay) {
    switchTab(tab)
    return
  }

  context = next
  const element = document.createElement('div')
  element.id = OVERLAY_ID
  element.className = 'db-codex-overlay db-overlay'
  element.innerHTML = shellMarkup({
    activeTab: tab,
    characterName: next.character.name,
    characterClass: classLabel(next),
  })
  document.body.appendChild(element)

  overlay = element
  panelRoot = element.querySelector<HTMLElement>('[data-codex-panel]')
  tabRail = element.querySelector<HTMLElement>('.db-codex-tabs')
  element.querySelector('[data-codex-close]')?.addEventListener('click', closeCodex)
  tabRail?.addEventListener('click', onTabClick)

  mountTab(tab)
  syncTabState(tab)
  updateSummary(tab)
  releaseModal = pushModal(element, {
    onClose: closeCodex,
    ariaLabel: 'Field Journal',
    initialFocus: activeTabElement(),
  })
}

/** Closes the codex and releases whichever tab is mounted. */
export function closeCodex(): void {
  handle?.destroy()
  handle = null
  releaseModal?.()
  releaseModal = null
  document.getElementById(OVERLAY_ID)?.remove()
  overlay = null
  panelRoot = null
  tabRail = null
  context = null
  activeTabId = null
}

export function isCodexOpen(): boolean {
  return typeof document !== 'undefined' && document.getElementById(OVERLAY_ID) !== null
}

/** The tab currently mounted, or null when the codex is closed. */
export function activeCodexTab(): CodexTabId | null {
  return activeTabId
}
