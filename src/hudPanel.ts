import { buildHudViewModel, hudRenderKey, loadHudPreferences, saveHudPreferences } from './hud'
import type { HudPreferences, HudSnapshot, HudWidgetId } from './hud'
import { renderHudMarkup } from './hud/view'
import { HUD_QUICK_ACTIONS } from './hud/quickActions'
import { dispatchUiAction } from './ui/actions'

const PANEL_ID = 'hud-panel'

let prefs: HudPreferences = loadHudPreferences()
let snapshot: HudSnapshot | null = null
let settingsOpen = false
let lastRenderKey = ''

export function getHudPreferences(): HudPreferences {
  return prefs
}

export function isHudPanelMounted(): boolean {
  return document.getElementById(PANEL_ID) !== null
}

export function destroyHudPanel(): void {
  document.getElementById(PANEL_ID)?.remove()
  settingsOpen = false
  lastRenderKey = ''
}

function setPrefs(next: HudPreferences): void {
  prefs = next
  saveHudPreferences(prefs)
  renderHudPanel(true)
}

export function toggleHudPanelOpen(): void {
  setPrefs({ ...prefs, panelOpen: !prefs.panelOpen })
}

export function toggleHudCompact(): void {
  setPrefs({ ...prefs, compact: !prefs.compact })
}

function toggleWidget(id: HudWidgetId): void {
  setPrefs({
    ...prefs,
    visible: { ...prefs.visible, [id]: !prefs.visible[id] },
  })
}

function bindHudEvents(el: HTMLElement): void {
  el.querySelector<HTMLElement>('[data-hud-action="expand"]')?.addEventListener('click', () => {
    toggleHudPanelOpen()
  })
  el.querySelector<HTMLElement>('[data-hud-action="collapse"]')?.addEventListener('click', () => {
    toggleHudPanelOpen()
  })
  el.querySelector<HTMLElement>('[data-hud-action="settings"]')?.addEventListener('click', () => {
    settingsOpen = !settingsOpen
    renderHudPanel(true)
  })
  el.querySelectorAll<HTMLInputElement>('input[data-hud-widget]').forEach((input) => {
    input.addEventListener('change', () => {
      const id = input.dataset.hudWidget as HudWidgetId
      if (id) toggleWidget(id)
    })
  })
  el.querySelector<HTMLInputElement>('input[data-hud-compact]')?.addEventListener('change', () => {
    toggleHudCompact()
  })
  el.querySelectorAll<HTMLElement>('[data-hud-quick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.hudQuick
      const action = HUD_QUICK_ACTIONS.find((entry) => entry.id === id)
      if (action) dispatchUiAction(action.action)
    })
  })
}

function renderHudPanel(force = false): void {
  const el = document.getElementById(PANEL_ID)
  if (!el || !snapshot) return

  const key = hudRenderKey(snapshot, prefs) + `|settings:${settingsOpen}`
  if (!force && key === lastRenderKey) return
  lastRenderKey = key

  el.classList.toggle('collapsed', !prefs.panelOpen)
  el.classList.toggle('compact', prefs.compact)
  const view = buildHudViewModel(snapshot, prefs)
  el.innerHTML = renderHudMarkup(view, { settingsOpen, prefs })
  bindHudEvents(el)
}

export function mountHudPanel(initial: HudSnapshot): void {
  prefs = loadHudPreferences()
  snapshot = initial
  settingsOpen = false
  lastRenderKey = ''
  destroyHudPanel()
  const el = document.createElement('aside')
  el.id = PANEL_ID
  el.className = 'hud-panel'
  document.body.appendChild(el)
  renderHudPanel(true)
}

export function updateHudSnapshot(next: HudSnapshot): void {
  snapshot = next
  renderHudPanel(false)
}

export function toggleHudSettings(): void {
  if (!prefs.panelOpen) {
    prefs = { ...prefs, panelOpen: true }
    saveHudPreferences(prefs)
  }
  settingsOpen = !settingsOpen
  renderHudPanel(true)
}

/** Escape closes the HUD settings tray without collapsing the whole panel. */
export function closeHudSettings(): boolean {
  if (!settingsOpen) return false
  settingsOpen = false
  renderHudPanel(true)
  return true
}
