/**
 * Structured HUD detail.
 *
 * `HudSnapshot.detail` carries this optional payload so the redesigned HUD can
 * render cards/bars/chips without parsing human-readable strings. The old
 * string fields remain the source of truth for compatibility until the view
 * model fully switches over.
 */

export interface HudLevelDetail {
  value: number
  max: number
  currentXp: number
  neededXp: number
  remainingXp: number
  maxLevel: boolean
}

export interface HudWalletDetail {
  gold: number
  text: string
}

export interface HudWorldDetail {
  area: string
  room: string | null
  clock: string
  phase: string
  weather: string
  underground: boolean
}

export interface HudObjectiveDetail {
  title: string
  detail: string
  compass: string
  compassVisible: boolean
  waypoint: string
}

export type HudStandingTone = 'neutral' | 'friendly' | 'hostile'

export interface HudStatusDetail {
  standing: string
  standingTone: HudStandingTone
  escort: string
  torch: string
  crafted: string
  stats: Readonly<Record<string, number>>
}

export interface HudHotbarDetail {
  slot: number
  itemName: string | null
  quantity: number
}

export interface HudDetail {
  level: HudLevelDetail
  wallet: HudWalletDetail
  world: HudWorldDetail
  objective: HudObjectiveDetail
  status: HudStatusDetail
  hotbar: HudHotbarDetail
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0
  if (value <= 0) return 0
  if (value >= 1) return 1
  return value
}

export function standingToneFromText(text: string): HudStandingTone {
  const lower = text.toLowerCase()
  if (lower.includes('hostile') || lower.includes('hated') || lower.includes('unfriendly')) {
    return 'hostile'
  }
  if (lower.includes('friendly') || lower.includes('allied') || lower.includes('honored')) {
    return 'friendly'
  }
  return 'neutral'
}
