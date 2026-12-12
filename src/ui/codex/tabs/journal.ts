import {
  escortStatusLine,
  getActiveEscort,
  getEscortDefinition,
  subscribeEscorts,
} from '../../../escort'
import { getAllReputation, subscribeReputation } from '../../../factions'
import { getInventory, subscribeInventory } from '../../../inventory'
import {
  characterStats,
  getLevel,
  subscribeProgression,
} from '../../../progression'
import { getClassById } from '../../../character'
import {
  buildQuestLog,
  getCompletedQuestIds,
  getTrackedQuestId,
  resolveTrackedQuest,
  setTrackedQuestId,
  toggleTrackedQuest,
  type QuestLogEntry,
  type QuestLogStatus,
} from '../../../story'
import { button, chip, emptyState, escapeHtml, sectionHead } from '../../chrome'
import type { ChipTone } from '../../chrome'
import { buildJournalView, type JournalQuestCard, type JournalRewardKind } from '../journalView'
import type { CodexContext, CodexTabHandle } from '../types'

const STATUS_TONES: Record<QuestLogStatus, ChipTone> = {
  available: 'teal',
  locked: 'rust',
  completed: 'muted',
}

const REWARD_TONES: Record<JournalRewardKind, ChipTone> = {
  xp: 'gold',
  item: 'default',
  reputation: 'teal',
}

function buildEntries(context: CodexContext): QuestLogEntry[] {
  const character = context.character
  const stats = characterStats(character, getInventory(), getLevel())
  const activeEscort = getActiveEscort()

  return buildQuestLog(
    character.classId,
    stats,
    getCompletedQuestIds(),
    getAllReputation(),
  ).map((entry) => {
    if (!entry.quest.escortId) return entry
    const definition = getEscortDefinition(entry.quest.escortId)
    if (!definition || activeEscort?.escortId !== definition.id) return entry
    return { ...entry, escortStatus: escortStatusLine(activeEscort, definition) }
  })
}

function cardMarkup(card: JournalQuestCard): string {
  const rewards = card.rewards
    .map((reward) => chip({ label: reward.label, tone: REWARD_TONES[reward.kind] }))
    .join('')
  const requirements = card.requirements
    .map((line) => `<p class="db-journal-requirement">${escapeHtml(line)}</p>`)
    .join('')
  const track = card.trackable
    ? button({
        label: card.trackLabel,
        size: 'sm',
        variant: card.tracked ? 'gold' : 'quiet',
        attrs: { 'data-track': card.id },
      })
    : ''

  return `
    <article class="db-journal-card db-journal-card--${card.status}${card.tracked ? ' is-tracked' : ''}">
      <div class="db-journal-card-head">
        <h3 class="db-journal-card-title">${escapeHtml(card.title)}</h3>
        <div class="db-journal-card-actions">
          ${chip({ label: card.statusLabel, tone: STATUS_TONES[card.status] })}
          ${track}
        </div>
      </div>
      <p class="db-journal-giver">Offered by ${escapeHtml(card.giver)}</p>
      <p class="db-journal-desc">${escapeHtml(card.description)}</p>
      ${card.escortStatus ? `<p class="db-journal-escort">${escapeHtml(card.escortStatus)}</p>` : ''}
      ${requirements}
      ${rewards ? `<div class="db-journal-rewards">${rewards}</div>` : ''}
    </article>
  `
}

export function mountJournalTab(root: HTMLElement, context: CodexContext): CodexTabHandle {
  let lastKey = ''

  const render = (force = false): void => {
    const entries = buildEntries(context)
    const view = buildJournalView(entries, getTrackedQuestId())
    const key = JSON.stringify(view)
    if (!force && key === lastKey) return
    lastKey = key

    const className = getClassById(context.character.classId)?.name ?? 'Hero'
    const body = view.sections.length
      ? view.sections
          .map(
            (section) => `
              <section class="db-journal-section">
                ${sectionHead({ title: section.title, count: section.count })}
                <div class="db-journal-list">${section.cards.map(cardMarkup).join('')}</div>
              </section>`,
          )
          .join('')
      : emptyState({ message: 'No quests are recorded for this class yet.', icon: 'journal' })

    root.innerHTML = `
      <div class="db-journal-pane">
        <p class="db-journal-kicker">${escapeHtml(className)} journal</p>
        <p class="db-journal-summary">${view.summary.available} available &middot; ${
          view.summary.locked
        } locked &middot; ${view.summary.completed} completed</p>
        <div class="db-journal-body">${body}</div>
      </div>
    `
  }

  const onClick = (event: Event): void => {
    const track = (event.target as Element | null)?.closest('[data-track]')
    const questId = track?.getAttribute('data-track')
    if (!questId) return
    const entries = buildEntries(context)
    const trackedId = resolveTrackedQuest(entries, getTrackedQuestId())?.quest.id ?? null
    setTrackedQuestId(toggleTrackedQuest(trackedId, questId))
    render(true)
  }

  root.addEventListener('click', onClick)
  render(true)

  const unsubInventory = subscribeInventory(() => render())
  const unsubProgression = subscribeProgression(() => render())
  const unsubReputation = subscribeReputation(() => render())
  const unsubEscorts = subscribeEscorts(() => render())

  return {
    destroy() {
      unsubInventory()
      unsubProgression()
      unsubReputation()
      unsubEscorts()
      root.removeEventListener('click', onClick)
      root.innerHTML = ''
    },
  }
}
