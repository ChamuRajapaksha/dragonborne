import { NPCS } from '../story/npcs'
import type { OnboardingTip } from './types'

/**
 * All first-time onboarding copy. Adding a tip is a data-only change: give it a
 * unique id, a trigger, and short lines. Area tips fire once per save, so keep
 * them focused on the verbs and progression hooks a new player needs there.
 */
const SCRIPTED_TIPS: readonly OnboardingTip[] = [
  {
    id: 'area:forest',
    trigger: { kind: 'area', areaId: 'forest' },
    title: 'Getting started',
    body: [
      'Move with WASD or the arrow keys, and press E to talk to anyone you meet.',
      'Quests are the only source of XP. Finishing one raises your level, and each level grants class stats that unlock harder work.',
      'Press I for the Pack, C for Crafting, J for the Journal, F for Standing, and P for your Character. Press Esc to close any open menu.',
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
  {
    id: 'npc:forest-guide',
    trigger: { kind: 'npc', npcId: 'forest-guide' },
    title: 'The Stranger',
    body: [
      'Walk within reach and press E to talk. Walking away closes the conversation again.',
      'His first errand is written for your class. Complete it for 100 XP to reach level 2 and a Worn Dagger.',
      'Press I for the Pack and equip the dagger to raise your stats, then press J to track quests and follow the compass east.',
    ],
  },
  {
    id: 'npc:village-smith',
    trigger: { kind: 'npc', npcId: 'village-smith' },
    title: 'Brennan the Smith',
    body: [
      'Brennan opens the smithy instead of a quest list. His best gear costs gold and materials, not gold alone.',
      'Ask about work inside the shop to see the smith jobs your class can take.',
    ],
  },
  {
    id: 'npc:village-archivist',
    trigger: { kind: 'npc', npcId: 'village-archivist' },
    title: 'Maerwyn',
    body: [
      'Maerwyn filters her work to your class. Quests with unmet stat requirements stay locked until your level and gear catch up.',
      'Press J to review every quest your class can see, including which stats are short.',
    ],
  },
  {
    id: 'npc:village-host',
    trigger: { kind: 'npc', npcId: 'village-host' },
    title: 'Odile',
    body: [
      'Odile trades in gossip and song, and always has work for a traveller.',
      'Quest rewards pay into your hotbar and pack. If the whole reward will not fit, the quest stays open and nothing is spent.',
    ],
  },
  {
    id: 'npc:village-trader',
    trigger: { kind: 'npc', npcId: 'village-trader' },
    title: 'Hollis',
    body: [
      'Hollis opens a trade panel. Sell wood logs for gold, then buy oak saplings to replant felled stumps.',
      'Prices move with your faction standing: better standing buys better prices.',
    ],
  },
  {
    id: 'npc:night-watch',
    trigger: { kind: 'npc', npcId: 'night-watch' },
    title: 'The Night Watch',
    body: [
      'Some villagers keep hours. The watch appears only after dark, and their work is night work.',
      'If a marker is missing, the person is off duty. Come back later.',
    ],
  },
  {
    id: 'npc:plains-waystone-keeper',
    trigger: { kind: 'npc', npcId: 'plains-waystone-keeper' },
    title: 'Sella',
    body: [
      'Sella keeps the waystone and points travellers toward the roads they need.',
      'Track a quest in the journal with J and the HUD compass points at the next giver, even across areas.',
    ],
  },
  {
    id: 'tree:first',
    trigger: { kind: 'tree' },
    title: 'Choppable trees',
    body: [
      "Select the Woodcutter's Axe in the hotbar, stand by a trunk, and press E. Three good swings fell the tree.",
      'Wood logs sell to Hollis and feed planks, sticks and the forge. Replant stumps with a sapling to keep the loop going.',
      'Felled trees stay stumps until you replant them, and they persist across reloads.',
    ],
  },
]

const SCRIPTED_NPC_IDS = new Set(
  SCRIPTED_TIPS.filter((tip) => tip.trigger.kind === 'npc').map((tip) =>
    tip.trigger.kind === 'npc' ? tip.trigger.npcId : '',
  ),
)

const FALLBACK_NPC_TIPS: readonly OnboardingTip[] = NPCS.filter(
  (npc) => !SCRIPTED_NPC_IDS.has(npc.id),
).map((npc) => ({
  id: `npc:${npc.id}`,
  trigger: { kind: 'npc', npcId: npc.id },
  title: npc.name,
  body: [
    `Walk within reach and press E to talk to ${npc.name}.`,
    'Press J to review the quests available to your class.',
  ],
}))

export const ONBOARDING_TIPS: readonly OnboardingTip[] = [
  ...SCRIPTED_TIPS,
  ...FALLBACK_NPC_TIPS,
]

export function getOnboardingTipById(id: string): OnboardingTip | undefined {
  return ONBOARDING_TIPS.find((tip) => tip.id === id)
}
