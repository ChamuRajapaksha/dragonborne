import { tipForTrigger } from './logic'
import { clearOnboarding, loadSeenTipIds, saveSeenTipIds } from './storage'
import { ONBOARDING_TIPS } from './tips'
import type { OnboardingTip, OnboardingTrigger } from './types'

type Listener = (seen: readonly string[]) => void

let seen = new Set<string>()
const listeners = new Set<Listener>()

function snapshot(): string[] {
  return [...seen]
}

function notify(): void {
  const ids = snapshot()
  for (const listener of listeners) listener(ids)
}

export function getSeenTipIds(): string[] {
  return snapshot()
}

export function hasSeenTip(id: string): boolean {
  return seen.has(id)
}

/**
 * Finds the best unseen tip for a trigger, marks it seen, and persists it. The
 * caller gets `null` when there is nothing left to teach, so showing a tip and
 * spending it happen together. Persistence is done before subscribers run.
 */
export function claimTip(trigger: OnboardingTrigger): OnboardingTip | null {
  const tip = tipForTrigger(ONBOARDING_TIPS, trigger, seen)
  if (!tip) return null

  seen.add(tip.id)
  saveSeenTipIds(seen)
  notify()
  return tip
}

/** Reads the save without writing back, like the other stores. */
export function hydrateOnboarding(): void {
  seen = new Set(loadSeenTipIds() ?? [])
  notify()
}

export function resetOnboarding(): void {
  clearOnboarding()
  seen = new Set()
  notify()
}

export function subscribeOnboarding(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
