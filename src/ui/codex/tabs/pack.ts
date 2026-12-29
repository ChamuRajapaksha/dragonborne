import type { EquipSlot, SlotRef, StatKey } from '../../../inventory'
import {
  equipCursor,
  equipFromSlot,
  getInventory,
  getItemById,
  moveGearToSlot,
  moveStack,
  pickUpGear,
  pickUpHalf,
  pickUpSlot,
  placeCursor,
  placeOne,
  returnCursor,
  subscribeInventory,
  updateInventory,
} from '../../../inventory'
import { itemSpriteMarkup, paintItemIcons } from '../../../itemIcon'
import { buildTooltipModel, STAT_LABELS } from '../../../itemTooltipModel'
import { buildPackViewModel, HOTBAR_KEYS, packCellAriaLabel, packRows } from '../packView'
import type { PackCellView } from '../packView'
import { escapeHtml } from '../../chrome'
import { icon } from '../../icons'
import type { IconId } from '../../icons'
import type { CodexContext, CodexTabHandle } from '../types'

type DragSource = { kind: 'slot'; ref: SlotRef } | { kind: 'gear'; slot: EquipSlot }

interface InspectorSelection {
  itemId: string
  quantity: number
}

const EQUIP_PLACEHOLDERS: Record<EquipSlot, IconId> = {
  mainhand: 'sword',
  head: 'crest',
  chest: 'shield',
  legs: 'bag',
}

function readSlotRef(element: Element): SlotRef | null {
  const container = element.getAttribute('data-container')
  const index = Number(element.getAttribute('data-index'))
  if ((container !== 'slots' && container !== 'hotbar') || !Number.isInteger(index)) return null
  return { container, index }
}

function cellAttributes(cell: PackCellView): string {
  const target =
    cell.kind === 'equip'
      ? ` data-equip="${escapeHtml(cell.slot ?? '')}"`
      : ` data-container="${escapeHtml(cell.ref?.container ?? '')}" data-index="${cell.ref?.index ?? 0}"`
  const item = cell.empty
    ? ''
    : ` data-cell-item="${escapeHtml(cell.itemId ?? '')}" data-cell-qty="${cell.quantity}"`
  const label = escapeHtml(packCellAriaLabel(cell))
  return `role="button" tabindex="0" draggable="${cell.empty ? 'false' : 'true'}"${target}${item} aria-label="${label}" title="${label}"`
}

function cellContent(cell: PackCellView, hotkey?: string): string {
  const key = hotkey ? `<span class="db-pack-hotkey">${hotkey}</span>` : ''
  const visual = cell.empty
    ? cell.kind === 'equip'
      ? `<span class="db-pack-equip-placeholder">${icon(EQUIP_PLACEHOLDERS[cell.slot ?? 'mainhand'], { size: 24 })}</span>`
      : ''
    : `<span class="inv-slot-glyph">${itemSpriteMarkup(cell.itemId ?? '')}</span>`
  const qty = cell.quantity > 1 ? `<span class="db-pack-cell-qty">${cell.quantity}</span>` : ''
  return `${key}${visual}${qty}`
}

function cellMarkup(cell: PackCellView, extraClass = '', hotkey?: string): string {
  const classes = [
    'db-pack-cell',
    cell.empty ? 'db-pack-cell--empty' : '',
    extraClass,
  ]
    .filter(Boolean)
    .join(' ')
  return `<div class="${classes}" ${cellAttributes(cell)}>${cellContent(cell, hotkey)}</div>`
}

function inspectorHtml(selection: InspectorSelection | null): string {
  if (!selection) {
    return '<p class="db-codex-inspector-desc">Hover an item to inspect it.</p>'
  }

  const item = getItemById(selection.itemId)
  if (!item) {
    return '<p class="db-codex-inspector-desc">Unknown item.</p>'
  }

  const tooltip = buildTooltipModel(item, { quantity: selection.quantity })
  const statRows = item.statBonuses
    ? Object.entries(item.statBonuses)
        .map(([key, value]) => {
          const label = STAT_LABELS[key as StatKey] ?? key
          const signed = `${value > 0 ? '+' : ''}${value}`
          return `<div class="db-codex-inspector-stat"><span>${escapeHtml(label)}</span><span>${escapeHtml(signed)}</span></div>`
        })
        .join('')
    : ''
  const stats = statRows
    ? `<div class="db-codex-inspector-stats">${statRows}</div>`
    : ''
  const stack = tooltip.quantityLine
    ? `<p class="db-codex-inspector-type">${escapeHtml(tooltip.quantityLine)}</p>`
    : ''

  return `
    <div class="db-codex-inspector-head">
      <span class="db-item-card-icon inv-slot-glyph" data-item-id="${escapeHtml(item.id)}"></span>
      <div>
        <p class="db-codex-inspector-name">${escapeHtml(tooltip.name)}</p>
        <span class="db-codex-inspector-type">${escapeHtml(tooltip.subtitle)}</span>
      </div>
    </div>
    <p class="db-codex-inspector-desc">${escapeHtml(tooltip.description)}</p>
    ${stats}
    ${stack}
  `
}

function renderInspector(root: HTMLElement, selection: InspectorSelection | null): void {
  const aside = root.querySelector<HTMLElement>('[data-pack-inspector]')
  if (!aside) return
  aside.innerHTML = inspectorHtml(selection)
  paintItemIcons(aside)
}

function renderPack(root: HTMLElement): void {
  const model = buildPackViewModel(getInventory())

  const equip = model.equipment
    .map(
      (cell) => `
        <div class="db-pack-equip-cell">
          ${cellMarkup(cell)}
          <span class="db-pack-equip-label">${escapeHtml(cell.label)}</span>
        </div>`,
    )
    .join('')

  const packGrid = packRows(model.slots)
    .map((row) => `<div class="db-pack-grid-row">${row.map((cell) => cellMarkup(cell)).join('')}</div>`)
    .join('')

  const hotbar = model.hotbar
    .map((cell, index) => cellMarkup(cell, '', HOTBAR_KEYS[index]))
    .join('')

  root.innerHTML = `
    <div class="db-codex-columns">
      <div class="db-codex-main db-pack-pane">
        <div class="db-pack-frame">
          <section class="db-section">
            <h3 class="db-section-title">Equipment</h3>
            <div class="db-pack-equip">${equip}</div>
          </section>
          <section class="db-section">
            <h3 class="db-section-title">Pack</h3>
            <div class="db-pack-grid" data-pack-grid>${packGrid}</div>
          </section>
          <section class="db-section">
            <h3 class="db-section-title">Hotbar</h3>
            <div class="db-pack-grid" data-hotbar-grid>${hotbar}</div>
          </section>
          <p class="db-pack-hint">${model.hasCursor ? `Carrying: ${escapeHtml(model.cursorName ?? 'item')}` : 'Left click: pick up / place \u00b7 Right click: split / place one \u00b7 Drag: move'}</p>
        </div>
      </div>
      <aside class="db-codex-side">
        <div class="db-codex-inspector" data-pack-inspector></div>
      </aside>
    </div>
  `
}

export function mountPackTab(root: HTMLElement, _context: CodexContext): CodexTabHandle {
  let dragSource: DragSource | null = null
  let selection: InspectorSelection | null = null

  const cursorGhost = document.createElement('div')
  cursorGhost.className = 'db-pack-cursor'
  cursorGhost.hidden = true
  document.body.appendChild(cursorGhost)

  const renderCursorGhost = (): void => {
    const stack = getInventory().cursor
    if (!stack) {
      cursorGhost.hidden = true
      cursorGhost.innerHTML = ''
      return
    }
    cursorGhost.hidden = false
    cursorGhost.innerHTML =
      `<span class="inv-slot-glyph">${itemSpriteMarkup(stack.itemId)}</span>` +
      (stack.quantity > 1 ? `<span class="db-pack-cell-qty">${stack.quantity}</span>` : '')
  }

  const onPointerMove = (event: MouseEvent): void => {
    cursorGhost.style.left = `${event.clientX - 24}px`
    cursorGhost.style.top = `${event.clientY - 24}px`
  }

  document.addEventListener('mousemove', onPointerMove)

  const selectFromEvent = (event: Event): void => {
    const cell = (event.target as Element | null)?.closest('[data-container], [data-equip]')
    root.querySelectorAll('.is-selected').forEach((node) => {
      if (node !== cell) node.classList.remove('is-selected')
    })
    cell?.classList.add('is-selected')

    const target = (event.target as Element | null)?.closest('[data-cell-item]')
    const itemId = target?.getAttribute('data-cell-item')
    if (!itemId) return
    const quantity = Number(target?.getAttribute('data-cell-qty')) || 1
    if (selection?.itemId === itemId && selection.quantity === quantity) return
    selection = { itemId, quantity }
    renderInspector(root, selection)
  }

  const refresh = (): void => {
    renderPack(root)
    renderInspector(root, selection)
    renderCursorGhost()
  }

  const onDragStart = (event: DragEvent): void => {
    if (getInventory().cursor) {
      event.preventDefault()
      return
    }
    const target = (event.target as Element | null)?.closest('[data-container], [data-equip]')
    if (!target) return
    const equip = target.getAttribute('data-equip') as EquipSlot | null
    if (equip) {
      dragSource = { kind: 'gear', slot: equip }
    } else {
      const ref = readSlotRef(target)
      if (!ref) return
      dragSource = { kind: 'slot', ref }
    }
    event.dataTransfer?.setData('text/plain', 'drag')
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
    target.classList.add('is-dragging')
  }

  const onDragEnd = (): void => {
    dragSource = null
    root.querySelectorAll('.is-dragging,.is-dragover').forEach((node) => {
      node.classList.remove('is-dragging', 'is-dragover')
    })
  }

  const onDragOver = (event: DragEvent): void => {
    if (!dragSource) return
    const target = (event.target as Element | null)?.closest('[data-container], [data-equip]')
    if (!target) return
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
    target.classList.add('is-dragover')
  }

  const onDragLeave = (event: DragEvent): void => {
    const target = (event.target as Element | null)?.closest('[data-container], [data-equip]')
    if (!target) return
    const related = event.relatedTarget as Node | null
    if (related && target.contains(related)) return
    target.classList.remove('is-dragover')
  }

  const onDrop = (event: DragEvent): void => {
    const target = (event.target as Element | null)?.closest('[data-container], [data-equip]')
    if (!target || !dragSource) return
    event.preventDefault()
    target.classList.remove('is-dragover')
    const from = dragSource
    dragSource = null

    const equipSlot = target.getAttribute('data-equip') as EquipSlot | null
    if (equipSlot) {
      if (from.kind !== 'slot') return
      updateInventory((current) => {
        const source = current[from.ref.container][from.ref.index]
        const itemId = source?.itemId
        if (!itemId) return current
        // equipFromSlot validates slot fit and swaps safely.
        return equipFromSlot(current, from.ref).state
      })
      return
    }

    const to = readSlotRef(target)
    if (!to) return
    if (from.kind === 'gear') {
      updateInventory((current) => moveGearToSlot(current, from.slot, to).state)
      return
    }
    updateInventory((current) => moveStack(current, from.ref, to))
  }

  const applyClick = (target: Element, secondary: boolean): void => {
    const equipSlot = target.getAttribute('data-equip') as EquipSlot | null
    if (equipSlot) {
      if (secondary) return
      updateInventory((current) =>
        current.cursor
          ? equipCursor(current, equipSlot).state
          : pickUpGear(current, equipSlot),
      )
      return
    }

    const ref = readSlotRef(target)
    if (!ref) return
    updateInventory((current) => {
      if (current.cursor) {
        return secondary ? placeOne(current, ref) : placeCursor(current, ref)
      }
      return secondary ? pickUpHalf(current, ref) : pickUpSlot(current, ref)
    })
  }

  const onCellClick = (event: MouseEvent): void => {
    const target = (event.target as Element | null)?.closest('[data-container], [data-equip]')
    if (target) applyClick(target, false)
  }

  const onCellContextMenu = (event: MouseEvent): void => {
    event.preventDefault()
    const target = (event.target as Element | null)?.closest('[data-container], [data-equip]')
    if (target) applyClick(target, true)
  }

  const onCellKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    const target = (event.target as Element | null)?.closest('[data-container], [data-equip]')
    if (!target) return
    event.preventDefault()
    applyClick(target, event.shiftKey)
  }

  root.addEventListener('dragstart', onDragStart)
  root.addEventListener('dragend', onDragEnd)
  root.addEventListener('dragover', onDragOver)
  root.addEventListener('dragleave', onDragLeave)
  root.addEventListener('drop', onDrop)
  root.addEventListener('click', onCellClick)
  root.addEventListener('contextmenu', onCellContextMenu)
  root.addEventListener('keydown', onCellKeyDown)
  root.addEventListener('mouseover', selectFromEvent)
  root.addEventListener('focusin', selectFromEvent)

  refresh()
  const unsubscribe = subscribeInventory(refresh)
  return {
    destroy() {
      unsubscribe()
      document.removeEventListener('mousemove', onPointerMove)
      cursorGhost.remove()
      root.removeEventListener('dragstart', onDragStart)
      root.removeEventListener('dragend', onDragEnd)
      root.removeEventListener('dragover', onDragOver)
      root.removeEventListener('dragleave', onDragLeave)
      root.removeEventListener('drop', onDrop)
      root.removeEventListener('click', onCellClick)
      root.removeEventListener('contextmenu', onCellContextMenu)
      root.removeEventListener('keydown', onCellKeyDown)
      root.removeEventListener('mouseover', selectFromEvent)
      root.removeEventListener('focusin', selectFromEvent)
      // Park any carried cursor back into the pack before the tab goes away.
      updateInventory(returnCursor)
      root.innerHTML = ''
    },
  }
}
