import type { InventoryState } from '../inventory/types'
import type { ItemReward } from './quests'
import type { QuestRewardShortfall } from './rewardCapacity'
import { questRewardShortfalls } from './rewardCapacity'

export type QuestRewardStatusKind = 'ready' | 'full'

export interface QuestRewardStatus {
  kind: QuestRewardStatusKind
  shortfalls: QuestRewardShortfall[]
  reason: string
}

export function questRewardStatus(
  state: InventoryState,
  rewards: readonly ItemReward[],
  nameFor: (itemId: string) => string,
): QuestRewardStatus {
  const shortfalls = questRewardShortfalls(state, rewards)
  if (shortfalls.length === 0) {
    return {
      kind: 'ready',
      shortfalls: [],
      reason: rewards.length > 0 ? 'Rewards fit' : 'No item rewards',
    }
  }

  return {
    kind: 'full',
    shortfalls,
    reason: `Need room for ${shortfalls
      .map((line) => `${line.quantity} ${nameFor(line.itemId)}`)
      .join(', ')}`,
  }
}
