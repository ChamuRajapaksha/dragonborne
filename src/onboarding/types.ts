/** What the world has to be near for a first-time tip to be offered. */
export type OnboardingTrigger =
  | { kind: 'area'; areaId: string }
  | { kind: 'npc'; npcId: string }
  | { kind: 'tree'; areaId?: string }

export interface OnboardingTip {
  id: string
  trigger: OnboardingTrigger
  title: string
  body: readonly string[]
  /** Higher wins when several tips match the same trigger. Defaults to 0. */
  priority?: number
}
