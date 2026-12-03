import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CRAFTING_STORAGE_KEY,
  clearCrafting,
  loadCrafting,
  saveCrafting,
} from './historyStorage'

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

  setRaw(key: string, value: string): void {
    this.store.set(key, value)
  }

  has(key: string): boolean {
    return this.store.has(key)
  }
}

let memory: MemoryStorage

beforeEach(() => {
  memory = new MemoryStorage()
  vi.stubGlobal('localStorage', memory)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('crafting history storage', () => {
  it('reads a missing save as null', () => {
    expect(loadCrafting()).toBeNull()
  })

  it('round-trips a versioned save', () => {
    saveCrafting({ version: 1, counts: { 'oak-planks': 4, 'wood-stick': 2 } })
    expect(loadCrafting()).toEqual({
      version: 1,
      counts: { 'oak-planks': 4, 'wood-stick': 2 },
    })
    expect(JSON.parse(memory.getItem(CRAFTING_STORAGE_KEY) ?? '{}')).toEqual({
      version: 1,
      counts: { 'oak-planks': 4, 'wood-stick': 2 },
    })
  })

  it('rejects malformed, future-version and non-record saves', () => {
    memory.setRaw(CRAFTING_STORAGE_KEY, '{not json')
    expect(loadCrafting()).toBeNull()

    memory.setRaw(CRAFTING_STORAGE_KEY, JSON.stringify({ version: 2, counts: {} }))
    expect(loadCrafting()).toBeNull()

    memory.setRaw(CRAFTING_STORAGE_KEY, JSON.stringify({ version: 1, counts: [] }))
    expect(loadCrafting()).toBeNull()
  })

  it('keeps only non-negative finite integer counts', () => {
    memory.setRaw(
      CRAFTING_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        counts: { planks: 5.8, sticks: 'x', torches: Number.NaN, bad: -2, zero: 0 },
      }),
    )
    expect(loadCrafting()).toEqual({
      version: 1,
      counts: { planks: 5, zero: 0 },
    })
  })

  it('clears the save', () => {
    saveCrafting({ version: 1, counts: { 'oak-planks': 1 } })
    clearCrafting()
    expect(memory.has(CRAFTING_STORAGE_KEY)).toBe(false)
    expect(loadCrafting()).toBeNull()
  })
})
