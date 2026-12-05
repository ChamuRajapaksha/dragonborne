/**
 * Shared keyboard/focus handling for the game's DOM overlays.
 *
 * Every blocking panel (inventory, shops, journal, quests, intro card) registers
 * itself here while it is open, so one place can own the behaviours a keyboard
 * player expects:
 *
 * - Escape closes the topmost overlay (layered panels close one at a time).
 * - Tab / Shift+Tab stay inside the overlay.
 * - Space and Enter activate the focused control, even the non-`<button>` slots
 *   in the inventory, and even though Phaser captures Space globally.
 * - Focus returns to whatever was focused before the overlay opened.
 *
 * The overlays already reconcile their scene flags against DOM existence, so a
 * close only has to remove the element (and run any panel-specific cleanup).
 */

export interface ModalOptions {
  /** Runs when Escape asks this overlay to close, or when the caller disposes it. */
  onClose: () => void
  /** Escape closes this overlay. Default true. */
  closeOnEscape?: boolean
  /** Focus the first focusable control when opened. Default true. */
  autoFocus?: boolean
  /** Keep Tab focus inside the overlay. Default true. */
  trapFocus?: boolean
  /** Return focus to the previously focused element on close. Default true. */
  restoreFocus?: boolean
  /** Initial element to focus instead of the first focusable control. */
  initialFocus?: HTMLElement | null
  /** ARIA role for the overlay. Default `dialog`. */
  role?: string
  /** Accessible name for the overlay. */
  ariaLabel?: string
  /** Marks the overlay as a modal dialog. Default true. */
  ariaModal?: boolean
}

interface ModalEntry {
  element: HTMLElement
  options: ModalOptions
  previousFocus: HTMLElement | null
}

const stack: ModalEntry[] = []
let listening = false

function isVisible(element: HTMLElement): boolean {
  if (element.hasAttribute('hidden')) return false
  if (element.getAttribute('aria-hidden') === 'true') return false
  return element.getClientRects().length > 0
}

function focusableElements(root: HTMLElement): HTMLElement[] {
  const selector = [
    'button:not([disabled])',
    'a[href]',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',')

  return Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(isVisible)
}

function isEditable(element: HTMLElement): boolean {
  const tag = element.tagName
  if (tag === 'TEXTAREA') return true
  if (element.isContentEditable) return true
  if (tag !== 'INPUT') return false
  const type = (element as HTMLInputElement).type
  return !['checkbox', 'radio', 'button', 'submit', 'reset'].includes(type)
}

function isNativelySpaceActivated(element: HTMLElement): boolean {
  const tag = element.tagName
  if (tag === 'BUTTON' || tag === 'SUMMARY') return true
  if (tag === 'A') return element.hasAttribute('href')
  if (tag !== 'INPUT') return false
  const type = (element as HTMLInputElement).type
  return type === 'checkbox' || type === 'radio' || type === 'button' || type === 'submit'
}

function topEntry(): ModalEntry | undefined {
  return stack[stack.length - 1]
}

function handleKeyDown(event: KeyboardEvent): void {
  const entry = topEntry()
  if (!entry) return

  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const inside = active !== null && entry.element.contains(active)

  if (event.key === 'Escape') {
    if (entry.options.closeOnEscape === false) return
    event.preventDefault()
    event.stopImmediatePropagation()
    entry.options.onClose()
    return
  }

  if (event.key === 'Tab' && entry.options.trapFocus !== false) {
    const focusables = focusableElements(entry.element)
    if (focusables.length === 0) {
      event.preventDefault()
      entry.element.focus()
      return
    }

    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (event.shiftKey) {
      if (!inside || active === first) {
        event.preventDefault()
        last.focus()
      }
    } else if (!inside || active === last) {
      event.preventDefault()
      first.focus()
    }
    return
  }

  if (!inside || !active) return
  if (event.repeat) return

  // Space is captured by Phaser's cursor keys, so the browser would never see
  // its default activation. Claim it and click the focused control ourselves.
  if (event.key === ' ' || event.code === 'Space') {
    if (isEditable(active)) return
    event.preventDefault()
    event.stopImmediatePropagation()
    active.click()
    return
  }

  // Non-native buttons (inventory slots) need Enter activation too. Native
  // buttons already activate on Enter, so leave them to the browser.
  if (event.key === 'Enter' && active.getAttribute('role') === 'button') {
    if (isEditable(active) || isNativelySpaceActivated(active)) return
    event.preventDefault()
    event.stopImmediatePropagation()
    active.click()
  }
}

function ensureListeners(): void {
  if (listening) return
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
  window.addEventListener('keydown', handleKeyDown, true)
  listening = true
}

function removeListeners(): void {
  if (!listening) return
  if (typeof window === 'undefined' || typeof window.removeEventListener !== 'function') return
  window.removeEventListener('keydown', handleKeyDown, true)
  listening = false
}

/**
 * Registers an overlay as open. Returns an idempotent disposer that must be
 * called from the panel's close function so the stack stays in sync.
 */
export function pushModal(element: HTMLElement, options: ModalOptions): () => void {
  ensureListeners()

  const previousFocus =
    typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null

  const entry: ModalEntry = { element, options, previousFocus }
  stack.push(entry)

  element.setAttribute('role', options.role ?? 'dialog')
  if (options.ariaModal !== false) element.setAttribute('aria-modal', 'true')
  if (options.ariaLabel) element.setAttribute('aria-label', options.ariaLabel)
  if (!element.hasAttribute('tabindex')) element.tabIndex = -1

  if (options.autoFocus !== false) {
    const focusables = focusableElements(element)
    const target = options.initialFocus ?? focusables[0] ?? element
    target.focus()
  }

  let released = false
  return () => {
    if (released) return
    released = true

    const index = stack.indexOf(entry)
    if (index >= 0) stack.splice(index, 1)
    if (stack.length === 0) removeListeners()

    if (
      options.restoreFocus !== false &&
      previousFocus &&
      previousFocus.isConnected &&
      previousFocus !== document.body
    ) {
      previousFocus.focus()
    }
  }
}

const FOCUS_ATTRIBUTES = [
  'data-container',
  'data-equip',
  'data-buy',
  'data-sell',
  'data-tab',
  'data-chip',
  'data-smelt',
  'data-craft',
  'data-craft-all',
  'data-complete',
  'data-follow',
  'data-track',
  'data-hud-widget',
  'data-hud-action',
  'data-hud-compact',
  'id',
] as const

function attributeSelector(name: string, value: string): string {
  return `[${name}="${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"]`
}

/**
 * A CSS selector for whatever is focused inside `root`, chosen from the stable
 * data attributes panels re-render with. Used to put focus back after a panel
 * rebuilds its `innerHTML`, which otherwise dumps the keyboard user on `<body>`.
 */
export function snapshotFocus(root: HTMLElement): string | null {
  const active = document.activeElement
  if (!(active instanceof HTMLElement) || !root.contains(active)) return null

  if (active.hasAttribute('data-container') && active.hasAttribute('data-index')) {
    const container = active.getAttribute('data-container') ?? ''
    const index = active.getAttribute('data-index') ?? ''
    return `${attributeSelector('data-container', container)}${attributeSelector('data-index', index)}`
  }

  for (const name of FOCUS_ATTRIBUTES) {
    const value = active.getAttribute(name)
    if (value) return attributeSelector(name, value)
  }

  return null
}

/** Re-focuses the element described by `snapshotFocus` after a re-render. */
export function restoreFocus(root: HTMLElement, selector: string | null): void {
  if (!selector) return
  root.querySelector<HTMLElement>(selector)?.focus()
}
