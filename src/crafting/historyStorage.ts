import type { CraftingState } from './types'

export const CRAFTING_STORAGE_KEY = 'dragonborne.crafting'
const CURRENT_VERSION = 1

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readCounts(parsed: unknown): Record<string, number> | null {
  if (!isRecord(parsed)) return null
  if (parsed.version !== CURRENT_VERSION) return null
  if (!isRecord(parsed.counts)) return null

  const counts: Record<string, number> = {}
  for (const [recipeId, value] of Object.entries(parsed.counts)) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) continue
    counts[recipeId] = Math.floor(value)
  }
  return counts
}

export function loadCrafting(): CraftingState | null {
  const raw = localStorage.getItem(CRAFTING_STORAGE_KEY)
  if (!raw) return null

  try {
    const counts = readCounts(JSON.parse(raw) as unknown)
    return counts ? { version: CURRENT_VERSION, counts } : null
  } catch {
    return null
  }
}

export function saveCrafting(state: CraftingState): void {
  const save: CraftingState = {
    version: CURRENT_VERSION,
    counts: { ...state.counts },
  }
  localStorage.setItem(CRAFTING_STORAGE_KEY, JSON.stringify(save))
}

export function clearCrafting(): void {
  localStorage.removeItem(CRAFTING_STORAGE_KEY)
}
