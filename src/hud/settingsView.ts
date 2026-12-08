import { escapeHtml } from '../ui/chrome'
import type { HudPreferences, HudWidgetDef } from './types'
import { HUD_WIDGETS } from './config'

export interface HudSettingsGroup {
  id: string
  label: string
  widgets: HudWidgetDef[]
}

export const HUD_SETTINGS_GROUPS: readonly HudSettingsGroup[] = [
  { id: 'player', label: 'Player', widgets: HUD_WIDGETS.filter((w) => ['level', 'gold', 'stats', 'selected'].includes(w.id)) },
  { id: 'world', label: 'World', widgets: HUD_WIDGETS.filter((w) => ['area', 'waypoint', 'clock', 'weather'].includes(w.id)) },
  { id: 'objective', label: 'Objective', widgets: HUD_WIDGETS.filter((w) => ['trackedQuest', 'compass', 'escort'].includes(w.id)) },
  { id: 'status', label: 'Status', widgets: HUD_WIDGETS.filter((w) => ['standing', 'torch', 'crafted'].includes(w.id)) },
]

export function hudSettingsMarkup(prefs: HudPreferences, open: boolean): string {
  const groups = HUD_SETTINGS_GROUPS.map((group) => {
    const items = group.widgets
      .map((def) => {
        const checked = prefs.visible[def.id] ? 'checked' : ''
        return `
          <label class="hud-setting" title="${escapeHtml(def.description)}">
            <input type="checkbox" data-hud-widget="${def.id}" ${checked} />
            <span>${escapeHtml(def.label)}</span>
          </label>`
      })
      .join('')
    return `
      <div class="hud-settings-group">
        <div class="hud-settings-group-title">${escapeHtml(group.label)}</div>
        ${items}
      </div>`
  }).join('')

  const compactChecked = prefs.compact ? 'checked' : ''
  return `
    <div class="hud-settings ${open ? 'open' : ''}">
      <div class="hud-settings-title">Visible stats</div>
      ${groups}
      <label class="hud-setting hud-setting-compact">
        <input type="checkbox" data-hud-compact="1" ${compactChecked} />
        <span>Compact mode</span>
      </label>
    </div>`
}
