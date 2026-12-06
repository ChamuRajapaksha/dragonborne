/**
 * Shared field-journal markup helpers.
 *
 * Every surface builds from the same `.db-*` primitives: panel headers, section
 * heads, chips, buttons, empty states, progress bars, and keycaps. These
 * functions return plain HTML strings so a pure view module can compose a whole
 * panel in one pass. Any interpolated game text is escaped before it is written.
 */

import { icon } from './icons'
import type { IconId } from './icons'

/** Escapes text for use in both HTML text and double-quoted attributes. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export interface PanelHeadOptions {
  title: string
  kicker?: string
  subtitle?: string
  /** Pre-rendered action markup, e.g. `button(...)`. Trusted, not escaped. */
  actions?: string
  /** Use the compact title size. */
  small?: boolean
}

export function panelHead(options: PanelHeadOptions): string {
  const kicker = options.kicker
    ? `<p class="db-kicker">${escapeHtml(options.kicker)}</p>`
    : ''
  const titleClass = options.small ? 'db-title db-title--sm' : 'db-title'
  const subtitle = options.subtitle
    ? `<p class="db-subtitle">${escapeHtml(options.subtitle)}</p>`
    : ''
  const actions = options.actions
    ? `<div class="db-panel-actions">${options.actions}</div>`
    : ''
  return (
    '<div class="db-panel-head">' +
    '<div class="db-panel-head-main">' +
    kicker +
    `<h2 class="${titleClass}">${escapeHtml(options.title)}</h2>` +
    subtitle +
    '</div>' +
    actions +
    '</div>'
  )
}

export interface SectionHeadOptions {
  title: string
  /** Optional trailing count, e.g. a number of collected quests. */
  count?: number | string
}

export function sectionHead(options: SectionHeadOptions): string {
  const count =
    options.count === undefined
      ? ''
      : `<span class="db-count">${escapeHtml(String(options.count))}</span>`
  return (
    '<div class="db-section-head">' +
    `<h3 class="db-section-title">${escapeHtml(options.title)}</h3>` +
    count +
    '</div>'
  )
}

export type ChipTone = 'default' | 'gold' | 'teal' | 'rust' | 'ink' | 'muted' | 'ok'

export interface ChipOptions {
  label: string
  tone?: ChipTone
  icon?: IconId
  title?: string
}

export function chip(options: ChipOptions): string {
  const tone =
    options.tone && options.tone !== 'default' ? ` db-chip--${options.tone}` : ''
  const glyph = options.icon ? icon(options.icon, { size: 14 }) : ''
  const title = options.title ? ` title="${escapeHtml(options.title)}"` : ''
  return `<span class="db-chip${tone}"${title}>${glyph}<span>${escapeHtml(options.label)}</span></span>`
}

export type ButtonVariant = 'default' | 'primary' | 'gold' | 'quiet' | 'danger'

export type ButtonAttributeValue = string | number | boolean | undefined

export interface ButtonOptions {
  label: string
  variant?: ButtonVariant
  size?: 'sm'
  icon?: IconId
  /** Render just the icon; `label` becomes the accessible name. */
  iconOnly?: boolean
  disabled?: boolean
  title?: string
  type?: 'button' | 'submit' | 'reset'
  className?: string
  /** Extra attributes such as `data-action`. Booleans render as bare flags. */
  attrs?: Record<string, ButtonAttributeValue>
}

function renderAttributes(attrs: Record<string, ButtonAttributeValue>): string {
  let out = ''
  for (const [name, value] of Object.entries(attrs)) {
    if (value === undefined || value === false) continue
    if (value === true) {
      out += ` ${escapeHtml(name)}`
      continue
    }
    out += ` ${escapeHtml(name)}="${escapeHtml(String(value))}"`
  }
  return out
}

export function button(options: ButtonOptions): string {
  const classes = ['db-button']
  if (options.variant && options.variant !== 'default') {
    classes.push(`db-button--${options.variant}`)
  }
  if (options.size === 'sm') classes.push('db-button--sm')
  if (options.iconOnly) classes.push('db-button--icon')
  if (options.className) classes.push(options.className)

  const attrs: string[] = [
    `class="${escapeHtml(classes.join(' '))}"`,
    `type="${options.type ?? 'button'}"`,
  ]
  if (options.disabled) attrs.push('disabled')
  if (options.title) attrs.push(`title="${escapeHtml(options.title)}"`)
  if (options.iconOnly) attrs.push(`aria-label="${escapeHtml(options.label)}"`)
  const extra = renderAttributes(options.attrs ?? {})

  const glyph = options.icon ? icon(options.icon, { size: options.iconOnly ? 18 : 16 }) : ''
  const content = options.iconOnly
    ? glyph
    : `${glyph}<span>${escapeHtml(options.label)}</span>`

  return `<button ${attrs.join(' ')}${extra}>${content}</button>`
}

export interface EmptyStateOptions {
  message: string
  icon?: IconId
}

export function emptyState(options: EmptyStateOptions): string {
  const glyph = options.icon ? icon(options.icon, { size: 18 }) : ''
  return `<div class="db-empty">${glyph}<span>${escapeHtml(options.message)}</span></div>`
}

export interface ProgressBarOptions {
  /** Fill fraction from 0 to 1; values outside the range are clamped. */
  ratio: number
  label?: string
  valueText?: string
}

export function progressBar(options: ProgressBarOptions): string {
  const ratio = Number.isFinite(options.ratio) ? options.ratio : 0
  const pct = Math.round(Math.max(0, Math.min(1, ratio)) * 100)
  const label = options.label ? ` aria-label="${escapeHtml(options.label)}"` : ''
  const valueText = options.valueText
    ? ` aria-valuetext="${escapeHtml(options.valueText)}"`
    : ''
  return (
    '<div class="db-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100"' +
    ` aria-valuenow="${pct}"${valueText}${label}>` +
    `<span class="db-progress-fill" style="width:${pct}%"></span>` +
    '</div>'
  )
}

export function keycap(key: string): string {
  return `<span class="db-keycap">${escapeHtml(key)}</span>`
}
