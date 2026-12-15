import type { OnboardingTip } from './onboarding'

const HINT_ID = 'onboarding-hint'
const HINT_LIFETIME_MS = 11000

let finishActive: (() => void) | null = null

export function isOnboardingHintOpen(): boolean {
  return document.getElementById(HINT_ID) !== null
}

export function closeOnboardingHint(): void {
  finishActive?.()
}

/**
 * Shows a non-blocking first-time tip in the bottom-left corner. It never pauses
 * movement, and dismisses itself after a few seconds or when closed. The timer and
 * button are bound to the node they created, so an older tip can never remove a
 * newer one, and `onClose` fires exactly once.
 */
export function showOnboardingHint(tip: OnboardingTip, onClose?: () => void): void {
  closeOnboardingHint()

  const layer = document.createElement('div')
  layer.id = HINT_ID
  layer.className = 'db-hint-layer'
  layer.setAttribute('role', 'status')
  layer.setAttribute('aria-live', 'polite')

  const card = document.createElement('div')
  card.className = 'db-hint-card'

  const label = document.createElement('div')
  label.className = 'db-hint-label'
  label.textContent = 'Field note'

  const title = document.createElement('h3')
  title.className = 'db-hint-title'
  title.textContent = tip.title

  const body = document.createElement('div')
  body.className = 'db-hint-body'
  for (const line of tip.body) {
    const paragraph = document.createElement('p')
    paragraph.textContent = line
    body.appendChild(paragraph)
  }

  const close = document.createElement('button')
  close.id = 'onboarding-dismiss'
  close.className = 'db-hint-close'
  close.type = 'button'
  close.textContent = '\u00d7'
  close.setAttribute('aria-label', 'Dismiss tutorial')

  card.append(label, title, body, close)
  layer.appendChild(card)
  document.body.appendChild(layer)

  let finished = false
  let timer = 0

  const finish = (): void => {
    if (finished) return
    finished = true
    window.clearTimeout(timer)
    layer.remove()
    if (finishActive === finish) finishActive = null
    onClose?.()
  }

  finishActive = finish
  close.addEventListener('click', finish)
  timer = window.setTimeout(finish, HINT_LIFETIME_MS)
}
