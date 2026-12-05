import type { AreaIntro } from './world/areas'
import { pushModal } from './ui/modal'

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
  overlay.innerHTML = `
    <div class="intro-panel">
      <h2>${intro.title}</h2>
      <div class="intro-body">
        ${intro.body.map((line) => `<p>${line}</p>`).join('')}
      </div>
      <button id="intro-dismiss">Continue</button>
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
