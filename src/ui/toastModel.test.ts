import { describe, expect, it } from 'vitest'
import { TOAST_TONES, toastView } from './toastModel'
import type { ToastTone } from './toastModel'

describe('TOAST_TONES', () => {
  it('lists unique tones', () => {
    expect(TOAST_TONES.length).toBeGreaterThan(0)
    expect(new Set(TOAST_TONES).size).toBe(TOAST_TONES.length)
  })
})

describe('toastView', () => {
  it('defaults to a neutral tone', () => {
    expect(toastView('Saved')).toEqual({
      text: 'Saved',
      tone: 'neutral',
      icon: 'info',
      className: 'toast toast--neutral',
    })
  })

  it('maps each tone to its own icon and class', () => {
    const cases: Array<[ToastTone, string]> = [
      ['info', 'info'],
      ['success', 'check'],
      ['warning', 'warning'],
      ['gold', 'gold'],
    ]
    for (const [tone, icon] of cases) {
      const view = toastView('Message', tone)
      expect(view.tone).toBe(tone)
      expect(view.icon).toBe(icon)
      expect(view.className).toBe(`toast toast--${tone}`)
    }
  })

  it('preserves the message text verbatim', () => {
    const text = 'You mined <iron> ore & gained 5 XP'
    expect(toastView(text).text).toBe(text)
  })

  it('falls back to neutral for an unknown tone', () => {
    expect(toastView('Huh', 'bogus' as ToastTone)).toMatchObject({
      tone: 'neutral',
      icon: 'info',
      className: 'toast toast--neutral',
    })
  })
})
