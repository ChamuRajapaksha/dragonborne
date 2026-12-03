import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const STORAGE_KEY = 'dragonborne.crafting'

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

async function loadStore() {
  vi.resetModules()
  return import('./historyStore')
}

beforeEach(() => {
  memory = new MemoryStorage()
  vi.stubGlobal('localStorage', memory)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('crafting history store', () => {
  it('hydrates from an empty save without writing back', async () => {
    const store = await loadStore()
    expect(store.hydrateCrafting()).toEqual({ version: 1, counts: {} })
    expect(store.getCraftCount('oak-planks')).toBe(0)
    expect(memory.has(STORAGE_KEY)).toBe(false)
  })

  it('hydrates saved counts and notifies subscribers', async () => {
    memory.setRaw(
      STORAGE_KEY,
      JSON.stringify({ version: 1, counts: { 'oak-planks': 3, 'wood-stick': 1 } }),
    )
    const store = await loadStore()
    const seen: number[] = []
    store.subscribeCrafting((state) => seen.push(state.counts['oak-planks'] ?? 0))

    store.hydrateCrafting()
    expect(store.getCraftCount('oak-planks')).toBe(3)
    expect(seen).toEqual([3])
  })

  it('returns snapshots that cannot mutate the store', async () => {
    const store = await loadStore()
    store.hydrateCrafting()
    const snapshot = store.getCraftingState()
    snapshot.counts['oak-planks'] = 99
    expect(store.getCraftCount('oak-planks')).toBe(0)
  })

  it('records first crafts, persists them, and notifies', async () => {
    const store = await loadStore()
    store.hydrateCrafting()
    const seen: number[] = []
    const unsubscribe = store.subscribeCrafting((state) =>
      seen.push(state.counts['oak-planks'] ?? 0),
    )

    expect(store.recordCraft('oak-planks', 2)).toBe(true)
    expect(store.getCraftCount('oak-planks')).toBe(2)
    expect(store.recordCraft('oak-planks', 1)).toBe(false)
    expect(store.getCraftCount('oak-planks')).toBe(3)
    expect(seen).toEqual([2, 3])
    expect(JSON.parse(memory.getItem(STORAGE_KEY) ?? '{}')).toMatchObject({
      version: 1,
      counts: { 'oak-planks': 3 },
    })

    unsubscribe()
    store.recordCraft('oak-planks', 1)
    expect(seen).toEqual([2, 3])
  })

  it('skips writes and notifications for empty records', async () => {
    const store = await loadStore()
    store.hydrateCrafting()
    let calls = 0
    store.subscribeCrafting(() => {
      calls += 1
    })

    expect(store.recordCraft('oak-planks', 0)).toBe(false)
    expect(store.recordCraft('oak-planks', -1)).toBe(false)
    expect(store.recordCraft('oak-planks', Number.NaN)).toBe(false)
    expect(calls).toBe(0)
    expect(memory.has(STORAGE_KEY)).toBe(false)
  })

  it('resets counts and clears the save', async () => {
    const store = await loadStore()
    store.hydrateCrafting()
    store.recordCraft('oak-planks', 4)
    let notifications = 0
    store.subscribeCrafting(() => {
      notifications += 1
    })

    store.resetCrafting()
    expect(store.getCraftCount('oak-planks')).toBe(0)
    expect(memory.has(STORAGE_KEY)).toBe(false)
    expect(notifications).toBe(1)
  })
})
