import {
  countCraft,
  createEmptyCraftingState,
  recordCraft as applyRecordCraft,
} from './history'
import { clearCrafting, loadCrafting, saveCrafting } from './historyStorage'
import type { CraftingState } from './types'

type Listener = (state: CraftingState) => void

let state: CraftingState = createEmptyCraftingState()
const listeners = new Set<Listener>()

function snapshot(): CraftingState {
  return { version: 1, counts: { ...state.counts } }
}

export function getCraftingState(): CraftingState {
  return snapshot()
}

export function getCraftCount(recipeId: string): number {
  return countCraft(state, recipeId)
}

export function recordCraft(recipeId: string, times = 1): boolean {
  const result = applyRecordCraft(state, recipeId, times)
  if (result.state === state) return false

  state = result.state
  saveCrafting(state)
  notify()
  return result.firstCraft
}

export function hydrateCrafting(): CraftingState {
  state = loadCrafting() ?? createEmptyCraftingState()
  notify()
  return snapshot()
}

export function resetCrafting(): void {
  clearCrafting()
  state = createEmptyCraftingState()
  notify()
}

export function subscribeCrafting(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function notify(): void {
  const next = snapshot()
  for (const listener of listeners) listener(next)
}
