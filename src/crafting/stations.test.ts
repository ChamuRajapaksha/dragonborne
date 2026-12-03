import { describe, expect, it } from 'vitest'
import { CRAFT_STATIONS, getCraftStation } from './stations'
import type { CraftStationId } from './types'

describe('crafting stations', () => {
  it('gives every station a unique id and order', () => {
    const ids = CRAFT_STATIONS.map((station) => station.id)
    const orders = CRAFT_STATIONS.map((station) => station.order)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(orders).size).toBe(orders.length)
  })

  it('defines the three supported stations', () => {
    const ids = CRAFT_STATIONS.map((station) => station.id)
    expect(ids).toEqual(expect.arrayContaining(['hand', 'workbench', 'forge']))
    expect(ids).toHaveLength(3)
  })

  it('gives every station a name and lock requirement', () => {
    for (const station of CRAFT_STATIONS) {
      expect(station.name.length).toBeGreaterThan(0)
      expect(station.requirement.length).toBeGreaterThan(0)
      expect(Number.isInteger(station.order)).toBe(true)
    }
  })

  it('orders the stations hand to workbench to forge', () => {
    const byOrder = [...CRAFT_STATIONS].sort((a, b) => a.order - b.order)
    expect(byOrder.map((station) => station.id)).toEqual(['hand', 'workbench', 'forge'])
  })

  it('resolves stations by id', () => {
    const id: CraftStationId = 'workbench'
    expect(getCraftStation(id)?.name).toBe('Workbench')
    expect(getCraftStation('unknown')).toBeUndefined()
  })
})
