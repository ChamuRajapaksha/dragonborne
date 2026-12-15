import { icon } from './ui/icons'
import { toastView, type ToastTone } from './ui/toastModel'

const TOAST_ID = 'toast-layer'
const TOAST_LIFETIME_MS = 2200
const MAX_TOASTS = 4

function toastLayer(): HTMLElement {
  const existing = document.getElementById(TOAST_ID)
  if (existing) return existing

  const layer = document.createElement('div')
  layer.id = TOAST_ID
  layer.setAttribute('role', 'status')
  layer.setAttribute('aria-live', 'polite')
  document.body.appendChild(layer)
  return layer
}

/**
 * Shows a short-lived message above the hotbar. Optional tone controls icon and
 * style; an unknown tone falls back to neutral. Each toast removes its own node
 * when its timer fires.
 */
export function showToast(text: string, tone?: ToastTone): void {
  const layer = toastLayer()
  const view = toastView(text, tone)

  const toast = document.createElement('div')
  toast.className = view.className

  const iconEl = document.createElement('span')
  iconEl.className = 'toast-icon'
  iconEl.innerHTML = icon(view.icon)

  const textEl = document.createElement('span')
  textEl.className = 'toast-text'
  textEl.textContent = view.text

  toast.append(iconEl, textEl)
  layer.appendChild(toast)

  while (layer.childElementCount > MAX_TOASTS) {
    layer.firstElementChild?.remove()
  }

  window.setTimeout(() => {
    toast.remove()
    if (layer.childElementCount === 0) layer.remove()
  }, TOAST_LIFETIME_MS)
}