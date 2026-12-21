import type Phaser from 'phaser'
import { ensureNpcSprites } from './npcs'
import { ensureCharacterSprites } from './sprites'
import { ensurePixelTiles } from './tiles'

export * from './palette'
export * from './pixel'
export * from './sprites'
export * from './npcs'
export * from './tiles'

export function ensurePixelArt(scene: Phaser.Scene): void {
  ensureCharacterSprites(scene)
  ensureNpcSprites(scene)
  ensurePixelTiles(scene)
}
