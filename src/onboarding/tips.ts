import type { OnboardingTip } from './types'

/**
 * All first-time onboarding copy. Adding a tip is a data-only change: give it a
 * unique id, a trigger, and short lines. Area tips fire once per save, so keep
 * them focused on the verbs and progression hooks a new player needs there.
 */
export const ONBOARDING_TIPS: readonly OnboardingTip[] = [
  {
    id: 'area:forest',
    trigger: { kind: 'area', areaId: 'forest' },
    title: 'Getting started',
    body: [
      'Move with WASD or the arrow keys, and press E to talk to anyone you meet.',
      'Quests are the only source of XP. Finishing one raises your level, and each level grants class stats that unlock harder work.',
      'Press J for the quest journal, I for your pack, and C for hand crafting.',
    ],
  },
  {
    id: 'area:village',
    trigger: { kind: 'area', areaId: 'village' },
    title: 'Emberhold',
    body: [
      'The villagers offer class-gated quests. Their markers appear only while they are on duty, so talk to everyone with E.',
      'Quests pay XP and items. Standing with a faction changes greetings and prices; press F to check it.',
      'Hollis trades wood and saplings, Brennan sells gear and takes ore, and the workbench outside crafts planks and sticks.',
    ],
  },
  {
    id: 'area:cave',
    trigger: { kind: 'area', areaId: 'cave' },
    title: 'Beneath the Thornwood',
    body: [
      'Ore veins take three pickaxe swings. Mining earns no XP, but the ore feeds Brennan and the forge.',
      'A carried torch burns only underground; select it in the hotbar for a wider light.',
      'Quest XP and better gear are the way deeper: level and equipment stats unlock gated work.',
    ],
  },
  {
    id: 'area:plains',
    trigger: { kind: 'area', areaId: 'plains' },
    title: 'The Amber Plains',
    body: [
      'The road opens toward the wider kingdom. Press J to track a quest, and the HUD compass points the way.',
      'Sella at the waystone knows which roads the traders and the Archive have need of.',
      'Every new area gives a first-time note like this one. They never repeat.',
    ],
  },
]

export function getOnboardingTipById(id: string): OnboardingTip | undefined {
  return ONBOARDING_TIPS.find((tip) => tip.id === id)
}
