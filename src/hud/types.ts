export const HUD_WIDGET_IDS = [
  'level',
  'gold',
  'area',
  'waypoint',
  'clock',
  'weather',
  'selected',
  'standing',
  'trackedQuest',
  'compass',
  'escort',
  'torch',
  'crafted',
  'stats',
] as const

export type HudWidgetId = (typeof HUD_WIDGET_IDS)[number]

export interface HudWidgetDef {
  id: HudWidgetId
  label: string
  description: string
  /** Shown by default on a fresh save. */
  defaultVisible: boolean
}

export interface HudPreferences {
  version: 1
  /** When false the whole panel collapses to a small tab. */
  panelOpen: boolean
  /** Compact mode shows fewer decorative details. */
  compact: boolean
  visible: Record<HudWidgetId, boolean>
}

import type { HudDetail } from './detail'

export interface HudSnapshot {
  name: string
  className: string
  levelText: string
  xpRatio: number
  xpDetail: string
  goldText: string
  areaText: string
  waypointText: string
  clockText: string
  weatherText: string
  selectedText: string
  standingText: string
  trackedQuestText: string
  compassText: string
  compassVisible: boolean
  escortText: string
  torchText: string
  torchVisible: boolean
  craftedText: string
  stats: Readonly<Record<string, number>>
  /** Optional structured payload for the redesigned HUD. */
  detail?: HudDetail
}
