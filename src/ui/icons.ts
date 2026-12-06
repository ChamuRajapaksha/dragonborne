/**
 * The shared inline-SVG icon catalog.
 *
 * One set of hand-drawn-style line icons used by the HUD, codex tabs, shops,
 * creation cards, and status chips. Every icon is a 24x24 stroke drawing that
 * inherits `currentColor`, so the surrounding ink/gold/teal tokens do all the
 * colouring. No image assets, no external icon dependency.
 */

export const ICON_IDS = [
  'character',
  'pack',
  'crafting',
  'journal',
  'standing',
  'crest',
  'gold',
  'coin',
  'clock',
  'weather',
  'compass',
  'torch',
  'escort',
  'objective',
  'level',
  'settings',
  'collapse',
  'expand',
  'close',
  'check',
  'warning',
  'info',
  'plus',
  'minus',
  'arrow-right',
  'arrow-left',
  'chevron-right',
  'chevron-down',
  'search',
  'sword',
  'bow',
  'staff',
  'shield',
  'heart',
  'pin',
  'bag',
  'anvil',
  'workbench',
  'hand',
  'map',
  'lock',
  'sparkle',
] as const

export type IconId = (typeof ICON_IDS)[number]

export interface IconOptions {
  /** Rendered width and height in pixels. Defaults to 16. */
  size?: number
  /** Stroke thickness in the 24-unit view box. Defaults to 1.5. */
  strokeWidth?: number
  /** Extra class names appended to the base `db-icon` class. */
  className?: string
  /** Accessible name. When omitted the icon is decorative (`aria-hidden`). */
  label?: string
}

const FALLBACK_ICON: IconId = 'info'
const DEFAULT_SIZE = 16
const DEFAULT_STROKE = 1.5

const ICON_PATHS: Record<IconId, string> = {
  character:
    '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6"/>',
  pack:
    '<path d="M7 8V6a5 5 0 0 1 10 0v2"/><path d="M5 8h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><path d="M9 8h6"/><path d="M9 14h6"/>',
  crafting:
    '<path d="M14 4l6 6-3 3-6-6z"/><path d="M11 7 4 14"/><path d="M4 14l-1 4 4-1 1-4z"/>',
  journal:
    '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/><path d="M9 8h7"/>',
  standing:
    '<path d="M12 3l7 3v5c0 4-2.8 6.8-7 8-4.2-1.2-7-4-7-8V6z"/><path d="M9 11l2 2 4-4"/>',
  crest:
    '<path d="M12 3l7 3v5c0 4-2.8 6.8-7 8-4.2-1.2-7-4-7-8V6z"/><path d="M12 8l1.1 2.2 2.4.4-1.7 1.7.4 2.4L12 13.6l-2.2 1.1.4-2.4-1.7-1.7 2.4-.4z"/>',
  gold:
    '<ellipse cx="9" cy="7" rx="5.5" ry="2.6"/><path d="M3.5 7v3.4c0 1.4 2.5 2.6 5.5 2.6s5.5-1.2 5.5-2.6V7"/><ellipse cx="15" cy="15" rx="5.5" ry="2.6"/><path d="M9.5 15v3.4c0 1.4 2.5 2.6 5.5 2.6s5.5-1.2 5.5-2.6V15"/>',
  coin:
    '<circle cx="12" cy="12" r="8"/><path d="M12 7v10"/><path d="M9.6 9.4c0-.9.9-1.6 2.4-1.6s2.4.7 2.4 1.6-1 1.4-2.4 1.8-2.4.9-2.4 1.8.9 1.6 2.4 1.6 2.4-.7 2.4-1.6"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  weather:
    '<circle cx="9" cy="9" r="3"/><path d="M9 2v2M9 14v2M2 9h2M14 9h2M3.6 3.6l1.4 1.4M13 13l1.4 1.4"/><path d="M16 18a3 3 0 0 0 0-6 4.5 4.5 0 0 0-8.6 1.4"/>',
  compass:
    '<circle cx="12" cy="12" r="8"/><path d="M15.5 8.5l-2.2 5-3.3 2 2.2-5z"/>',
  torch:
    '<path d="M12 3c1.8 2 2.2 3.6 1 5.2-.8 1.1-2 2-3 3.3"/><path d="M9 10.5c-1.5 2 .2 4.5 3 4.5s4.5-2.5 3-4.5"/><path d="M11 15l-1 6h4l-1-6"/>',
  escort:
    '<ellipse cx="8" cy="8" rx="2.4" ry="3.8"/><ellipse cx="16" cy="16" rx="2.4" ry="3.8"/>',
  objective: '<path d="M6 21V4"/><path d="M6 5h11l-2 3 2 3H6"/>',
  level:
    '<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8 6 18M18 6l1.8-1.8"/>',
  collapse: '<path d="M6 14l6-6 6 6"/>',
  expand: '<path d="M6 10l6 6 6-6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 12l4 4 10-10"/>',
  warning: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  'arrow-right': '<path d="M4 12h16M14 6l6 6-6 6"/>',
  'arrow-left': '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  'chevron-right': '<path d="M9 6l6 6-6 6"/>',
  'chevron-down': '<path d="M6 9l6 6 6-6"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/>',
  sword:
    '<path d="M18 3l3 3-9 9-3-3z"/><path d="M9 12l-5 5v3h3l5-5"/><path d="M14 7l3 3"/>',
  bow:
    '<path d="M5 4c6 6 6 10 0 16"/><path d="M5 4l14 8M5 20l14-8"/><path d="M19 12h-9"/>',
  staff: '<path d="M8 21 16 5"/><circle cx="17" cy="4" r="2"/>',
  shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
  heart:
    '<path d="M12 20s-7-4.3-7-9a4 4 0 0 1 7-2.5A4 4 0 0 1 19 11c0 4.7-7 9-7 9z"/>',
  pin:
    '<path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10z"/><circle cx="12" cy="11" r="2"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  anvil:
    '<path d="M4 9h10a4 4 0 0 0 4-4h3v3a4 4 0 0 1-4 4h-3l-1 4H9l-1-4H4z"/><path d="M9 20h6"/>',
  workbench:
    '<path d="M3 9h18M5 9l-1 11M19 9l1 11"/><path d="M8 9V5h8v4"/><path d="M7 14h10"/>',
  hand:
    '<path d="M8 11V5a1.5 1.5 0 0 1 3 0v6M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V6a1.5 1.5 0 0 1 3 0v8"/><path d="M17 11V9a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-7 7h-1a7 7 0 0 1-7-7v-2a1.5 1.5 0 0 1 3 0"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  sparkle: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
}

function escapeAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function positive(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback
}

/**
 * Renders one icon as an SVG string. Unknown ids fall back to a neutral info
 * glyph so a bad data reference never leaves a blank gap in the UI.
 */
export function icon(id: IconId, options: IconOptions = {}): string {
  const paths = ICON_PATHS[id] ?? ICON_PATHS[FALLBACK_ICON]
  const size = positive(options.size, DEFAULT_SIZE)
  const strokeWidth = positive(options.strokeWidth, DEFAULT_STROKE)
  const classes = ['db-icon', options.className].filter(Boolean).join(' ')
  const className = escapeAttribute(classes)
  const label = options.label?.trim()

  const accessibility = label
    ? ` role="img" aria-label="${escapeAttribute(label)}"`
    : ' aria-hidden="true" focusable="false"'

  return `<svg class="${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${accessibility}>${paths}</svg>`
}
