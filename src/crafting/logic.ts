import {
  addItem,
  remainingCapacity,
  removeItemEverywhere,
  type InventoryState,
} from '../inventory'
import type { CraftItemCost, CraftRecipe } from './types'

function normalizedTimes(times: number): number {
  if (!Number.isFinite(times) || times <= 0) return 0
  return Math.floor(times)
}

function scaledInputs(recipe: CraftRecipe, times: number): CraftItemCost[] {
  return recipe.inputs.map((cost) => ({
    itemId: cost.itemId,
    quantity: cost.quantity * times,
  }))
}

export function heldCounts(state: InventoryState): Record<string, number> {
  const held: Record<string, number> = {}
  for (const stack of [...state.hotbar, ...state.slots]) {
    if (!stack) continue
    held[stack.itemId] = (held[stack.itemId] ?? 0) + stack.quantity
  }
  return held
}

export function recipeShortfall(
  held: Readonly<Record<string, number>>,
  recipe: CraftRecipe,
  times = 1,
): CraftItemCost[] | null {
  const count = normalizedTimes(times)
  if (count === 0) return null

  const missing: CraftItemCost[] = []
  for (const cost of scaledInputs(recipe, count)) {
    const have = held[cost.itemId] ?? 0
    if (have < cost.quantity) {
      missing.push({ itemId: cost.itemId, quantity: cost.quantity - have })
    }
  }
  return missing.length > 0 ? missing : null
}

export function recipeRoom(state: InventoryState, recipe: CraftRecipe, times = 1): number {
  const count = normalizedTimes(times)
  if (count === 0) return 0

  const itemId = recipe.output.itemId
  const available =
    remainingCapacity(state, itemId, 'hotbar') + remainingCapacity(state, itemId, 'slots')
  const perCraft = recipe.output.quantity * count
  return perCraft <= 0 ? 0 : Math.floor(available / perCraft)
}

export function maxCraftable(state: InventoryState, recipe: CraftRecipe): number {
  if (recipe.inputs.length === 0 || recipe.output.quantity <= 0) return 0

  const held = heldCounts(state)
  let inputBound = Number.POSITIVE_INFINITY
  for (const cost of recipe.inputs) {
    if (cost.quantity <= 0) return 0
    inputBound = Math.min(inputBound, Math.floor((held[cost.itemId] ?? 0) / cost.quantity))
  }
  if (!Number.isFinite(inputBound) || inputBound <= 0) return 0

  const roomBound = recipeRoom(state, recipe, 1)
  return Math.max(0, Math.min(inputBound, roomBound))
}

export type CraftReason = 'ok' | 'short' | 'full' | 'invalid'

export interface CraftResult {
  state: InventoryState
  crafted: number
  reason: CraftReason
}

export function craftBatch(state: InventoryState, recipe: CraftRecipe, times: number): CraftResult {
  const count = normalizedTimes(times)
  if (count === 0) return { state, crafted: 0, reason: 'invalid' }

  const held = heldCounts(state)
  if (recipeShortfall(held, recipe, count)) return { state, crafted: 0, reason: 'short' }
  if (recipeRoom(state, recipe, count) < count) return { state, crafted: 0, reason: 'full' }

  let next = state
  for (const cost of scaledInputs(recipe, count)) {
    const removed = removeItemEverywhere(next, cost.itemId, cost.quantity)
    if (removed.shortfall > 0) return { state, crafted: 0, reason: 'invalid' }
    next = removed.state
  }

  const totalOutput = recipe.output.quantity * count
  const hotbar = addItem(next, recipe.output.itemId, totalOutput, 'hotbar')
  const pack = addItem(hotbar.state, recipe.output.itemId, hotbar.remainder, 'slots')
  if (pack.remainder > 0) return { state, crafted: 0, reason: 'invalid' }

  return { state: pack.state, crafted: count, reason: 'ok' }
}

export function craftOnce(state: InventoryState, recipe: CraftRecipe): CraftResult {
  return craftBatch(state, recipe, 1)
}
