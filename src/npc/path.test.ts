import { describe, expect, it } from 'vitest'
import { VILLAGE_MAP, VILLAGE_NPCS } from '../world/maps'
import { VILLAGE_ROOMS } from '../world/rooms'
import { TILE_BY_CHAR } from '../world/tileset'
import { findNpcPath, isBodyWalkable } from './path'

function assertValidPath(rows: readonly string[], path: readonly { x: number; y: number; door?: boolean }[]): void {
  for (let i = 0; i < path.length; i += 1) {
    const step = path[i]!
    expect(isBodyWalkable(rows, step.x, step.y), `step ${i} at ${step.x},${step.y}`).toBe(true)
    expect(rows[step.y]?.[step.x]).not.toBe('d')
    if (i === 0) continue
    const previous = path[i - 1]!
    const distance = Math.abs(step.x - previous.x) + Math.abs(step.y - previous.y)
    if (step.door) {
      expect(distance).toBeGreaterThan(1)
    } else {
      expect(distance, `step ${i} is adjacent`).toBe(1)
    }
  }
}

describe('village NPC pathfinding', () => {
  it('finds walkable paths between outdoor landmarks', () => {
    const from = { x: 9, y: 16 }
    const to = { x: 54, y: 37 }
    const path = findNpcPath(VILLAGE_MAP, VILLAGE_ROOMS, from, to)
    expect(path).not.toBeNull()
    expect(path![0]).toMatchObject(from)
    expect(path![path!.length - 1]).toMatchObject(to)
    expect(path!.some((step) => step.door)).toBe(false)
    assertValidPath(VILLAGE_MAP, path!)
  })

  it('links room interiors to the outside through a door edge', () => {
    const forge = VILLAGE_ROOMS.find((room) => room.id === 'forge')!
    const path = findNpcPath(VILLAGE_MAP, VILLAGE_ROOMS, forge.spawn, forge.doors[0]!.outside)
    expect(path).not.toBeNull()
    expect(path!.some((step) => step.door)).toBe(true)
    assertValidPath(VILLAGE_MAP, path!)
  })

  it('connects every placed NPC post to every outdoor landmark', () => {
    const landmarks = [
      { x: 9, y: 16 },
      { x: 56, y: 25 },
      { x: 27, y: 45 },
      { x: 48, y: 7 },
      { x: 20, y: 34 },
      { x: 54, y: 37 },
      { x: 50, y: 36 },
      { x: 36, y: 35 },
      { x: 2, y: 39 },
    ]
    for (const npc of VILLAGE_NPCS) {
      for (const landmark of landmarks) {
        const path = findNpcPath(VILLAGE_MAP, VILLAGE_ROOMS, npc, landmark)
        expect(path, `${npc.npcId} → ${landmark.x},${landmark.y}`).not.toBeNull()
        assertValidPath(VILLAGE_MAP, path!)
      }
    }
  })

  it('refuses colliding, outside or sealed endpoints', () => {
    expect(findNpcPath(VILLAGE_MAP, VILLAGE_ROOMS, { x: 0, y: 0 }, { x: 50, y: 36 })).toBeNull()
    expect(findNpcPath(VILLAGE_MAP, VILLAGE_ROOMS, { x: 9, y: 15 }, { x: 50, y: 36 })).toBeNull()
    expect(findNpcPath(VILLAGE_MAP, VILLAGE_ROOMS, { x: -1, y: 10 }, { x: 50, y: 36 })).toBeNull()
  })

  it('only uses non-colliding legend tiles in its walkable check', () => {
    expect(TILE_BY_CHAR.get('b')!.collides).toBe(true)
    expect(isBodyWalkable(VILLAGE_MAP, 0, 0)).toBe(false)
    expect(isBodyWalkable(VILLAGE_MAP, 1, 1)).toBe(true)
    expect(isBodyWalkable(VILLAGE_MAP, 50, 36)).toBe(true)
  })
})
