import { button, escapeHtml, progressBar } from '../ui/chrome'
import { icon } from '../ui/icons'
import type { HudViewModel } from './viewModel'
import { HUD_QUICK_ACTIONS } from './quickActions'
import { hudSettingsMarkup } from './settingsView'
import type { HudPreferences } from './types'

export interface HudRenderOptions {
  settingsOpen: boolean
  prefs: HudPreferences
}

export function renderHudMarkup(view: HudViewModel, options: HudRenderOptions): string {
  if (!view.panelOpen) {
    return `
      <button class="hud-tab" type="button" data-hud-action="expand" aria-label="Open HUD">
        <span class="hud-tab-dot"></span>
        <span>HUD</span>
      </button>`
  }

  const chips = view.chips
    .filter((chip) => chip.visible)
    .map((chip) => `<span class="hud-chip hud-chip--${chip.tone}" data-hud-chip="${chip.id}">${escapeHtml(chip.text)}</span>`)
    .join('')

  const quickActions = HUD_QUICK_ACTIONS.map((action) =>
    button({
      label: action.label,
      icon: action.icon as never,
      size: 'sm',
      variant: 'quiet',
      className: 'hud-quick-action',
      attrs: { 'data-hud-quick': action.id },
    }),
  ).join('')

  return `
    <div class="hud-shell ${view.compact ? 'is-compact' : ''}">
      <div class="hud-header">
        <div class="hud-identity">
          <div class="hud-name">${escapeHtml(view.name)}</div>
          <div class="hud-class">${escapeHtml(view.className)}</div>
        </div>
        <div class="hud-actions">
          <button class="hud-icon-btn" type="button" data-hud-action="settings" aria-label="HUD settings" title="Customize HUD">?</button>
          <button class="hud-icon-btn" type="button" data-hud-action="collapse" aria-label="Collapse HUD" title="Collapse HUD">–</button>
        </div>
      </div>
      ${view.visible.level ? `<div class="hud-xp">${progressBar({ ratio: view.xpRatio, label: 'XP progress' })}<div class="hud-xp-detail">${escapeHtml(view.xpDetail)}</div></div>` : ''}
      <div class="hud-rows">
        ${view.visible.gold ? `<div class="hud-row hud-row-gold" data-hud-row="gold">${icon('gold', { className: 'hud-row-icon' })}<span>${escapeHtml(view.goldText)}</span></div>` : ''}
        ${view.visible.area ? `<div class="hud-row" data-hud-row="area">${icon('map', { className: 'hud-row-icon' })}<span>${escapeHtml(view.areaText)}</span></div>` : ''}
        ${view.visible.clock ? `<div class="hud-row" data-hud-row="clock">${icon('clock', { className: 'hud-row-icon' })}<span>${escapeHtml(view.clockText)}</span></div>` : ''}
        ${view.visible.weather ? `<div class="hud-row hud-tone-muted" data-hud-row="weather">${icon('weather', { className: 'hud-row-icon' })}<span>${escapeHtml(view.weatherText)}</span></div>` : ''}
        ${view.visible.trackedQuest && view.trackedQuestText ? `<div class="hud-objective" data-hud-row="trackedQuest"><div class="hud-objective-title">Tracked objective</div><div class="hud-objective-text">${escapeHtml(view.trackedQuestText)}</div>${view.compassVisible && view.compassText ? `<div class="hud-objective-compass">${escapeHtml(view.compassText)}</div>` : ''}</div>` : ''}
        ${chips ? `<div class="hud-chips">${chips}</div>` : ''}
        ${view.visible.selected ? `<div class="hud-row hud-tone-muted" data-hud-row="selected">${icon('hand', { className: 'hud-row-icon' })}<span>${escapeHtml(view.selectedText)}</span></div>` : ''}
        ${view.visible.waypoint && view.waypointText ? `<div class="hud-row hud-tone-accent" data-hud-row="waypoint">${icon('compass', { className: 'hud-row-icon' })}<span>${escapeHtml(view.waypointText)}</span></div>` : ''}
        ${view.visible.crafted ? `<div class="hud-row hud-tone-muted" data-hud-row="crafted">${icon('crafting', { className: 'hud-row-icon' })}<span>${escapeHtml(view.craftedText)}</span></div>` : ''}
        ${view.visible.stats ? `<div class="hud-row hud-tone-muted" data-hud-row="stats">${icon('level', { className: 'hud-row-icon' })}<span>${escapeHtml(view.statsText)}</span></div>` : ''}
      </div>
      <div class="hud-quick-bar">${quickActions}</div>
      <div class="hud-footer"><span class="hud-hint">H HUD  G settings</span></div>
      ${hudSettingsMarkup(options.prefs, options.settingsOpen)}
    </div>`
}
