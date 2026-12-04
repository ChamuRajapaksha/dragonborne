import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { OnboardingTip } from './onboarding'

class FakeElement {
  id = ''
  className = ''
  textContent = ''
  type = ''
  parentNode: FakeElement | null = null
  children: FakeElement[] = []
  private listeners = new Map<string, Array<() => void>>()

  appendChild(child: FakeElement): FakeElement {
    child.parentNode = this
    this.children.push(child)
    return child
  }

  append(...nodes: FakeElement[]): void {
    for (const node of nodes) this.appendChild(node)
  }

  setAttribute(_name: string, _value: string): void {}

  addEventListener(type: string, listener: () => void): void {
    const list = this.listeners.get(type) ?? []
    list.push(listener)
    this.listeners.set(type, list)
  }

  click(): void {
    for (const listener of this.listeners.get('click') ?? []) listener()
  }

  remove(): void {
    if (!this.parentNode) return
    this.parentNode.children = this.parentNode.children.filter((child) => child !== this)
    this.parentNode = null
  }
}

function findById(node: FakeElement, id: string): FakeElement | null {
  if (node.id === id) return node
  for (const child of node.children) {
    const found = findById(child, id)
    if (found) return found
  }
  return null
}

function allText(node: FakeElement): string {
  return [node.textContent, ...node.children.map(allText)].join('\n')
}

const tipA: OnboardingTip = {
  id: 'area:forest',
  trigger: { kind: 'area', areaId: 'forest' },
  title: 'Getting started',
  body: ['Move with WASD.', 'Quests grant XP.'],
}

const tipB: OnboardingTip = {
  id: 'tree:first',
  trigger: { kind: 'tree' },
  title: 'Choppable trees',
  body: ['Bring an axe.'],
}

let body: FakeElement

async function loadHint() {
  vi.resetModules()
  return import('./onboardingHint')
}

beforeEach(() => {
  body = new FakeElement()
  vi.stubGlobal('document', {
    createElement: () => new FakeElement(),
    body,
    getElementById: (id: string) => findById(body, id),
  })
  vi.stubGlobal('window', {
    setTimeout: (fn: () => void, ms: number) => globalThis.setTimeout(fn, ms),
    clearTimeout: (id: number) => globalThis.clearTimeout(id),
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('onboarding hint card', () => {
  it('shows the tip title and body', async () => {
    const hint = await loadHint()
    hint.showOnboardingHint(tipA)

    const layer = findById(body, 'onboarding-hint')
    expect(layer).not.toBeNull()
    expect(hint.isOnboardingHintOpen()).toBe(true)
    const text = allText(layer!)
    expect(text).toContain('Getting started')
    expect(text).toContain('Move with WASD.')
    expect(text).toContain('Quests grant XP.')
  })

  it('closes from the dismiss button and reports once', async () => {
    const hint = await loadHint()
    const onClose = vi.fn()
    hint.showOnboardingHint(tipA, onClose)

    findById(body, 'onboarding-dismiss')!.click()
    expect(findById(body, 'onboarding-hint')).toBeNull()
    expect(hint.isOnboardingHintOpen()).toBe(false)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('auto-dismisses after its lifetime', async () => {
    vi.useFakeTimers()
    const hint = await loadHint()
    const onClose = vi.fn()
    hint.showOnboardingHint(tipA, onClose)

    vi.advanceTimersByTime(10_999)
    expect(hint.isOnboardingHintOpen()).toBe(true)
    vi.advanceTimersByTime(1)
    expect(hint.isOnboardingHintOpen()).toBe(false)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('does not let an older timer remove a newer tip', async () => {
    vi.useFakeTimers()
    const hint = await loadHint()
    const closeFirst = vi.fn()
    const closeSecond = vi.fn()

    hint.showOnboardingHint(tipA, closeFirst)
    vi.advanceTimersByTime(5_000)
    hint.showOnboardingHint(tipB, closeSecond)
    expect(closeFirst).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(6_000)
    expect(hint.isOnboardingHintOpen()).toBe(true)
    expect(closeSecond).not.toHaveBeenCalled()

    vi.advanceTimersByTime(5_000)
    expect(hint.isOnboardingHintOpen()).toBe(false)
    expect(closeSecond).toHaveBeenCalledTimes(1)
  })

  it('closes the active hint on request', async () => {
    const hint = await loadHint()
    const onClose = vi.fn()
    hint.showOnboardingHint(tipA, onClose)

    hint.closeOnboardingHint()
    expect(hint.isOnboardingHintOpen()).toBe(false)
    expect(onClose).toHaveBeenCalledTimes(1)

    hint.closeOnboardingHint()
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
