import { addItem } from '../inventory/logic'
import type { InventoryState } from '../inventory/types'
import type { ItemReward } from './quests'

export interface QuestRewardShortfall {
  itemId: string
  quantity: number
}

export interface QuestRewardPlacement {
  state: InventoryState
  granted: QuestRewardShortfall[]
  shortfalls: QuestRewardShortfall[]
}

export function placeQuestRewards(
  state: InventoryState,
  rewards: readonly ItemReward[],
): QuestRewardPlacement {
  let next = state
  const granted: QuestRewardShortfall[] = []
  const shortfalls: QuestRewardShortfall[] = []

  for (const reward of rewards) {
    const quantity = reward.quantity ?? 1
    const intoHotbar = addItem(next, reward.itemId, quantity, 'hotbar')
    next = intoHotbar.state
    let added = intoHotbar.added
    let remainder = intoHotbar.remainder

    if (remainder > 0) {
      const intoPack = addItem(next, reward.itemId, remainder, 'slots')
      next = intoPack.state
      added += intoPack.added
      remainder = intoPack.remainder
    }

    if (added > 0) granted.push({ itemId: reward.itemId, quantity: added })
    if (remainder > 0) shortfalls.push({ itemId: reward.itemId, quantity: remainder })
  }

  return { state: next, granted, shortfalls }
}

export function questRewardShortfalls(
  state: InventoryState,
  rewards: readonly ItemReward[],
): QuestRewardShortfall[] {
  return placeQuestRewards(state, rewards).shortfalls
}

export function canGrantQuestRewards(
  state: InventoryState,
  rewards: readonly ItemReward[],
): boolean {
  return questRewardShortfalls(state, rewards).length === 0
}
