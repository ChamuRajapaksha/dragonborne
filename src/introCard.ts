import type { AreaIntro } from './world/areas'
import { pushModal } from './ui/modal'
import { escapeHtml } from './ui/chrome'

const INTRO_CARD_ID = 'intro-card'

let releaseModal: (() => void) | null = null
let finishActive: (() => void) | null = null

/** Removes the card and runs its dismiss callback exactly once. */
export function closeIntroCard(): void {
  const hadCard = document.getElementById(INTRO_CARD_ID) !== null
  document.getElementById(INTRO_CARD_ID)?.remove()
  releaseModal?.()
  releaseModal = null

  const finish = finishActive
  finishActive = null
  if (hadCard) finish?.()
}

export function showIntroCard(intro: AreaIntro, onDismiss: () => void): void {
  closeIntroCard()

  const overlay = document.createElement('div')
  overlay.id = INTRO_CARD_ID
  overlay.className = 'db-intro-card'
  overlay.innerHTML = `
    <div class="db-intro-panel db-panel">
      <p class="db-intro-kicker">Chapter</p>
      <h2 class="db-intro-title">${escapeHtml(intro.title)}</h2>
      <div class="db-intro-body">
        ${intro.body.map((line) => `<p>${escapeHtml(line)}</p>`).join('')}
      </div>
      <div class="db-intro-actions">
        <button id="intro-dismiss" type="button" class="db-button db-button--primary">Continue</button>
      </div>
    </div>
  `
  document.body.appendChild(overlay)

  finishActive = onDismiss
  overlay.querySelector('#intro-dismiss')!.addEventListener('click', () => {
    closeIntroCard()
  })

  releaseModal = pushModal(overlay, {
    onClose: closeIntroCard,
    ariaLabel: intro.title,
  })
}
