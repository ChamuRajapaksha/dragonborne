/**
 * Toast presentation model.
 *
 * Gameplay code calls `showToast('...')` with a message; the renderer uses this
 * model to pick a matching icon and semantic class so a reward, a failure, and a
 * level-up do not all look the same. Kept pure so it can be unit tested without
 * touching the DOM.
 */

import type { IconId } from './icons'

export type ToastTone = 'neutral' | 'info' | 'success' | 'warning' | 'gold'

export const TOAST_TONES: readonly ToastTone[] = [
  'neutral',
  'info',
  'success',
  'warning',
  'gold',
]

export interface ToastView {
  text: string
  tone: ToastTone
  icon: IconId
  className: string
}

const TONE_ICONS: Record<ToastTone, IconId> = {
  neutral: 'info',
  info: 'info',
  success: 'check',
  warning: 'warning',
  gold: 'gold',
}

function isToastTone(value: unknown): value is ToastTone {
  return typeof value === 'string' && (TOAST_TONES as readonly string[]).includes(value)
}

/**
 * Builds the icon and class for a toast message. An unknown tone falls back to
 * `neutral` so a caller can never produce a toast without styling.
 */
export function toastView(text: string, tone: ToastTone = 'neutral'): ToastView {
  const resolved = isToastTone(tone) ? tone : 'neutral'
  return {
    text,
    tone: resolved,
    icon: TONE_ICONS[resolved],
    className: `toast toast--${resolved}`,
  }
}
