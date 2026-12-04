import type { OnboardingTip, OnboardingTrigger } from './types'

/** True when a tip's trigger is satisfied by the world trigger being offered. */
export function matchesTrigger(tip: OnboardingTip, trigger: OnboardingTrigger): boolean {
  const tipTrigger = tip.trigger

  if (tipTrigger.kind === 'area') {
    return trigger.kind === 'area' && tipTrigger.areaId === trigger.areaId
  }
  if (tipTrigger.kind === 'npc') {
    return trigger.kind === 'npc' && tipTrigger.npcId === trigger.npcId
  }

  // A tree tip with no area is global; one with an area only fires there.
  if (trigger.kind !== 'tree') return false
  return tipTrigger.areaId === undefined || tipTrigger.areaId === trigger.areaId
}

/**
 * Picks the highest-priority unseen tip that matches the trigger, or `null` when
 * there is nothing left to teach. Ties keep data order, so the table in
 * `tips.ts` is the readable source of ordering.
 */
export function tipForTrigger(
  tips: readonly OnboardingTip[],
  trigger: OnboardingTrigger,
  seen: ReadonlySet<string>,
): OnboardingTip | null {
  let best: OnboardingTip | null = null
  let bestPriority = Number.NEGATIVE_INFINITY

  for (const tip of tips) {
    if (seen.has(tip.id)) continue
    if (!matchesTrigger(tip, trigger)) continue

    const priority = tip.priority ?? 0
    if (best === null || priority > bestPriority) {
      best = tip
      bestPriority = priority
    }
  }

  return best
}

/** Ids of tips that have not been shown yet, in data order. */
export function unseenTipIds(
  tips: readonly OnboardingTip[],
  seen: ReadonlySet<string>,
): string[] {
  return tips.filter((tip) => !seen.has(tip.id)).map((tip) => tip.id)
}
