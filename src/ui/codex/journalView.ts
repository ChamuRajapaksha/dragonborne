/**
 * Pure Journal tab view model.
 *
 * Turns the live quest log into the sections, cards, reward chips, and requirement
 * lines the codex Journal tab paints. Grouping, counts, and requirement wording all
 * come from the pure `story` helpers, so this module only reshapes data and resolves
 * item/faction names for display. It never reads or writes the tracked-quest store;
 * callers pass the tracked id in and act on the resolved id it returns.
 */

import {
  canTrackQuest,
  formatUnmetStats,
  groupQuestLog,
  questLogSummary,
  type Quest,
  type QuestLogEntry,
  type QuestLogStatus,
} from '../../story'
import { formatUnmetReputation, getFactionById } from '../../factions'
import { getItemById } from '../../inventory'

export type JournalRewardKind = 'xp' | 'item' | 'reputation'

export interface JournalRewardChip {
  kind: JournalRewardKind
  label: string
}

export interface JournalQuestCard {
  id: string
  title: string
  giver: string
  status: QuestLogStatus
  statusLabel: string
  description: string
  tracked: boolean
  trackable: boolean
  /** Button text: `Untrack` when this card is pinned, otherwise `Track`. */
  trackLabel: string
  rewards: JournalRewardChip[]
  requirements: string[]
  escortStatus: string | null
}

export interface JournalSectionView {
  status: QuestLogStatus
  title: string
  count: number
  cards: JournalQuestCard[]
}

export interface JournalView {
  sections: JournalSectionView[]
  summary: Record<QuestLogStatus, number>
  /** The tracked id when it still points at a trackable quest, otherwise null. */
  trackedId: string | null
}

const STATUS_LABELS: Record<QuestLogStatus, string> = {
  available: 'Available',
  locked: 'Locked',
  completed: 'Completed',
}

function rewardChips(quest: Quest): JournalRewardChip[] {
  const chips: JournalRewardChip[] = []

  if (quest.xp && quest.xp > 0) chips.push({ kind: 'xp', label: `${quest.xp} XP` })

  for (const reward of quest.rewards ?? []) {
    const name = getItemById(reward.itemId)?.name ?? reward.itemId
    const quantity = reward.quantity ?? 1
    chips.push({ kind: 'item', label: quantity > 1 ? `${name} \u00d7${quantity}` : name })
  }

  for (const reward of quest.reputation ?? []) {
    const name = getFactionById(reward.factionId)?.name ?? reward.factionId
    const sign = reward.delta >= 0 ? '+' : ''
    chips.push({ kind: 'reputation', label: `${name} ${sign}${reward.delta}` })
  }

  return chips
}

function requirements(entry: QuestLogEntry): string[] {
  if (entry.status !== 'locked') return []

  const lines: string[] = []
  if (entry.unmetStats.length > 0) {
    lines.push(`Requires ${formatUnmetStats(entry.unmetStats)}`)
  }
  if (entry.unmetReputation.length > 0) {
    lines.push(`Requires ${formatUnmetReputation(entry.unmetReputation)}`)
  }
  return lines
}

function card(entry: QuestLogEntry, trackedId: string | null): JournalQuestCard {
  const trackable = canTrackQuest(entry)
  const tracked = trackable && entry.quest.id === trackedId

  return {
    id: entry.quest.id,
    title: entry.quest.title,
    giver: entry.npcName,
    status: entry.status,
    statusLabel: STATUS_LABELS[entry.status],
    description: entry.quest.description,
    tracked,
    trackable,
    trackLabel: tracked ? 'Untrack' : 'Track',
    rewards: rewardChips(entry.quest),
    requirements: requirements(entry),
    escortStatus: entry.escortStatus ?? null,
  }
}

export function buildJournalView(
  entries: readonly QuestLogEntry[],
  trackedId: string | null,
): JournalView {
  const resolvedTrackedId =
    trackedId && entries.some((entry) => entry.quest.id === trackedId && canTrackQuest(entry))
      ? trackedId
      : null

  const sections = groupQuestLog(entries)
    .filter((section) => section.entries.length > 0)
    .map((section) => ({
      status: section.status,
      title: section.title,
      count: section.entries.length,
      cards: section.entries.map((entry) => card(entry, resolvedTrackedId)),
    }))

  return {
    sections,
    summary: questLogSummary(entries),
    trackedId: resolvedTrackedId,
  }
}
