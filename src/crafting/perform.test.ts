import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { InventoryState } from '../inventory'

const CRAFTING_KEY = 'dragonborne.crafting'
const PROGRESSION_KEY = 'dragonborne.progression'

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

async function loadModules() {
  vi.resetModules()
  const [inventory, crafting, progression, perform] = await Promise.all([
    import('../inventory'),
    import('./historyStore'),
    import('../progression'),
    import('./perform'),
  ])
  return { inventory, crafting, progression, perform }
}

function stock(
  inventory: typeof import('../inventory'),
  ...items: { itemId: string; quantity: number }[]
): InventoryState {
  let state = inventory.createEmptyInventory()
  for (const item of items) {
    const hotbar = inventory.addItem(state, item.itemId, item.quantity, 'hotbar')
    const pack = inventory.addItem(hotbar.state, item.itemId, hotbar.remainder, 'slots')
    if (pack.remainder > 0) throw new Error(`could not fit ${item.itemId}`)
    state = pack.state
  }
  return state
}

beforeEach(() => {
  memory = new MemoryStorage()
  vi.stubGlobal('localStorage', memory)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('perform craft', () => {
  it('crafts, records history, and grants first-craft xp once', async () => {
    const { inventory, crafting, progression, perform } = await loadModules()
    inventory.hydrateInventory()
    crafting.hydrateCrafting()
    progression.hydrateProgression()
    inventory.setInventory(stock(inventory, { itemId: 'wood', quantity: 4 }))

    const first = perform.performCraft('oak-planks', 2, ['hand'])
    expect(first).toMatchObject({
      crafted: 2,
      reason: 'ok',
      firstCraft: true,
      xp: 5,
      levelsGained: 0,
    })
    expect(inventory.countItem(inventory.getInventory(), 'oak-planks', 'hotbar')).toBe(8)
    expect(
      inventory.countItem(inventory.getInventory(), 'wood', 'hotbar') +
        inventory.countItem(inventory.getInventory(), 'wood', 'slots'),
    ).toBe(2)
    expect(crafting.getCraftCount('oak-planks')).toBe(2)
    expect(progression.getXp()).toBe(5)
    expect(memory.has(CRAFTING_KEY)).toBe(true)
    expect(memory.has(PROGRESSION_KEY)).toBe(true)

    const second = perform.performCraft('oak-planks', 2, ['hand'])
    expect(second).toMatchObject({ crafted: 2, firstCraft: false, xp: 0 })
    expect(crafting.getCraftCount('oak-planks')).toBe(4)
    expect(progression.getXp()).toBe(5)
  })

  it('refuses locked, short, and invalid crafts without side effects', async () => {
    const { inventory, crafting, progression, perform } = await loadModules()
    inventory.hydrateInventory()
    crafting.hydrateCrafting()
    progression.hydrateProgression()
    inventory.setInventory(stock(inventory, { itemId: 'wood', quantity: 1 }))
    const before = JSON.stringify(inventory.getInventory())

    expect(perform.performCraft('woodcutter-axe', 1, ['hand']).reason).toBe('locked')
    expect(perform.performCraft('iron-sword', 1, ['forge']).reason).toBe('short')
    expect(perform.performCraft('nope', 1, ['hand']).reason).toBe('invalid')
    expect(JSON.stringify(inventory.getInventory())).toBe(before)
    expect(crafting.getCraftCount('woodcutter-axe')).toBe(0)
    expect(progression.getXp()).toBe(0)
    expect(memory.has(CRAFTING_KEY)).toBe(false)
  })

  it('refuses a full pack without consuming inputs', async () => {
    const { inventory, crafting, progression, perform } = await loadModules()
    inventory.hydrateInventory()
    crafting.hydrateCrafting()
    progression.hydrateProgression()

    let state = stock(inventory, { itemId: 'torch', quantity: 36 })
    state = {
      ...state,
      hotbar: [
        { itemId: 'wood-stick', quantity: 1 },
        { itemId: 'oak-kindling', quantity: 1 },
        ...state.hotbar.slice(2),
      ],
    }
    inventory.setInventory(state)

    const result = perform.performCraft('pitch-torch', 1, ['hand'])
    expect(result).toMatchObject({ crafted: 0, reason: 'full', xp: 0 })
    expect(crafting.getCraftCount('pitch-torch')).toBe(0)
    expect(progression.getXp()).toBe(0)
  })

  it('reports levels gained when a first craft crosses a threshold', async () => {
    const { inventory, crafting, progression, perform } = await loadModules()
    inventory.hydrateInventory()
    crafting.hydrateCrafting()
    progression.hydrateProgression()
    progression.grantXp(90)
    inventory.setInventory(
      stock(
        inventory,
        { itemId: 'steel-ingot', quantity: 2 },
        { itemId: 'emberglass', quantity: 1 },
        { itemId: 'wood-stick', quantity: 1 },
      ),
    )

    const result = perform.performCraft('ember-staff', 1, ['forge'])
    expect(result).toMatchObject({
      reason: 'ok',
      firstCraft: true,
      xp: 50,
      levelsGained: 1,
    })
    expect(progression.getLevel()).toBe(2)
  })
})
