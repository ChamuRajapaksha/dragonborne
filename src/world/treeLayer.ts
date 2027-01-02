import type Phaser from 'phaser'
import {
  ensureTreeTextures,
  stumpTextureKey,
  treeTextureKey,
  treeVariantFor,
} from '../art/trees'
import { depthForY } from './buildArea'
import { chopFlagKey, getProgressFlag } from './progress'
import { TILE_SIZE } from './tileset'

export interface TreeSpritePlacement {
  x: number
  y: number
  depth: number
  variant: number
}

export function seedForArea(areaId: string): number {
  let seed = 2166136261
  for (let index = 0; index < areaId.length; index += 1) {
    seed = Math.imul(seed ^ areaId.charCodeAt(index), 16777619) >>> 0
  }
  return seed
}

export function treeSpritePlacement(
  tileX: number,
  tileY: number,
  seed = 0,
  chopped = false,
): TreeSpritePlacement {
  const variant = treeVariantFor(tileX, tileY, seed)
  if (chopped) {
    const baseY = (tileY + 1) * TILE_SIZE - 1
    return { x: (tileX + 0.5) * TILE_SIZE, y: baseY, depth: depthForY(baseY) + 0.001, variant }
  }
  const baseY = (tileY + 1) * TILE_SIZE + 4
  return { x: (tileX + 0.5) * TILE_SIZE, y: baseY, depth: depthForY(baseY), variant }
}

export class TreeLayer {
  private readonly sprites = new Map<string, Phaser.GameObjects.Image>()
  private readonly scene: Phaser.Scene
  private seed = 0

  constructor(scene: Phaser.Scene) {
    this.scene = scene
    ensureTreeTextures(scene)
  }

  build(areaId: string, rows: readonly string[]): void {
    this.clear()
    this.seed = seedForArea(areaId)
    for (let y = 0; y < rows.length; y += 1) {
      const row = rows[y] ?? ''
      for (let x = 0; x < row.length; x += 1) {
        const char = row[x]
        if (char !== 't' && char !== 's') continue
        const chopped = char === 's' || getProgressFlag(chopFlagKey(areaId, x, y))
        this.place(x, y, chopped)
      }
    }
  }

  setTree(tileX: number, tileY: number): void {
    this.place(tileX, tileY, false)
  }

  setStump(tileX: number, tileY: number): void {
    this.place(tileX, tileY, true)
  }

  clear(): void {
    for (const sprite of this.sprites.values()) sprite.destroy()
    this.sprites.clear()
  }

  private place(tileX: number, tileY: number, chopped: boolean): void {
    const placement = treeSpritePlacement(tileX, tileY, this.seed, chopped)
    const key = `${tileX},${tileY}`
    const texture = chopped ? stumpTextureKey(placement.variant) : treeTextureKey(placement.variant)
    const existing = this.sprites.get(key)
    if (existing) {
      existing.setTexture(texture).setPosition(placement.x, placement.y).setDepth(placement.depth)
      return
    }
    const sprite = this.scene.add
      .image(placement.x, placement.y, texture)
      .setOrigin(0.5, 1)
      .setDepth(placement.depth)
    this.sprites.set(key, sprite)
  }
}
