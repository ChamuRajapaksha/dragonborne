export const PIXEL_PALETTE = {
  ink: 0x2a1f14,
  shadow: 0x3f2f1f,
  bark: 0x5a4631,
  skinLight: 0xd8b07a,
  skin: 0xb07a4a,
  skinDark: 0x7a4a24,
  leather: 0x4a2e14,
  grassLight: 0x76d445,
  grass: 0x4ea63a,
  grassDark: 0x2f8a2a,
  grassDeep: 0x1f7a2e,
  pathLight: 0xf0c97a,
  path: 0xd8a85a,
  pathDark: 0xa86a3a,
  waterLight: 0x7be8ff,
  water: 0x2fa4df,
  waterDark: 0x1f6fb8,
  stoneLight: 0xcfc6b8,
  stone: 0x8a8278,
  stoneDark: 0x5a5650,
  iron: 0xd8a06a,
  steel: 0x9fd3ff,
  gold: 0xf0c86a,
  goldDark: 0xb8841f,
  warriorSteel: 0xb8c6d8,
  redTrim: 0xc4472f,
  rogueGreen: 0x4ea63a,
  mageRobe: 0x5a4fd6,
  mageGlow: 0x7be8ff,
  clericCream: 0xf5deb0,
  rangerGreen: 0x2f8a2a,
  bardPlum: 0x8a4a7a,
} as const

export type PixelPaletteColor = keyof typeof PIXEL_PALETTE

export function css(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`
}
