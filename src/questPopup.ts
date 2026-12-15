import {
  getCompletedQuestIds,
  getNpcById,
  getQuestsForNpc,
  meetsQuestRequirements,
  completeQuest,
  isQuestCompleted,
  npcGreeting,
  placeQuestRewards,
  questRewardStatus,
} from './story'
import type { NpcDefinition, Quest, QuestRewardShortfall } from './story'
import {
  canAskEscortToFollow,
  canCompleteEscortQuest,
  canStartEscort,
  escortAlreadyLeadingLine,
  escortStatusLine,
  getActiveEscort,
  getEscortDefinition,
  resetEscorts,
  setActiveEscort,
  startEscort,
} from './escort'
import {
  applyReputation,
  formatReputationAward,
  formatReputationRewards,
  getAllReputation,
  getFactionById,
  isReputationMet,
  reputationAwardChanges,
  unmetReputation,
} from './factions'
import type { ReputationReward } from './factions'
import { getItemById, getInventory, setInventory } from './inventory'
import { getLevel, grantXp } from './progression'
import { showToast } from './toast'
import { pushModal, restoreFocus, snapshotFocus } from './ui/modal'
import { escapeHtml } from './ui/chrome'
import { icon } from './ui/icons'

function rewardStatusFor(quest: Quest) {
  return questRewardStatus(
    getInventory(),
    quest.rewards ?? [],
    (itemId) => getItemById(itemId)?.name ?? itemId,
  )
}

function toastGrantedRewards(granted: readonly QuestRewardShortfall[]): void {
  if (granted.length === 0) return
  const names = granted.map((entry) => getItemById(entry.itemId)?.name ?? entry.itemId)
  showToast(`Received: ${names.join(', ')}`)
}

/** Pays a quest's XP once and returns how many levels the award crossed. */
function grantQuestXp(amount: number): number {
  if (amount <= 0) return 0
  const levelsGained = grantXp(amount)
  showToast(`+${amount} XP`)
  return levelsGained
}

/** Applies a quest's standing changes once and toasts each visible change. */
function grantQuestReputation(rewards: readonly ReputationReward[]): void {
  const before = getAllReputation()
  applyReputation(rewards)
  for (const change of reputationAwardChanges(rewards, before)) {
    showToast(formatReputationAward(change))
  }
}

let releaseModal: (() => void) | null = null

export function closeQuestPopup(): void {
  document.getElementById('quest-popup')?.remove()
  releaseModal?.()
  releaseModal = null
}

export function isQuestPopupOpen(): boolean {
  return document.getElementById('quest-popup') !== null
}

function renderRequirements(
  q: Quest,
  stats: Record<string, number>,
  reputation: Readonly<Record<string, number>>,
): string {
  const unmetStats = Object.entries(q.requiresStats ?? {})
    .filter(([stat, min]) => (stats[stat] ?? 0) < (min ?? 0))
    .map(([stat, min]) => `${stat} ${min}+`)
  const unmetStanding = unmetReputation(q.requiresReputation ?? [], reputation).map(
    (entry) => `${getFactionById(entry.factionId)?.name ?? entry.factionId} ${entry.required}+`,
  )
  const unmet = [...unmetStats, ...unmetStanding]
  if (unmet.length === 0) return ''
  return `<span class="db-chip db-chip--rust">Requires: ${escapeHtml(unmet.join(', '))}</span>`
}

function renderEscortStatus(q: Quest): string {
  if (!q.escortId) return ''
  const definition = getEscortDefinition(q.escortId)
  const active = getActiveEscort()
  if (!definition || active?.escortId !== definition.id) return ''
  const status = escortStatusLine(active, definition)
  return status ? `<p class="db-meta">${escapeHtml(status)}</p>` : ''
}

function renderFollowButton(
  q: Quest,
  unlocked: boolean,
  completed: boolean,
  hasLocation: boolean,
): string {
  if (!q.escortId || !unlocked || completed || !hasLocation) return ''
  if (!canAskEscortToFollow(q.id, q.escortId, getActiveEscort(), getCompletedQuestIds(), unlocked)) {
    return ''
  }
  return `<button type="button" class="db-button db-button--quiet db-button--sm" data-follow="${q.id}">Ask to follow</button>`
}

function renderXpReward(q: Quest): string {
  if (!q.xp) return ''
  return `<span class="db-chip db-chip--gold">XP ${q.xp}</span>`
}

function renderReputationRewards(q: Quest): string {
  if (!q.reputation?.length) return ''
  return `<span class="db-chip db-chip--teal">Standing ${escapeHtml(formatReputationRewards(q.reputation))}</span>`
}

export function showQuestPopup(
  npc: NpcDefinition,
  classId: string,
  stats: Record<string, number>,
  location?: { areaId: string; x: number; y: number },
): void {
  closeQuestPopup()

  const overlay = document.createElement('div')
  overlay.id = 'quest-popup'
  overlay.className = 'db-quest-popup'
  document.body.appendChild(overlay)

  const render = () => {
    const quests = getQuestsForNpc(npc.id, classId)
    const reputation = getAllReputation()

    const focus = snapshotFocus(overlay)
    overlay.innerHTML = `
      <div class="db-quest-panel db-panel">
        <header class="db-quest-giver">
          <span class="db-shop-crest">${icon('crest', { size: 22 })}</span>
          <div class="db-shop-heading">
            <p class="db-quest-giver-role">${escapeHtml(npc.role)}</p>
            <h2 class="db-title db-title--sm">${escapeHtml(npc.name)}</h2>
            <p class="db-quest-greeting">${escapeHtml(npcGreeting(npc, reputation))}</p>
          </div>
        </header>
        <div class="db-quest-heading">
          <p class="db-section-title">Quests</p>
          <p class="db-meta">Choose work that fits your standing and strengths.</p>
        </div>
        ${quests.length === 0
          ? '<p class="db-empty">Nothing here for someone of your class.</p>'
          : `<div class="db-quest-list">${quests
              .map((q) => {
                const unlocked =
                  meetsQuestRequirements(q, stats) &&
                  isReputationMet(q.requiresReputation ?? [], reputation)
                const completed = isQuestCompleted(q.id)
                const lockedClass = !unlocked && !completed ? 'locked' : ''
                const canComplete = canCompleteEscortQuest(
                  q.id,
                  q.escortId,
                  getActiveEscort(),
                  getCompletedQuestIds(),
                )
                const payout = rewardStatusFor(q)
                return `
          <article class="db-quest-card ${completed ? 'completed' : ''} ${lockedClass}">
            <div class="db-quest-card-head">
              <h3 class="db-quest-title">${escapeHtml(q.title)}</h3>
              ${
                completed
                  ? '<span class="db-quest-status db-chip db-chip--ok">Completed</span>'
                  : unlocked
                    ? '<span class="db-quest-status db-chip db-chip--teal">Ready</span>'
                    : '<span class="db-quest-status locked db-chip db-chip--muted">Locked</span>'
              }
            </div>
            <p class="db-quest-desc">${escapeHtml(q.description)}</p>
            ${renderEscortStatus(q)}
            <div class="db-quest-reqs">
              ${renderRequirements(q, stats, reputation)}
              ${renderXpReward(q)}
              ${renderReputationRewards(q)}
            </div>
            ${
              !completed && unlocked && payout.kind === 'full'
                ? `<p class="db-quest-reason">${escapeHtml(payout.reason)}</p>`
                : ''
            }
            <div class="db-quest-actions">
              ${renderFollowButton(q, unlocked, completed, Boolean(location))}
              ${
                completed
                  ? ''
                  : unlocked
                    ? `<button type="button" class="db-button db-button--primary db-button--sm" data-complete="${q.id}" ${canComplete && payout.kind === 'ready' ? '' : 'disabled'}>Complete</button>`
                    : ''
              }
            </div>
          </article>`
              })
              .join('')}</div>`}
        <div class="db-quest-footer">
          <button id="quest-close" type="button" class="db-button">Close</button>
        </div>
      </div>
    `

    overlay
      .querySelectorAll<HTMLButtonElement>('[data-complete]')
      .forEach((button) => {
        button.addEventListener('click', () => {
          const questId = button.dataset.complete!
          const quest = quests.find((entry) => entry.id === questId)
          if (!quest) return
          if (
            !canCompleteEscortQuest(
              questId,
              quest.escortId,
              getActiveEscort(),
              getCompletedQuestIds(),
            )
          ) {
            showToast('Reach the final stop before completing this quest')
            return
          }
          const payout = rewardStatusFor(quest)
          if (payout.kind === 'full') {
            showToast(payout.reason)
            return
          }
          const placement = placeQuestRewards(getInventory(), quest.rewards ?? [])
          const firstCompletion = completeQuest(questId)
          if (firstCompletion) {
            setInventory(placement.state)
            const levelsGained = grantQuestXp(quest.xp ?? 0)
            if (levelsGained > 0) showToast(`Level up! You are now level ${getLevel()}`)
            toastGrantedRewards(placement.granted)
            if (quest.reputation?.length) grantQuestReputation(quest.reputation)
            if (quest.escortId && getActiveEscort()?.escortId === quest.escortId) {
              resetEscorts()
            }
          }
          render()
        })
      })

    overlay.querySelectorAll<HTMLButtonElement>('[data-follow]').forEach((button) => {
      button.addEventListener('click', () => {
        const questId = button.dataset.follow!
        const quest = quests.find((entry) => entry.id === questId)
        const definition = quest?.escortId ? getEscortDefinition(quest.escortId) : null
        if (!quest || !definition || !location) return
        const active = getActiveEscort()
        if (!canStartEscort(definition, active, getCompletedQuestIds())) {
          const current = active ? getEscortDefinition(active.escortId) : null
          const name = current ? getNpcById(current.npcId)?.name ?? current.npcId : 'someone'
          showToast(escortAlreadyLeadingLine(name))
          return
        }
        setActiveEscort(startEscort(definition, location))
        showToast(`${getNpcById(quest.npcId)?.name ?? definition.npcId} is following you`)
        render()
      })
    })

    overlay.querySelector('#quest-close')!.addEventListener('click', () => {
      closeQuestPopup()
    })

    restoreFocus(overlay, focus)
  }

  render()
  releaseModal = pushModal(overlay, {
    onClose: closeQuestPopup,
    ariaLabel: `Quests with ${npc.name}`,
  })
}
