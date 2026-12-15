import { describe, expect, it } from 'vitest'
import { actionPromptView } from './actionPromptModel'

describe('actionPromptView', () => {
  it('returns null for empty action', () => {
    expect(actionPromptView({ action: '   ' })).toBeNull()
  })

  it('builds prompt with optional requirement', () => {
    expect(actionPromptView({ action: 'Chop', target: 'tree', requirement: 'Need an axe', tone: 'warn' })).toEqual({
      key: 'E',
      label: 'Chop tree',
      requirement: 'Need an axe',
      tone: 'warn',
    })
    expect(actionPromptView({ action: 'Talk' })).toEqual({
      key: 'E',
      label: 'Talk',
      requirement: undefined,
      tone: 'default',
    })
  })
})