import { buildHudRows, HUD_WIDGETS, loadHudPreferences, saveHudPreferences } from './hud'
import type { HudPreferences, HudSnapshot, HudWidgetId } from './hud'

const PANEL_ID = 'hud-panel'

let prefs: HudPreferences = loadHudPreferences()
let snapshot: HudSnapshot | null = null
let settingsOpen = false

export function getHudPreferences(): HudPreferences {
  return prefs
}

export function isHudPanelMounted(): boolean {
  return document.getElementById(PANEL_ID) !== null
}

export function destroyHudPanel(): void {
  document.getElementById(PANEL_ID)?.remove()
  settingsOpen = false
}

function setPrefs(next: HudPreferences): void {
  prefs = next
  saveHudPreferences(prefs)
  renderHudPanel()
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

function xpBarMarkup(snap: HudSnapshot): string {
  const pct = Math.max(0, Math.min(100, Math.round(snap.xpRatio * 100)))
  return `
    <div class="hud-xp" aria-label="XP progress">
      <div class="hud-xp-bar"><div class="hud-xp-fill" style="width:${pct}%"></div></div>
      <div class="hud-xp-detail">${snap.xpDetail}</div>
    </div>`
}

function settingsMarkup(): string {
  const items = HUD_WIDGETS.map((def) => {
    const checked = prefs.visible[def.id] ? 'checked' : ''
    return `
      <label class="hud-setting" title="${def.description}">
        <input type="checkbox" data-hud-widget="${def.id}" ${checked} />
        <span>${def.label}</span>
      </label>`
  }).join('')
  const compactChecked = prefs.compact ? 'checked' : ''
  return `
    <div class="hud-settings ${settingsOpen ? 'open' : ''}">
      <div class="hud-settings-title">Visible stats</div>
      ${items}
      <label class="hud-setting hud-setting-compact">
        <input type="checkbox" data-hud-compact="1" ${compactChecked} />
        <span>Compact mode</span>
      </label>
    </div>`
}

function bodyMarkup(snap: HudSnapshot): string {
  const rows = buildHudRows(snap, prefs.visible).filter((r) => r.visible)
  const rowHtml = rows
    .map((r) => `<div class="hud-row hud-tone-${r.tone ?? 'default'}" data-hud-row="${r.id}">${r.text}</div>`)
    .join('')
  return `
    <div class="hud-identity">
      <div class="hud-name">${snap.name || 'Adventurer'}</div>
      <div class="hud-class">${snap.className}</div>
    </div>
    ${prefs.visible.level ? xpBarMarkup(snap) : ''}
    <div class="hud-rows">${rowHtml}</div>
    <div class="hud-footer">
      <span class="hud-hint">H HUD · G settings</span>
    </div>`
}

function renderHudPanel(): void {
  const el = document.getElementById(PANEL_ID)
  if (!el || !snapshot) return

  el.classList.toggle('collapsed', !prefs.panelOpen)
  el.classList.toggle('compact', prefs.compact)

  if (!prefs.panelOpen) {
    el.innerHTML = `
      <button class="hud-tab" type="button" data-hud-action="expand" aria-label="Open HUD">
        <span class="hud-tab-dot"></span>
        <span>HUD</span>
      </button>`
    bindHudEvents(el)
    return
  }

  el.innerHTML = `
    <div class="hud-shell">
      <div class="hud-header">
        <div class="hud-title">Status</div>
        <div class="hud-actions">
          <button class="hud-icon-btn" type="button" data-hud-action="settings" aria-label="HUD settings" title="Customize HUD">⚙</button>
          <button class="hud-icon-btn" type="button" data-hud-action="collapse" aria-label="Collapse HUD" title="Collapse HUD">▾</button>
        </div>
      </div>
      ${settingsMarkup()}
      <div class="hud-body">${bodyMarkup(snapshot)}</div>
    </div>`
  bindHudEvents(el)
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
    renderHudPanel()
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
}

export function mountHudPanel(initial: HudSnapshot): void {
  prefs = loadHudPreferences()
  snapshot = initial
  destroyHudPanel()
  const el = document.createElement('aside')
  el.id = PANEL_ID
  el.className = 'hud-panel'
  document.body.appendChild(el)
  renderHudPanel()
}

export function updateHudSnapshot(next: HudSnapshot): void {
  snapshot = next
  renderHudPanel()
}

export function toggleHudSettings(): void {
  if (!prefs.panelOpen) {
    prefs = { ...prefs, panelOpen: true }
    saveHudPreferences(prefs)
  }
  settingsOpen = !settingsOpen
  renderHudPanel()
}

/** Escape closes the HUD settings tray without collapsing the whole panel. */
export function closeHudSettings(): boolean {
  if (!settingsOpen) return false
  settingsOpen = false
  renderHudPanel()
  return true
}
