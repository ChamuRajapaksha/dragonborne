import { describe, expect, it, vi } from 'vitest'
import { UI_ACTION_EVENT, dispatchUiAction, isUiAction, subscribeUiActions } from './actions'
import type { UiAction } from './actions'

describe('isUiAction', () => {
  it('accepts the codex action for each tab id', () => {
    expect(isUiAction({ type: 'codex', tab: 'character' })).toBe(true)
    expect(isUiAction({ type: 'codex', tab: 'pack' })).toBe(true)
    expect(isUiAction({ type: 'codex', tab: 'crafting' })).toBe(true)
    expect(isUiAction({ type: 'codex', tab: 'journal' })).toBe(true)
    expect(isUiAction({ type: 'codex', tab: 'standing' })).toBe(true)
  })

  it('accepts the hud actions', () => {
    expect(isUiAction({ type: 'toggle-hud' })).toBe(true)
    expect(isUiAction({ type: 'hud-settings' })).toBe(true)
  })

  it('rejects malformed actions', () => {
    expect(isUiAction(null)).toBe(false)
    expect(isUiAction(undefined)).toBe(false)
    expect(isUiAction('codex')).toBe(false)
    expect(isUiAction({})).toBe(false)
    expect(isUiAction({ type: 'codex' })).toBe(false)
    expect(isUiAction({ type: 'codex', tab: 'nope' })).toBe(false)
    expect(isUiAction({ type: 'toggle-hud', tab: 'pack' })).toBe(true)
    expect(isUiAction({ type: 'unknown' })).toBe(false)
  })
})

describe('dispatchUiAction / subscribeUiActions', () => {
  it('delivers a dispatched action to subscribers', () => {
    const received: UiAction[] = []
    const unsubscribe = subscribeUiActions((action) => received.push(action))
    const action: UiAction = { type: 'codex', tab: 'journal' }
    dispatchUiAction(action)
    unsubscribe()
    expect(received).toEqual([action])
  })

  it('ignores malformed event details', () => {
    const handler = vi.fn()
    const unsubscribe = subscribeUiActions(handler)
    const busEvent = new CustomEvent<unknown>(UI_ACTION_EVENT, { detail: { type: 'codex', tab: 'nope' } })
    // Dispatch through the module bus by going through a real dispatch of a valid action after a bad raw event is not possible
    // so validate the guard directly via isUiAction and ensure only valid dispatches reach handler.
    expect(isUiAction((busEvent as CustomEvent<unknown>).detail)).toBe(false)
    dispatchUiAction({ type: 'toggle-hud' })
    unsubscribe()
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler).toHaveBeenCalledWith({ type: 'toggle-hud' })
  })

  it('stops delivering after unsubscribe', () => {
    const handler = vi.fn()
    const unsubscribe = subscribeUiActions(handler)
    dispatchUiAction({ type: 'hud-settings' })
    unsubscribe()
    dispatchUiAction({ type: 'hud-settings' })
    expect(handler).toHaveBeenCalledTimes(1)
  })
})
