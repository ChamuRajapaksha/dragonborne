import type { HudPreferences, HudWidgetDef, HudWidgetId } from './types'
import { HUD_WIDGET_IDS } from './types'

export type HudWidgetGroupId = 'player' | 'world' | 'objective' | 'status'

export interface HudWidgetGroup {
  id: HudWidgetGroupId
  label: string
  widgetIds: readonly HudWidgetId[]
}

export const HUD_WIDGET_GROUPS: readonly HudWidgetGroup[] = [
  { id: 'player', label: 'Player', widgetIds: ['level', 'gold', 'stats', 'selected'] },
  { id: 'world', label: 'World', widgetIds: ['area', 'waypoint', 'clock', 'weather'] },
  { id: 'objective', label: 'Objective', widgetIds: ['trackedQuest', 'compass', 'escort'] },
  { id: 'status', label: 'Status', widgetIds: ['standing', 'torch', 'crafted'] },
]

export const HUD_WIDGETS: readonly HudWidgetDef[] = [
  { id: 'level', label: 'Level & XP', description: 'Character level and XP progress', defaultVisible: true },
  { id: 'gold', label: 'Gold', description: 'Current wallet balance', defaultVisible: true },
  { id: 'area', label: 'Area', description: 'Current area name', defaultVisible: true },
  { id: 'waypoint', label: 'Waypoint', description: 'Direction to the area exit', defaultVisible: true },
  { id: 'clock', label: 'Clock', description: 'In-game time and day phase', defaultVisible: true },
  { id: 'weather', label: 'Weather', description: 'Current weather conditions', defaultVisible: true },
  { id: 'selected', label: 'Selected Item', description: 'Active hotbar item', defaultVisible: true },
  { id: 'standing', label: 'Standing', description: 'Top faction reputation', defaultVisible: true },
  { id: 'trackedQuest', label: 'Tracked Quest', description: 'Pinned quest objective', defaultVisible: true },
  { id: 'compass', label: 'Quest Compass', description: 'Direction to tracked quest', defaultVisible: true },
  { id: 'escort', label: 'Escort', description: 'Active escort status', defaultVisible: true },
  { id: 'torch', label: 'Torch', description: 'Cave torch fuel (cave only)', defaultVisible: true },
  { id: 'crafted', label: 'Crafted', description: 'Recipes crafted at least once', defaultVisible: true },
  { id: 'stats', label: 'Stats', description: 'Strength, agility, intellect totals', defaultVisible: false },
]

export const HUD_PREFERENCES_KEY = 'dragonborne.hud'
export const HUD_PREFERENCES_VERSION = 1 as const

export function defaultHudPreferences(): HudPreferences {
  const visible = {} as Record<HudWidgetId, boolean>
  for (const def of HUD_WIDGETS) visible[def.id] = def.defaultVisible
  return { version: HUD_PREFERENCES_VERSION, panelOpen: true, compact: false, visible }
}

function isWidgetId(value: unknown): value is HudWidgetId {
  return typeof value === 'string' && (HUD_WIDGET_IDS as readonly string[]).includes(value)
}

export function normalizeHudPreferences(raw: unknown): HudPreferences {
  const defaults = defaultHudPreferences()
  if (!raw || typeof raw !== 'object') return defaults
  const obj = raw as Partial<HudPreferences> & { visible?: unknown }
  const visible = { ...defaults.visible }
  if (obj.visible && typeof obj.visible === 'object') {
    for (const [k, v] of Object.entries(obj.visible as Record<string, unknown>)) {
      if (isWidgetId(k) && typeof v === 'boolean') visible[k] = v
    }
  }
  return {
    version: HUD_PREFERENCES_VERSION,
    panelOpen: typeof obj.panelOpen === 'boolean' ? obj.panelOpen : defaults.panelOpen,
    compact: typeof obj.compact === 'boolean' ? obj.compact : defaults.compact,
    visible,
  }
}
