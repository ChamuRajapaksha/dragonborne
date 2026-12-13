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
import { codexTabDefinition } from './registry'
import { shellMarkup } from './shellMarkup'
import type { CodexContext, CodexTabHandle, CodexTabId } from './types'

const OVERLAY_ID = 'codex-overlay'

let overlay: HTMLElement | null = null
let panelRoot: HTMLElement | null = null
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

/** Opens the codex on `tab`, or re-opens it if one is already showing. */
export function openCodex(tab: CodexTabId, next: CodexContext): void {
  if (overlay) closeCodex()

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
  element.querySelector('[data-codex-close]')?.addEventListener('click', closeCodex)

  mountTab(tab)
  releaseModal = pushModal(element, {
    onClose: closeCodex,
    ariaLabel: 'Field Journal',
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
