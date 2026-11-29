import { describe, expect, it } from 'vitest'
import { createEmptyInventory } from '../inventory/logic'
import { questRewardStatus } from './rewardStatus'

const nameFor = (itemId: string) => `<${itemId}>`

describe('questRewardStatus', () => {
  it('is ready when the whole payout fits', () => {
    const state = createEmptyInventory()
    expect(questRewardStatus(state, [{ itemId: 'heath-herb', quantity: 3 }], nameFor)).toEqual({
      kind: 'ready',
      shortfalls: [],
      reason: 'Rewards fit',
    })
  })

  it('is ready when a quest has no item rewards', () => {
    expect(questRewardStatus(createEmptyInventory(), [], nameFor).reason).toBe('No item rewards')
  })

  it('names every item that will not fit', () => {
    const state = {
      ...createEmptyInventory(),
      hotbar: [{ itemId: 'torch', quantity: 1 }],
      slots: [{ itemId: 'torch', quantity: 1 }],
    }
    const status = questRewardStatus(
      state,
      [
        { itemId: 'steel-ingot', quantity: 2 },
        { itemId: 'heath-herb', quantity: 5 },
      ],
      nameFor,
    )

    expect(status.kind).toBe('full')
    expect(status.shortfalls).toEqual([
      { itemId: 'steel-ingot', quantity: 2 },
      { itemId: 'heath-herb', quantity: 5 },
    ])
    expect(status.reason).toBe('Need room for 2 <steel-ingot>, 5 <heath-herb>')
  })
})
