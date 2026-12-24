import { describe, expect, it } from 'vitest'
import { VILLAGE_MAP } from './maps'
import { VILLAGE_ROOMS } from './rooms'
import {
  findRoofViolations,
  interiorContains,
  roofFootprintForRoom,
  roomIdAt,
} from './roofRules'

describe('roofFootprintForRoom', () => {
  it('covers the eaves, walls, interior and door row', () => {
    const forge = VILLAGE_ROOMS.find((room) => room.id === 'forge')
    expect(forge).toBeDefined()
    expect(roofFootprintForRoom(forge as (typeof VILLAGE_ROOMS)[number], VILLAGE_MAP)).toEqual({
      x: 5,
      y: 10,
      width: 9,
      height: 6,
    })
  })

  it('reads one eave row for the cottage and two for the forge', () => {
    const cottage = VILLAGE_ROOMS.find((room) => room.id === 'cottage')
    const forge = VILLAGE_ROOMS.find((room) => room.id === 'forge')
    const cottageHeight = roofFootprintForRoom(cottage as (typeof VILLAGE_ROOMS)[number], VILLAGE_MAP).height
    const forgeHeight = roofFootprintForRoom(forge as (typeof VILLAGE_ROOMS)[number], VILLAGE_MAP).height
    expect(cottageHeight).toBe(5)
    expect(forgeHeight).toBe(6)
  })
})

describe('roomIdAt', () => {
  it('identifies a room only from its floor tiles', () => {
    expect(roomIdAt(VILLAGE_ROOMS, 9, 13)).toBe('forge')
    expect(roomIdAt(VILLAGE_ROOMS, 9, 15)).toBeNull()
    expect(roomIdAt(VILLAGE_ROOMS, 9, 11)).toBeNull()
  })

  it('matches interiorContains', () => {
    const archive = VILLAGE_ROOMS.find((room) => room.id === 'archive') as (typeof VILLAGE_ROOMS)[number]
    expect(interiorContains(archive, 45, 3)).toBe(true)
    expect(interiorContains(archive, 52, 6)).toBe(false)
  })
})

describe('findRoofViolations', () => {
  it('finds no violations in the village map', () => {
    expect(findRoofViolations(VILLAGE_MAP, VILLAGE_ROOMS)).toEqual([])
  })

  it('reports a stray roof tile', () => {
    const broken = VILLAGE_MAP.map((row) => row.split(''))
    broken[0][0] = 'r'
    expect(
      findRoofViolations(
        broken.map((row) => row.join('')),
        VILLAGE_ROOMS,
      ),
    ).toContainEqual({ kind: 'stray-roof', x: 0, y: 0 })
  })

  it('reports a broken wall or missing roof eave', () => {
    const broken = VILLAGE_MAP.map((row) => row.split(''))
    for (const y of [10, 11]) {
      for (let x = 5; x <= 13; x += 1) broken[y][x] = '.'
    }
    broken[14][6] = '.'
    const violations = findRoofViolations(
      broken.map((row) => row.join('')),
      VILLAGE_ROOMS,
    )
    expect(violations).toContainEqual({ kind: 'missing-roof', roomId: 'forge' })
    expect(violations).toContainEqual({ kind: 'wall', roomId: 'forge', x: 6, y: 14 })
  })
})
