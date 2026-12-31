import { describe, expect, it } from 'vitest'
import { VILLAGE_MAP, VILLAGE_NPCS } from '../world/maps'
import { VILLAGE_ROOMS } from '../world/rooms'
import { getNpcById } from '../story/npcs'
import { isBodyWalkable } from './path'
import { NPC_ROUTES, getNpcRoute } from './routes'
import { npcPoseAt } from './schedule'

const MINUTES_PER_DAY = 1440

describe('daily NPC schedule poses', () => {
  it('is deterministic and finite for any clock value', () => {
    for (const route of NPC_ROUTES) {
      for (const minute of [0, 360, 600.5, 1234.25, 2000, -10, Number.NaN]) {
        const pose = npcPoseAt(route, VILLAGE_MAP, VILLAGE_ROOMS, minute)
        expect(Number.isFinite(pose.x) && Number.isFinite(pose.y)).toBe(true)
        expect(Number.isFinite(pose.vx) && Number.isFinite(pose.vy)).toBe(true)
        expect(pose).toEqual(npcPoseAt(route, VILLAGE_MAP, VILLAGE_ROOMS, minute))
      }
    }
  })

  it('dwells exactly at every stop when the clock reaches it', () => {
    for (const route of NPC_ROUTES) {
      for (const stop of route.stops) {
        const pose = npcPoseAt(route, VILLAGE_MAP, VILLAGE_ROOMS, stop.atMinute)
        expect(pose.tile, `${route.npcId} at ${stop.atMinute}`).toEqual(stop.tile)
        expect(pose.moving).toBe(false)
        expect(pose.x).toBeCloseTo((stop.tile.x + 0.5) * 16)
        expect(pose.y).toBeCloseTo((stop.tile.y + 0.5) * 16)
      }
    }
  })

  it('puts each NPC at their posted tile at shift start and end', () => {
    for (const placement of VILLAGE_NPCS) {
      const route = getNpcRoute('village', placement.npcId)!
      const hours = getNpcById(placement.npcId)!.activeHours!
      const end = ((hours.end - 1) % MINUTES_PER_DAY + MINUTES_PER_DAY) % MINUTES_PER_DAY
      for (const minute of [hours.start, end]) {
        const pose = npcPoseAt(route, VILLAGE_MAP, VILLAGE_ROOMS, minute)
        expect(pose.tile, `${placement.npcId} at ${minute}`).toEqual({
          x: placement.x,
          y: placement.y,
        })
      }
    }
  })

  it('moves between stops with walkable positions and a direction', () => {
    const route = getNpcRoute('village', 'village-trader')!
    const movingSamples: number[] = []
    for (let minute = 541; minute < 570; minute += 1) {
      const pose = npcPoseAt(route, VILLAGE_MAP, VILLAGE_ROOMS, minute)
      expect(pose.moving).toBe(true)
      expect(isBodyWalkable(VILLAGE_MAP, pose.tile.x, pose.tile.y)).toBe(true)
      expect(['up', 'down', 'left', 'right']).toContain(pose.direction)
      if (!pose.doorJump) movingSamples.push(Math.hypot(pose.vx, pose.vy))
    }
    expect(movingSamples.length).toBeGreaterThan(20)
    expect(Math.min(...movingSamples)).toBeGreaterThan(0)
  })

  it('interpolates smoothly across the midnight wrap', () => {
    const route = getNpcRoute('village', 'night-watch')!
    const before = npcPoseAt(route, VILLAGE_MAP, VILLAGE_ROOMS, 1390)
    const after = npcPoseAt(route, VILLAGE_MAP, VILLAGE_ROOMS, 1393)
    expect(before.moving).toBe(true)
    expect(after.moving).toBe(true)
    expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeGreaterThan(0)
    expect(npcPoseAt(route, VILLAGE_MAP, VILLAGE_ROOMS, 1440)).toEqual(
      npcPoseAt(route, VILLAGE_MAP, VILLAGE_ROOMS, 0),
    )
    expect(npcPoseAt(route, VILLAGE_MAP, VILLAGE_ROOMS, 1438).tile).toEqual({ x: 50, y: 36 })
  })
})
