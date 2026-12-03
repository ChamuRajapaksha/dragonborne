import type { HudSnapshot, HudWidgetId } from './types'

export interface HudRow {
  id: HudWidgetId
  text: string
  /** Extra CSS class hint, e.g. for accent colors. */
  tone?: 'gold' | 'muted' | 'accent' | 'warn'
  visible: boolean
}

export function formatStatsLine(stats: Readonly<Record<string, number>>): string {
  const keys = ['strength', 'agility', 'intellect']
  const parts = keys
    .filter((k) => typeof stats[k] === 'number')
    .map((k) => `${k.slice(0, 3).toUpperCase()} ${stats[k]}`)
  const extra = Object.keys(stats)
    .filter((k) => !keys.includes(k))
    .sort()
    .map((k) => `${k.slice(0, 3).toUpperCase()} ${stats[k]}`)
  return [...parts, ...extra].join('  ')
}

export function buildHudRows(
  snap: HudSnapshot,
  visible: Record<HudWidgetId, boolean>,
): HudRow[] {
  const rows: HudRow[] = [
    { id: 'level', text: snap.levelText, tone: 'accent', visible: visible.level },
    { id: 'gold', text: snap.goldText, tone: 'gold', visible: visible.gold },
    { id: 'area', text: snap.areaText, visible: visible.area },
    {
      id: 'waypoint',
      text: snap.waypointText,
      tone: 'accent',
      visible: visible.waypoint && snap.waypointText.length > 0,
    },
    { id: 'clock', text: snap.clockText, visible: visible.clock },
    { id: 'weather', text: snap.weatherText, tone: 'muted', visible: visible.weather },
    { id: 'selected', text: snap.selectedText, visible: visible.selected },
    { id: 'standing', text: snap.standingText, tone: 'muted', visible: visible.standing },
    {
      id: 'trackedQuest',
      text: snap.trackedQuestText,
      tone: 'accent',
      visible: visible.trackedQuest && snap.trackedQuestText.length > 0,
    },
    {
      id: 'compass',
      text: snap.compassText,
      tone: 'accent',
      visible: visible.compass && snap.compassVisible && snap.compassText.length > 0,
    },
    {
      id: 'escort',
      text: snap.escortText,
      tone: 'muted',
      visible: visible.escort && snap.escortText.length > 0,
    },
    {
      id: 'torch',
      text: snap.torchText,
      tone: 'warn',
      visible: visible.torch && snap.torchVisible,
    },
    { id: 'crafted', text: snap.craftedText, tone: 'muted', visible: visible.crafted },
    {
      id: 'stats',
      text: `Stats: ${formatStatsLine(snap.stats)}`,
      tone: 'muted',
      visible: visible.stats,
    },
  ]
  return rows
}
