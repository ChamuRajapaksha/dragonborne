import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const STORAGE_KEY = 'dragonborne.onboarding'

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

let memory: MemoryStorage

async function loadStore() {
  vi.resetModules()
  return import('./store')
}

beforeEach(() => {
  memory = new MemoryStorage()
  vi.stubGlobal('localStorage', memory)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('onboarding store', () => {
  it('hydrates from an empty save without writing back', async () => {
    const store = await loadStore()
    store.hydrateOnboarding()
    expect(store.getSeenTipIds()).toEqual([])
    expect(memory.has(STORAGE_KEY)).toBe(false)
  })

  it('hydrates saved ids and answers hasSeenTip', async () => {
    memory.setItem(STORAGE_KEY, JSON.stringify({ version: 1, seen: ['area:forest'] }))
    const store = await loadStore()
    store.hydrateOnboarding()
    expect(store.getSeenTipIds()).toEqual(['area:forest'])
    expect(store.hasSeenTip('area:forest')).toBe(true)
    expect(store.hasSeenTip('tree:first')).toBe(false)
  })

  it('claims a tip once, persists it, and notifies', async () => {
    const store = await loadStore()
    store.hydrateOnboarding()
    const notified: string[][] = []
    store.subscribeOnboarding((ids) => notified.push([...ids]))

    const tip = store.claimTip({ kind: 'area', areaId: 'forest' })
    expect(tip?.id).toBe('area:forest')
    expect(store.hasSeenTip('area:forest')).toBe(true)
    expect(notified).toEqual([['area:forest']])
    expect(JSON.parse(memory.getItem(STORAGE_KEY)!).seen).toEqual(['area:forest'])

    expect(store.claimTip({ kind: 'area', areaId: 'forest' })).toBeNull()
    expect(notified).toHaveLength(1)
  })

  it('claims npc and tree tips', async () => {
    const store = await loadStore()
    store.hydrateOnboarding()

    expect(store.claimTip({ kind: 'npc', npcId: 'forest-guide' })?.id).toBe(
      'npc:forest-guide',
    )
    expect(store.claimTip({ kind: 'tree', areaId: 'forest' })?.id).toBe('tree:first')
  })

  it('returns null for an unknown trigger without touching the save', async () => {
    const store = await loadStore()
    store.hydrateOnboarding()

    expect(store.claimTip({ kind: 'npc', npcId: 'nobody' })).toBeNull()
    expect(store.claimTip({ kind: 'area', areaId: 'moon' })).toBeNull()
    expect(memory.has(STORAGE_KEY)).toBe(false)
  })

  it('resets seen tips and clears the save', async () => {
    const store = await loadStore()
    store.hydrateOnboarding()
    store.claimTip({ kind: 'area', areaId: 'forest' })

    let notifications = 0
    store.subscribeOnboarding(() => {
      notifications += 1
    })
    store.resetOnboarding()

    expect(store.getSeenTipIds()).toEqual([])
    expect(store.hasSeenTip('area:forest')).toBe(false)
    expect(memory.has(STORAGE_KEY)).toBe(false)
    expect(notifications).toBe(1)
  })

  it('stops notifying after unsubscribe', async () => {
    const store = await loadStore()
    store.hydrateOnboarding()
    const seen: number[] = []
    const unsubscribe = store.subscribeOnboarding((ids) => seen.push(ids.length))

    unsubscribe()
    store.claimTip({ kind: 'area', areaId: 'forest' })
    expect(seen).toEqual([])
  })
})
