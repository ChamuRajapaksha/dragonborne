import { describe, expect, it } from 'vitest'
import { createEmptyInventory } from '../inventory/logic'
import {
  canGrantQuestRewards,
  placeQuestRewards,
  questRewardShortfalls,
} from './rewardCapacity'

describe('placeQuestRewards', () => {
  it('fills hotbar stacks before the pack when everything fits', () => {
    const state = {
      ...createEmptyInventory(),
      hotbar: [{ itemId: 'steel-ingot', quantity: 1 }],
      slots: [null],
    }
    const rewards = [
      { itemId: 'steel-ingot', quantity: 2 },
      { itemId: 'heath-herb', quantity: 10 },
    ]

    const result = placeQuestRewards(state, rewards)

    expect(result.granted).toEqual([
      { itemId: 'steel-ingot', quantity: 2 },
      { itemId: 'heath-herb', quantity: 10 },
    ])
    expect(result.shortfalls).toEqual([])
    expect(result.state.hotbar[0]).toEqual({ itemId: 'steel-ingot', quantity: 3 })
    expect(result.state.slots[0]).toEqual({ itemId: 'heath-herb', quantity: 10 })
    expect(canGrantQuestRewards(state, rewards)).toBe(true)
  })

  it('reports a shortfall without changing an unrelated full pack', () => {
    const state = {
      ...createEmptyInventory(),
      hotbar: [{ itemId: 'torch', quantity: 1 }],
      slots: [{ itemId: 'torch', quantity: 1 }],
    }
    const rewards = [{ itemId: 'steel-ingot', quantity: 2 }]

    const result = placeQuestRewards(state, rewards)

    expect(result.granted).toEqual([])
    expect(result.shortfalls).toEqual([{ itemId: 'steel-ingot', quantity: 2 }])
    expect(result.state).toEqual(state)
    expect(canGrantQuestRewards(state, rewards)).toBe(false)
  })

  it('counts free slots across rewards instead of per reward', () => {
    const state = {
      ...createEmptyInventory(),
      hotbar: [],
      slots: [{ itemId: 'iron-ore', quantity: 99 }, null],
    }
    const rewards = [
      { itemId: 'heath-herb', quantity: 99 },
      { itemId: 'steel-ingot', quantity: 1 },
    ]

    expect(placeQuestRewards(state, rewards).shortfalls).toEqual([
      { itemId: 'steel-ingot', quantity: 1 },
    ])
    expect(questRewardShortfalls(state, rewards)).toEqual([
      { itemId: 'steel-ingot', quantity: 1 },
    ])
  })

  it('treats an unknown reward item as a shortfall', () => {
    const state = createEmptyInventory()
    const rewards = [{ itemId: 'ghost-item', quantity: 3 }]

    expect(placeQuestRewards(state, rewards).shortfalls).toEqual([
      { itemId: 'ghost-item', quantity: 3 },
    ])
  })

  it('leaves the state untouched for an empty payout', () => {
    const state = createEmptyInventory()
    const result = placeQuestRewards(state, [])

    expect(result.state).toBe(state)
    expect(result.granted).toEqual([])
    expect(result.shortfalls).toEqual([])
  })
})
