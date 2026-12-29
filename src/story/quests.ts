export interface Quest {
  id: string
  title: string
  description: string
  availableToClasses: string[]
  npcId: string
  requiresStats?: Partial<Record<string, number>>
  /** Granted once, on first completion. Pure data - ids resolve via the item catalog. */
  rewards?: readonly ItemReward[]
  /** Standing changes, applied once on first completion. */
  reputation?: readonly { factionId: string; delta: number }[]
  /** Standing gates, checked alongside `requiresStats`. */
  requiresReputation?: readonly { factionId: string; min: number }[]
  /** XP granted once, on first completion. */
  xp?: number
  /** Id of an escort definition in src/escort/definitions.ts. */
  escortId?: string
}

/** One entry of a quest's payout. `quantity` defaults to 1. */
export interface ItemReward {
  itemId: string
  quantity?: number
}

const ALL_CLASSES = ['warrior', 'rogue', 'mage', 'cleric', 'ranger', 'bard']

const questData = [
  {
    id: 'road-to-emberhold',
    xp: 100,

    title: 'The Road to Emberhold',
    description:
      'The Stranger promises a worn dagger if you walk the old track east to Emberhold. Complete the errand to reach level 2, then press I to equip your blade and J to track the class work that follows.',
    availableToClasses: ['warrior'],
    npcId: 'forest-guide',
    rewards: [
      { itemId: 'worn-dagger' },
      { itemId: 'heath-herb', quantity: 3 },
    ],
    reputation: [{ factionId: 'emberhold', delta: 5 }],
  },
  {
    id: 'guard-the-bridge',
    xp: 120,

    title: 'Guard the Eastern Bridge',
    description:
      'A thief has been preying on wagons at the eastern bridge. Garrison the post and keep trade moving until dawn.',
    availableToClasses: ['warrior'],
    npcId: 'village-smith',
    requiresStats: { strength: 4 },
    rewards: [
      { itemId: 'leather-cap' },
      { itemId: 'steel-ingot', quantity: 2 },
    ],
    reputation: [
      { factionId: 'emberhold', delta: 8 },
      { factionId: 'forge', delta: 4 },
    ],
  },
  {
    id: 'smugglers-basin',
    xp: 120,

    title: 'Murky Waters of the Basin',
    description:
      'Smugglers unload under cover of fog at the harbor basin. Slip past the watch and learn where they are bound.',
    availableToClasses: ['rogue'],
    npcId: 'village-smith',
    requiresStats: { agility: 4 },
    rewards: [
      { itemId: 'bog-reed', quantity: 5 },
      { itemId: 'steel-ingot', quantity: 2 },
    ],
    reputation: [
      { factionId: 'traders', delta: 8 },
      { factionId: 'emberhold', delta: -5 },
    ],
  },
  {
    id: 'thornwood-briars',
    xp: 120,

    title: 'Briars of the Thornwood',
    description:
      'The thornwood has crept onto the northern road. Carve a safe route through the briars for the travelling merchants.',
    availableToClasses: ['ranger'],
    npcId: 'village-smith',
    requiresStats: { agility: 4 },
    rewards: [
      { itemId: 'oak-kindling', quantity: 5 },
      { itemId: 'steel-ingot', quantity: 2 },
    ],
    reputation: [
      { factionId: 'wardens', delta: 8 },
      { factionId: 'traders', delta: 3 },
    ],
  },
  {
    id: 'archivists-trove',
    xp: 140,

    title: 'The Archivist\u2019s Trove',
    description:
      'A sealed grimoire waits in a locked wing of the library. Unravel the ward and retrieve it before the dust settles.',
    availableToClasses: ['mage'],
    npcId: 'village-archivist',
    requiresStats: { intellect: 4 },
    rewards: [{ itemId: 'emberglass' }],
    reputation: [{ factionId: 'archive', delta: 8 }],
  },
  {
    id: 'silent-bell',
    xp: 140,

    title: 'Sanctum of the Silent Bell',
    description:
      'The temple bell has not rung in a week, and pilgrims grow restless. Bless the sanctum and restore its toll.',
    availableToClasses: ['cleric'],
    npcId: 'village-archivist',
    requiresStats: { intellect: 4 },
    rewards: [{ itemId: 'flanged-mace' }],
    reputation: [
      { factionId: 'archive', delta: 6 },
      { factionId: 'emberhold', delta: 4 },
    ],
  },
  {
    id: 'bards-contest',
    xp: 100,

    title: 'The Song Contest',
    description:
      'The alehouse hosts a contest of verse, and the prize is a favour from the guildmaster. Out- rhyme every rival in the square.',
    availableToClasses: ['bard'],
    npcId: 'village-host',
    requiresStats: { intellect: 3 },
    rewards: [{ itemId: 'heath-herb', quantity: 5 }],
    reputation: [{ factionId: 'traders', delta: 5 }],
  },
  {
    id: 'the-midnight-fair',
    xp: 150,

    title: 'The Midnight Fair',
    description:
      'The kingdom gathers for the Midnight Fair. Pitch in where you are needed and keep the celebration from unraveling.',
    availableToClasses: ALL_CLASSES,
    npcId: 'village-host',
    rewards: [{ itemId: 'emberglass', quantity: 2 }],
    reputation: [
      { factionId: 'emberhold', delta: 4 },
      { factionId: 'traders', delta: 4 },
    ],
  },
  {
    id: 'watch-at-the-gate',
    xp: 130,
    title: 'Watch at the Gate',
    description:
      'The night watch is one pair of eyes short. Take the gate until dawn, keep a torch lit, and log every shape that moves on the dark road.',
    availableToClasses: ALL_CLASSES,
    npcId: 'night-watch',
    rewards: [{ itemId: 'torch' }],
    reputation: [
      { factionId: 'emberhold', delta: 6 },
      { factionId: 'wardens', delta: 3 },
    ],
  },
  {
    id: 'forge-oath',
    xp: 110,
    title: 'The Forge Oath',
    description:
      'The Deep Forge keeps its best steel for hands that have already proved steady. Swear the oath and Brennan will weigh you out the good ingots.',
    availableToClasses: ALL_CLASSES,
    npcId: 'village-smith',
    requiresReputation: [{ factionId: 'forge', min: 20 }],
    rewards: [{ itemId: 'steel-ingot', quantity: 2 }],
    reputation: [{ factionId: 'forge', delta: 5 }],
  },
  {
    id: 'wardens-patrol',
    xp: 110,
    title: 'Wardens’ Patrol',
    description:
      'The Thornwood Wardens trust you with the north road now. Walk their patrol and bring back a coil of their best rope.',
    availableToClasses: ALL_CLASSES,
    npcId: 'forest-guide',
    requiresReputation: [{ factionId: 'wardens', min: 20 }],
    rewards: [{ itemId: 'coil-rope', quantity: 1 }],
    reputation: [{ factionId: 'wardens', delta: 5 }],
  },
  {
    id: 'archive-request',
    xp: 110,
    title: 'The Archivist’s Request',
    description:
      'Maerwyn has finally trusted you with a sealed request from the lower stacks. Bring back the emberglass and the Archive will remember it.',
    availableToClasses: ALL_CLASSES,
    npcId: 'village-archivist',
    requiresReputation: [{ factionId: 'archive', min: 20 }],
    rewards: [{ itemId: 'emberglass', quantity: 1 }],
    reputation: [{ factionId: 'archive', delta: 5 }],
  },
  {
    id: 'escort-the-archivist',
    xp: 160,
    escortId: 'archivists-escort',
    title: 'Escort the Archivist',
    description:
      'Maerwyn has a folio that must be read under the open sky of the Amber Plains. Walk with her to the crossing and up to the ridge before the light fails.',
    availableToClasses: ['mage', 'cleric', 'bard'],
    npcId: 'village-archivist',
    rewards: [{ itemId: 'emberglass' }],
    reputation: [{ factionId: 'archive', delta: 10 }],
  },
  {
    id: 'road-to-the-plains',
    xp: 120,
    escortId: 'plains-road-escort',
    title: 'Road to the Plains',
    description:
      'Odile has promised the Free Traders a word at the plains waystone. See her safely out of the village gate and across the open road.',
    availableToClasses: ['warrior', 'ranger', 'rogue'],
    npcId: 'village-host',
    rewards: [{ itemId: 'coil-rope' }],
    reputation: [{ factionId: 'traders', delta: 8 }],
  },
  {
    id: 'plains-waystone',
    xp: 90,
    title: 'The Plains Waystone',
    description:
      'Sella keeps the old stones of the crossroads. Hear what she has to say at the waystone and the Archive will mark the visit down.',
    availableToClasses: ALL_CLASSES,
    npcId: 'plains-waystone-keeper',
    reputation: [{ factionId: 'archive', delta: 4 }],
  },
] as const satisfies readonly Quest[]

export const QUESTS: readonly Quest[] = questData

export function getQuestsForClass(classId: string): Quest[] {
  return QUESTS.filter((q) => q.availableToClasses.includes(classId))
}

export function getQuestsForNpc(npcId: string, classId: string): Quest[] {
  return QUESTS.filter(
    (q) => q.npcId === npcId && q.availableToClasses.includes(classId),
  )
}

export function meetsQuestRequirements(
  quest: Quest,
  stats: Record<string, number>,
): boolean {
  if (!quest.requiresStats) return true
  return Object.entries(quest.requiresStats).every(
    ([stat, min]) => (stats[stat] ?? 0) >= (min ?? 0),
  )
}
