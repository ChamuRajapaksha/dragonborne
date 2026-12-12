import { getAllReputation, subscribeReputation } from '../../../factions'
import { chip, escapeHtml, progressBar, sectionHead } from '../../chrome'
import type { ChipTone } from '../../chrome'
import { buildStandingView, type StandingFactionView, type StandingTone } from '../standingView'
import type { CodexContext, CodexTabHandle } from '../types'

const TONE_CHIPS: Record<StandingTone, ChipTone> = {
  hostile: 'rust',
  neutral: 'muted',
  friendly: 'teal',
}

function cardMarkup(faction: StandingFactionView): string {
  return `
    <article class="db-standing-card db-standing-card--${faction.tone}" data-direction="${faction.barDirection}">
      <div class="db-standing-head">
        <h3 class="db-standing-name">${escapeHtml(faction.name)}</h3>
        ${chip({ label: faction.valueLabel, tone: TONE_CHIPS[faction.tone] })}
      </div>
      ${progressBar({
        ratio: faction.barPercent / 100,
        label: `${faction.name} standing`,
        valueText: faction.valueLabel,
      })}
      <p class="db-standing-desc">${escapeHtml(faction.description)}</p>
      ${faction.priceNote ? `<p class="db-standing-price">Prices: ${escapeHtml(faction.priceNote)}</p>` : ''}
    </article>
  `
}

export function mountStandingTab(root: HTMLElement, _context: CodexContext): CodexTabHandle {
  let lastKey = ''

  const render = (force = false): void => {
    const view = buildStandingView(getAllReputation())
    const key = JSON.stringify(view)
    if (!force && key === lastKey) return
    lastKey = key

    root.innerHTML = `
      <div class="db-standing-pane">
        <p class="db-standing-summary">${escapeHtml(view.summary)}</p>
        ${sectionHead({ title: 'Factions', count: view.factions.length })}
        <div class="db-standing-list">${view.factions.map(cardMarkup).join('')}</div>
      </div>
    `
  }

  render(true)
  const unsubscribe = subscribeReputation(() => render())

  return {
    destroy() {
      unsubscribe()
      root.innerHTML = ''
    },
  }
}
