import { describe, expect, it } from 'vitest'
import {
  countCraft,
  createEmptyCraftingState,
  discoveredRecipeCount,
  recordCraft,
} from './history'
import { getCraftRecipe } from './recipes'

describe('crafting history', () => {
  it('starts empty', () => {
    const state = createEmptyCraftingState()
    expect(state).toEqual({ version: 1, counts: {} })
    expect(countCraft(state, 'anything')).toBe(0)
  })

  it('records the first craft and its total', () => {
    const state = createEmptyCraftingState()
    const first = recordCraft(state, 'oak-planks')
    expect(first.firstCraft).toBe(true)
    expect(first.total).toBe(1)
    expect(countCraft(first.state, 'oak-planks')).toBe(1)

    const second = recordCraft(first.state, 'oak-planks', 4)
    expect(second.firstCraft).toBe(false)
    expect(second.total).toBe(5)
  })

  it('does not mutate the original state', () => {
    const state = createEmptyCraftingState()
    const result = recordCraft(state, 'oak-planks', 2)
    expect(state.counts['oak-planks']).toBeUndefined()
    expect(result.state).not.toBe(state)
  })

  it('ignores non-positive and non-finite counts', () => {
    const state = createEmptyCraftingState()
    expect(recordCraft(state, 'oak-planks', 0).state).toBe(state)
    expect(recordCraft(state, 'oak-planks', -2).state).toBe(state)
    expect(recordCraft(state, 'oak-planks', Number.NaN).state).toBe(state)
  })

  it('counts only known recipes with at least one craft', () => {
    let state = createEmptyCraftingState()
    state = recordCraft(state, 'oak-planks').state
    state = recordCraft(state, 'stale-recipe').state
    const planks = getCraftRecipe('oak-planks')
    expect(planks).toBeDefined()
    expect(discoveredRecipeCount(state, [planks!])).toBe(1)
  })
})
