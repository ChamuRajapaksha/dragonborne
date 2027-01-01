import type Phaser from 'phaser'
import { PIXEL_PALETTE } from './palette'
import {
  SPRITE_FRAME_COUNT,
  SPRITE_FRAME_HEIGHT,
  SPRITE_FRAME_WIDTH,
  SPRITE_SHEET_COLUMNS,
  SPRITE_SHEET_ROWS,
  drawCharacterFrame,
  spriteFramePosition,
  type CharacterStyle,
} from './sprites'

export const NPC_ROLES = ['villager', 'smith', 'elder', 'guard'] as const

export type NpcRole = (typeof NPC_ROLES)[number]

export const NPC_ROLE_STYLES: Readonly<Record<NpcRole, CharacterStyle>> = {
  villager: {
    primary: PIXEL_PALETTE.path,
    secondary: PIXEL_PALETTE.bark,
    accent: PIXEL_PALETTE.grassDark,
    hat: 'none',
    prop: 'none',
    wide: false,
  },
  smith: {
    primary: PIXEL_PALETTE.leather,
    secondary: PIXEL_PALETTE.redTrim,
    accent: PIXEL_PALETTE.steel,
    hat: 'none',
    prop: 'mace',
    wide: true,
  },
  elder: {
    primary: PIXEL_PALETTE.clericCream,
    secondary: PIXEL_PALETTE.goldDark,
    accent: PIXEL_PALETTE.pathLight,
    hat: 'circlet',
    prop: 'staff',
    wide: false,
  },
  guard: {
    primary: PIXEL_PALETTE.warriorSteel,
    secondary: PIXEL_PALETTE.redTrim,
    accent: PIXEL_PALETTE.gold,
    hat: 'helm',
    prop: 'sword',
    wide: true,
  },
}

export const NPC_ROLE_BY_STORY_ROLE: Readonly<Record<string, NpcRole>> = {
  Guide: 'villager',
  Smith: 'smith',
  Archivist: 'elder',
  Host: 'villager',
  Trader: 'villager',
  Watch: 'guard',
  'Waystone Keeper': 'elder',
  Forager: 'villager',
  Scout: 'guard',
  Herbalist: 'elder',
  Carpenter: 'smith',
  Courier: 'villager',
}

export function npcRoleFor(role: string): NpcRole {
  const mapped = NPC_ROLE_BY_STORY_ROLE[role]
  if (mapped) return mapped
  return NPC_ROLES.includes(role as NpcRole) ? (role as NpcRole) : 'villager'
}

export function npcSpriteKey(role: string): string {
  return `sprite:npc:${npcRoleFor(role)}`
}

export function ensureNpcSprites(scene: Phaser.Scene, roles: readonly string[] = NPC_ROLES): void {
  for (const role of roles) {
    const npcRole = npcRoleFor(role)
    const key = npcSpriteKey(npcRole)
    if (scene.textures.exists(key)) continue
    const sheet = scene.textures.createCanvas(
      key,
      SPRITE_FRAME_WIDTH * SPRITE_SHEET_COLUMNS,
      SPRITE_FRAME_HEIGHT * SPRITE_SHEET_ROWS,
    )
    if (!sheet) continue
    sheet.context.imageSmoothingEnabled = false
    const style = NPC_ROLE_STYLES[npcRole]
    for (let index = 0; index < SPRITE_FRAME_COUNT; index += 1) {
      const { x, y } = spriteFramePosition(index)
      drawCharacterFrame(sheet.context, x, y, style, index)
      sheet.add(index, 0, x, y, SPRITE_FRAME_WIDTH, SPRITE_FRAME_HEIGHT)
    }
    sheet.refresh()
  }
}
