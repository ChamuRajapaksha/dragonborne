import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { EscortProgress } from './escort'

const STORAGE_KEY = 'dragonborne.escort'

const active: EscortProgress = {
  escortId: 'archivists-escort',
  npcId: 'village-archivist',
  stopIndex: 1,
  areaId: 'forest',
  x: 320,
  y: 240,
}

class MemoryStorage {
  private store = new Map<string, string>()

  getItem(key: string): string | null {
    return this.store.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value)
  }

  removeItem(key: string): void {
    this.store.delete(key)
  }

  has(key: string): boolean {
    return this.store.has(key)
  }
}

type SubmitListener = (event: { preventDefault(): void }) => void

let memory: MemoryStorage
let onSubmit: SubmitListener | null = null
let overlayHtml = ''

function stubDocument(): void {
  overlayHtml = ''
  const nameInput: Record<string, unknown> = {
    value: 'Tester',
    addEventListener: () => undefined,
    removeAttribute: () => undefined,
    classList: { remove: () => undefined },
    setAttribute: () => undefined,
    focus: () => undefined,
  }
  const classInput = { value: 'warrior' }
  const form = {
    addEventListener(type: string, listener: SubmitListener): void {
      if (type === 'submit') onSubmit = listener
    },
  }
  const overlay = {
    id: '',
    get innerHTML() {
      return overlayHtml
    },
    set innerHTML(v: string) {
      overlayHtml = v
    },
    querySelector(selector: string): unknown {
      if (selector === '#creation-form') return form
      if (selector === '#name-input') return nameInput
      if (selector === 'button[type="submit"]') return { disabled: false }
      if (selector === '#creation-error') return { textContent: '' }
      return classInput
    },
    remove(): void {},
  }
  vi.stubGlobal('document', {
    createElement: () => overlay,
    body: { appendChild: () => undefined },
  })
}

beforeEach(() => {
  memory = new MemoryStorage()
  vi.stubGlobal('localStorage', memory)
  stubDocument()
})

afterEach(() => {
  vi.unstubAllGlobals()
  onSubmit = null
})

describe('new character creation', () => {
  it('clears an active escort and its save', async () => {
    vi.resetModules()
    const escorts = await import('./escort/store')
    const creation = await import('./creationScreen')

    escorts.setActiveEscort(active)
    expect(memory.has(STORAGE_KEY)).toBe(true)

    let created = false
    creation.showCreationScreen(() => {
      created = true
    })
    expect(onSubmit).not.toBeNull()
    onSubmit!({ preventDefault: () => undefined })

    expect(created).toBe(true)
    expect(escorts.getActiveEscort()).toBeNull()
    expect(memory.has(STORAGE_KEY)).toBe(false)
  })

  it('clears seen onboarding tips', async () => {
    vi.resetModules()
    const onboarding = await import('./onboarding/store')
    const creation = await import('./creationScreen')

    onboarding.hydrateOnboarding()
    onboarding.claimTip({ kind: 'area', areaId: 'forest' })
    expect(onboarding.hasSeenTip('area:forest')).toBe(true)

    let created = false
    creation.showCreationScreen(() => {
      created = true
    })
    onSubmit!({ preventDefault: () => undefined })

    expect(created).toBe(true)
    expect(onboarding.getSeenTipIds()).toEqual([])
    expect(memory.has('dragonborne.onboarding')).toBe(false)
  })

  it('renders the folio selectors', async () => {
    vi.resetModules()
    const creation = await import('./creationScreen')
    creation.showCreationScreen(() => undefined)
    expect(overlayHtml).toContain('id="creation-form"')
    expect(overlayHtml).toContain('id="name-input"')
    expect(overlayHtml).toContain('name="class"')
  })
})
