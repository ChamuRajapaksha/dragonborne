/**
 * Pure HUD view model.
 *
 * Turns a `HudSnapshot` + `HudPreferences` into stable render-ready data and a
 * memoization key. Prefers `snapshot.detail` when present, but falls back to the
 * legacy string fields so old callers/tests remain valid during rollout.
 */

import { clamp01, standingToneFromText } from './detail'
import type { HudDetail } from './detail'
import type { HudPreferences, HudSnapshot, HudWidgetId } from './types'
import { formatStatsLine } from './model'

export interface HudChipView {
  id: string
  text: string
  tone: 'neutral' | 'gold' | 'friendly' | 'hostile' | 'warn'
  visible: boolean
}

export interface HudViewModel {
  panelOpen: boolean
  compact: boolean
  name: string
  className: string
  levelText: string
  xpRatio: number
  xpDetail: string
  goldText: string
  areaText: string
  clockText: string
  weatherText: string
  waypointText: string
  selectedText: string
  standingText: string
  trackedQuestText: string
  compassText: string
  compassVisible: boolean
  escortText: string
  torchText: string
  torchVisible: boolean
  craftedText: string
  statsText: string
  chips: HudChipView[]
  visible: Record<HudWidgetId, boolean>
}

function detailOrFallback(snapshot: HudSnapshot): HudDetail {
  if (snapshot.detail) return snapshot.detail
  return {
    level: {
      value: 0,
      max: 0,
      currentXp: 0,
      neededXp: 0,
      remainingXp: 0,
      maxLevel: false,
    },
    wallet: { gold: 0, text: snapshot.goldText },
    world: {
      area: snapshot.areaText,
      room: null,
      clock: snapshot.clockText,
      phase: '',
      weather: snapshot.weatherText,
      underground: false,
    },
    objective: {
      title: snapshot.trackedQuestText,
      detail: snapshot.trackedQuestText,
      compass: snapshot.compassText,
      compassVisible: snapshot.compassVisible,
      waypoint: snapshot.waypointText,
    },
    status: {
      standing: snapshot.standingText,
      standingTone: standingToneFromText(snapshot.standingText),
      escort: snapshot.escortText,
      torch: snapshot.torchText,
      crafted: snapshot.craftedText,
      stats: snapshot.stats,
    },
    hotbar: { slot: 0, itemName: null, quantity: 0 },
  }
}

export function buildHudViewModel(snapshot: HudSnapshot, prefs: HudPreferences): HudViewModel {
  const detail = detailOrFallback(snapshot)
  const visible = prefs.visible
  const standingTone = detail.status.standingTone
  const chips: HudChipView[] = [
    {
      id: 'standing',
      text: snapshot.standingText || detail.status.standing,
      tone: standingTone,
      visible: visible.standing,
    },
    {
      id: 'torch',
      text: snapshot.torchText || detail.status.torch,
      tone: 'warn',
      visible: visible.torch && snapshot.torchVisible,
    },
    {
      id: 'escort',
      text: snapshot.escortText || detail.status.escort,
      tone: 'neutral',
      visible: visible.escort && (snapshot.escortText || detail.status.escort).length > 0,
    },
  ]

  return {
    panelOpen: prefs.panelOpen,
    compact: prefs.compact,
    name: snapshot.name || 'Adventurer',
    className: snapshot.className,
    levelText: snapshot.levelText,
    xpRatio: clamp01(snapshot.xpRatio),
    xpDetail: snapshot.xpDetail,
    goldText: snapshot.goldText || detail.wallet.text,
    areaText: detail.world.area || snapshot.areaText,
    clockText: detail.world.clock || snapshot.clockText,
    weatherText: detail.world.weather || snapshot.weatherText,
    waypointText: detail.objective.waypoint || snapshot.waypointText,
    selectedText: snapshot.selectedText,
    standingText: detail.status.standing || snapshot.standingText,
    trackedQuestText: detail.objective.detail || snapshot.trackedQuestText,
    compassText: detail.objective.compass || snapshot.compassText,
    compassVisible: detail.objective.compassVisible ?? snapshot.compassVisible,
    escortText: detail.status.escort || snapshot.escortText,
    torchText: detail.status.torch || snapshot.torchText,
    torchVisible: snapshot.torchVisible,
    craftedText: detail.status.crafted || snapshot.craftedText,
    statsText: `Stats: ${formatStatsLine(detail.status.stats ?? snapshot.stats)}`,
    chips,
    visible,
  }
}

/** Stable key for memoizing HUD DOM renders. */
export function hudRenderKey(snapshot: HudSnapshot, prefs: HudPreferences): string {
  const detail = snapshot.detail
  return JSON.stringify({
    p: {
      open: prefs.panelOpen,
      compact: prefs.compact,
      v: prefs.visible,
    },
    s: {
      name: snapshot.name,
      className: snapshot.className,
      levelText: snapshot.levelText,
      xpRatio: snapshot.xpRatio,
      xpDetail: snapshot.xpDetail,
      goldText: snapshot.goldText,
      areaText: snapshot.areaText,
      waypointText: snapshot.waypointText,
      clockText: snapshot.clockText,
      weatherText: snapshot.weatherText,
      selectedText: snapshot.selectedText,
      standingText: snapshot.standingText,
      trackedQuestText: snapshot.trackedQuestText,
      compassText: snapshot.compassText,
      compassVisible: snapshot.compassVisible,
      escortText: snapshot.escortText,
      torchText: snapshot.torchText,
      torchVisible: snapshot.torchVisible,
      craftedText: snapshot.craftedText,
      stats: snapshot.stats,
      d: detail
        ? {
            l: detail.level,
            w: detail.wallet,
            wo: detail.world,
            o: detail.objective,
            st: {
              standing: detail.status.standing,
              standingTone: detail.status.standingTone,
              escort: detail.status.escort,
              torch: detail.status.torch,
              crafted: detail.status.crafted,
              stats: detail.status.stats,
            },
            h: detail.hotbar,
          }
        : null,
    },
  })
}
