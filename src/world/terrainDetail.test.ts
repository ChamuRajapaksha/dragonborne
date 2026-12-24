import { describe, expect, it } from 'vitest'
import {
  TILE_VARIANT_COUNT,
  TILE_BY_CHAR,
  baseTileIndex,
  isDoorTile,
  isOreNodeTile,
  variantTileIndex,
} from './tileset'
import { detailTileIndex, detailVariant, terrainHash, terrainNoise } from './terrainDetail'

describe('terrain noise', () => {
  it('hashes positions deterministically and spreads nearby cells', () => {
    expect(terrainHash(12, 7, 3)).toBe(terrainHash(12, 7, 3))
    expect(terrainHash(12, 7, 3)).not.toBe(terrainHash(13, 7, 3))
    expect(terrainHash(12, 7, 3)).not.toBe(terrainHash(12, 7, 4))
  })

  it('changes smoothly across adjacent tiles', () => {
    for (let y = 1; y < 20; y += 1) {
      for (let x = 1; x < 20; x += 1) {
        expect(Math.abs(terrainNoise(x + 1, y, 7, 1) - terrainNoise(x, y, 7, 1))).toBeLessThan(0.2)
        expect(Math.abs(terrainNoise(x, y + 1, 7, 1) - terrainNoise(x, y, 7, 1))).toBeLessThan(0.2)
      }
    }
  })
})

describe('detailVariant', () => {
  it('is deterministic for a given position and seed', () => {
    const rows = ['.....', '.~~..', '.....']
    expect(detailVariant('.', 3, 2, rows, 7)).toBe(detailVariant('.', 3, 2, rows, 7))
  })

  it('keeps variants within the tileset range', () => {
    for (let y = 0; y < 16; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        const variant = detailVariant('.', x, y, undefined, 42)
        expect(variant).toBeGreaterThanOrEqual(0)
        expect(variant).toBeLessThan(TILE_VARIANT_COUNT)
      }
    }
  })

  it('forms coherent patches instead of single-tile noise', () => {
    const variants = Array.from({ length: 8 }, (_, x) => detailVariant('.', x, 3, undefined, 9))
    let runs = 1
    for (let index = 1; index < variants.length; index += 1) {
      if (variants[index] !== variants[index - 1]) runs += 1
    }
    expect(runs).toBeLessThan(5)
  })

  it('gives water a shallow bank variant beside land and grass a shoreline verge beside water', () => {
    const rows = ['.....', '.~..~', '..~~.']
    expect(detailVariant('~', 1, 1, rows, 11)).toBe(2)
    expect(detailVariant('~', 4, 1, rows, 11)).toBe(2)
    expect(detailVariant('.', 2, 1, rows, 11)).toBe(3)
  })

  it('blends path edges with neighbouring grass', () => {
    const rows = ['...', '---', '...']
    const roadEdge = detailVariant('-', 1, 1, rows, 5)
    const interiorGrass = detailVariant('.', 1, 1, ['...', '...', '...'], 5)
    expect(roadEdge).not.toBe(interiorGrass)
  })

  it('keeps buildings quiet by using only the first two variants', () => {
    for (let x = 0; x < 20; x += 1) {
      expect(detailVariant('w', x, 4, undefined, 3)).toBeLessThan(2)
      expect(detailVariant('r', x, 4, undefined, 3)).toBeLessThan(2)
    }
  })
})

describe('detailTileIndex', () => {
  it('encodes the base tile so chop, mine and door checks still recognize it', () => {
    const rows = ['.....', '.d...', '.....']
    for (const char of ['t', 's', 'o', 'v', 'x', 'd']) {
      const base = TILE_BY_CHAR.get(char)?.index
      expect(base).toBeDefined()
      const frame = detailTileIndex(base as number, char, 2, 1, rows, 17)
      expect(baseTileIndex(frame)).toBe(base)
    }
    expect(isDoorTile(detailTileIndex(TILE_BY_CHAR.get('d')?.index as number, 'd', 2, 1, rows, 17))).toBe(true)
    expect(isOreNodeTile(detailTileIndex(TILE_BY_CHAR.get('o')?.index as number, 'o', 2, 1, rows, 17))).toBe(true)
  })

  it('preserves the base index for variant 0', () => {
    const base = TILE_BY_CHAR.get('.')?.index as number
    expect(variantTileIndex(base, 0)).toBe(base)
  })
})
