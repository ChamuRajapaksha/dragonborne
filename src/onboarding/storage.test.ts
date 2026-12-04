import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearOnboarding,
  loadSeenTipIds,
  ONBOARDING_STORAGE_KEY,
  saveSeenTipIds,
} from './storage'

class MemoryStorage {
  private store = new Map<string, string>()

  getItem(key: string): string | null {
    return this.store.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value)
  }

  removeItem(key: string): void {
    this.store.delete(key)
  }

  has(key: string): boolean {
    return this.store.has(key)
  }
}

const memory = new MemoryStorage()

beforeEach(() => {
  memory.removeItem(ONBOARDING_STORAGE_KEY)
  vi.stubGlobal('localStorage', memory)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('onboarding storage', () => {
  it('reads a missing save as null', () => {
    expect(loadSeenTipIds()).toBeNull()
  })

  it('round-trips seen ids', () => {
    saveSeenTipIds(['area:forest', 'npc:forest-guide'])
    expect(loadSeenTipIds()).toEqual(['area:forest', 'npc:forest-guide'])
  })

  it('deduplicates ids when saving', () => {
    saveSeenTipIds(['tree:first', 'tree:first', 'area:cave'])
    expect(loadSeenTipIds()).toEqual(['tree:first', 'area:cave'])
  })

  it('drops non-string entries on load', () => {
    localStorage.setItem(
      ONBOARDING_STORAGE_KEY,
      JSON.stringify({ version: 1, seen: ['area:forest', 7, null, ''] }),
    )
    expect(loadSeenTipIds()).toEqual(['area:forest'])
  })

  it('rejects old or future versions', () => {
    for (const version of [0, 2]) {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify({ version, seen: ['x'] }))
      expect(loadSeenTipIds()).toBeNull()
    }
  })

  it('rejects malformed saves', () => {
    for (const raw of ['not json', '[]', '{"version":1}', '{"version":1,"seen":"x"}']) {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, raw)
      expect(loadSeenTipIds()).toBeNull()
    }
  })

  it('clears the save', () => {
    saveSeenTipIds(['area:forest'])
    clearOnboarding()
    expect(memory.has(ONBOARDING_STORAGE_KEY)).toBe(false)
  })
})
