import type { Character } from '../../../character/types'
import { CLASSES } from '../../../character/classes'
import { summarizeClass } from '../../../character/classSummary'
import { characterStats, getLevel } from '../../../progression'
import { getInventory } from '../../../inventory'
import { escapeHtml } from '../../chrome'
import type { CodexContext, CodexTabHandle } from '../types'

function statRow(label: string, value: number): string {
  return `<div class="db-stat-row"><span class="db-stat-label">${escapeHtml(label)}</span><span class="db-stat-value">${escapeHtml(String(value))}</span></div>`
}

function renderCharacter(root: HTMLElement, character: Character): void {
  const classDef = CLASSES.find((entry) => entry.id === character.classId)
  const level = getLevel()
  const stats = characterStats(character, getInventory(), level)
  const summary = classDef ? summarizeClass(classDef) : null

  root.innerHTML = `
    <div class="db-character-pane">
      <section class="db-section">
        <h3 class="db-section-title">Hero</h3>
        <p class="db-character-name">${escapeHtml(character.name)}</p>
        <p class="db-character-meta">${escapeHtml(classDef?.name ?? character.classId)} · Level ${level}</p>
        ${summary ? `<p class="db-character-focus">${escapeHtml(summary.focus)}</p>` : ''}
      </section>
      <section class="db-section">
        <h3 class="db-section-title">Stats</h3>
        <div class="db-stat-list">
          ${Object.entries(stats).map(([key, value]) => statRow(key, value)).join('')}
        </div>
      </section>
    </div>
  `
}

export function mountCharacterTab(root: HTMLElement, context: CodexContext): CodexTabHandle {
  renderCharacter(root, context.character)
  return {
    destroy() {
      root.innerHTML = ''
    },
  }
}
