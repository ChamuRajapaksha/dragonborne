import { describe, expect, it } from 'vitest'
import { buildQuestLog, type QuestLogEntry } from '../../story'
import { buildJournalView } from './journalView'

function cardFor(
  view: ReturnType<typeof buildJournalView>,
  id: string,
) {
  for (const section of view.sections) {
    const found = section.cards.find((card) => card.id === id)
    if (found) return found
  }
  return undefined
}

describe('buildJournalView', () => {
  it('groups non-empty sections in status order and counts them', () => {
    const log = buildQuestLog('warrior', {}, ['road-to-emberhold'])
    const view = buildJournalView(log, null)

    expect(view.sections.map((section) => section.status)).toEqual([
      'available',
      'locked',
      'completed',
    ])
    expect(view.sections.map((section) => section.title)).toEqual([
      'Available',
      'Locked',
      'Completed',
    ])
    expect(view.sections.every((section) => section.count === section.cards.length)).toBe(true)
    expect(view.summary).toEqual({ available: 4, locked: 4, completed: 1 })
  })

  it('omits sections that have no quests', () => {
    const log = buildQuestLog('warrior', {}, [])
    const availableOnly = log.filter((entry) => entry.status === 'available')
    const view = buildJournalView(availableOnly, null)

    expect(view.sections.map((section) => section.status)).toEqual(['available'])
    expect(view.summary).toEqual({ available: 5, locked: 0, completed: 0 })
  })

  it('describes a card with its title, giver, status, and description', () => {
    const view = buildJournalView(buildQuestLog('warrior', {}, []), null)
    const card = cardFor(view, 'the-midnight-fair')

    expect(card).toMatchObject({
      title: expect.any(String),
      giver: expect.any(String),
      status: 'available',
      statusLabel: 'Available',
      description: expect.any(String),
      trackable: true,
    })
  })

  it('builds XP, item, and reputation reward chips', () => {
    const view = buildJournalView(buildQuestLog('warrior', {}, []), null)
    const card = cardFor(view, 'road-to-emberhold')

    expect(card?.rewards).toEqual([
      { kind: 'xp', label: '100 XP' },
      { kind: 'item', label: 'Worn Dagger' },
      { kind: 'item', label: 'Heath Herb \u00d73' },
      { kind: 'reputation', label: 'Emberhold +5' },
    ])
  })

  it('lists unmet stat requirements on locked cards only', () => {
    const view = buildJournalView(buildQuestLog('warrior', {}, []), null)
    const guard = cardFor(view, 'guard-the-bridge')
    const ready = cardFor(view, 'the-midnight-fair')

    expect(guard?.status).toBe('locked')
    expect(guard?.requirements).toEqual(['Requires strength 4+ (0)'])
    expect(ready?.requirements).toEqual([])
  })

  it('lists unmet reputation requirements on locked cards', () => {
    const gated: QuestLogEntry = {
      quest: {
        id: 'faction-gated',
        title: 'A Faction Errand',
        description: 'Only friends of Emberhold are trusted with this.',
        availableToClasses: ['warrior'],
        npcId: 'forest-guide',
        requiresReputation: [{ factionId: 'emberhold', min: 20 }],
      },
      status: 'locked',
      npcName: 'Forest Guide',
      unmetStats: [],
      unmetReputation: [{ factionId: 'emberhold', required: 20, current: 5 }],
    }

    const view = buildJournalView([gated], null)
    expect(cardFor(view, 'faction-gated')?.requirements).toEqual([
      'Requires Emberhold 20+ (5)',
    ])
  })

  it('marks the tracked quest and resolves its id', () => {
    const view = buildJournalView(buildQuestLog('warrior', {}, []), 'the-midnight-fair')
    const card = cardFor(view, 'the-midnight-fair')

    expect(view.trackedId).toBe('the-midnight-fair')
    expect(card?.tracked).toBe(true)
    expect(card?.trackLabel).toBe('Untrack')
  })

  it('drops a tracked id that points at a completed quest', () => {
    const view = buildJournalView(
      buildQuestLog('warrior', {}, ['road-to-emberhold']),
      'road-to-emberhold',
    )
    const card = cardFor(view, 'road-to-emberhold')

    expect(view.trackedId).toBeNull()
    expect(card?.tracked).toBe(false)
    expect(card?.trackable).toBe(false)
    expect(card?.trackLabel).toBe('Track')
  })

  it('carries an escort status onto the card when present', () => {
    const entry: QuestLogEntry = {
      quest: {
        id: 'escort-quest',
        title: 'See Them Home',
        description: 'Walk the road with a friend.',
        availableToClasses: ['warrior'],
        npcId: 'forest-guide',
      },
      status: 'available',
      npcName: 'Forest Guide',
      unmetStats: [],
      unmetReputation: [],
      escortStatus: 'Next stop: The Gate (1/3)',
    }

    const view = buildJournalView([entry], null)
    expect(cardFor(view, 'escort-quest')?.escortStatus).toBe('Next stop: The Gate (1/3)')
  })
})
