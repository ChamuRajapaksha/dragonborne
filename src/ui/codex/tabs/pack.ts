import type { EquipSlot, SlotRef, StatKey } from '../../../inventory'
import {
  equipFromSlot,
  getInventory,
  getItemById,
  moveGearToSlot,
  moveStack,
  returnCursor,
  subscribeInventory,
  updateInventory,
} from '../../../inventory'
import { paintItemIcons } from '../../../itemIcon'
import { buildTooltipModel, STAT_LABELS } from '../../../itemTooltipModel'
import { buildPackViewModel } from '../packView'
import { escapeHtml } from '../../chrome'
import type { CodexContext, CodexTabHandle } from '../types'

type DragSource = { kind: 'slot'; ref: SlotRef } | { kind: 'gear'; slot: EquipSlot }

interface InspectorSelection {
  itemId: string
  quantity: number
}

function readSlotRef(element: Element): SlotRef | null {
  const container = element.getAttribute('data-container')
  const index = Number(element.getAttribute('data-index'))
  if ((container !== 'slots' && container !== 'hotbar') || !Number.isInteger(index)) return null
  return { container, index }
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
        <div class="db-pack-cell${cell.empty ? ' db-pack-cell--empty' : ''}" role="button" tabindex="0" draggable="${cell.empty ? 'false' : 'true'}" data-equip="${escapeHtml(cell.slot ?? '')}"${
          cell.empty
            ? ''
            : ` data-cell-item="${escapeHtml(cell.itemId ?? '')}" data-cell-qty="${cell.quantity}"`
        }>
          <span class="db-pack-cell-label">${escapeHtml(cell.label)}</span>
          <span class="db-pack-cell-name">${escapeHtml(cell.name)}</span>
          ${cell.quantity > 1 ? `<span class="db-pack-cell-qty">x${cell.quantity}</span>` : ''}
        </div>`,
    )
    .join('')

  const slots = (cells: typeof model.hotbar, title: string) => `
    <section class="db-section">
      <h3 class="db-section-title">${escapeHtml(title)}</h3>
      <div class="db-pack-grid">
        ${cells
          .map(
            (cell) => `
              <div class="db-pack-cell${cell.empty ? ' db-pack-cell--empty' : ''}" role="button" tabindex="0" draggable="${cell.empty ? 'false' : 'true'}" data-container="${escapeHtml(cell.ref?.container ?? '')}" data-index="${cell.ref?.index ?? 0}"${
                cell.empty
                  ? ''
                  : ` data-cell-item="${escapeHtml(cell.itemId ?? '')}" data-cell-qty="${cell.quantity}"`
              }>
                <span class="db-pack-cell-name">${escapeHtml(cell.empty ? '' : cell.name)}</span>
                ${cell.quantity > 1 ? `<span class="db-pack-cell-qty">x${cell.quantity}</span>` : ''}
              </div>`,
          )
          .join('')}
      </div>
    </section>`

  root.innerHTML = `
    <div class="db-codex-columns">
      <div class="db-codex-main db-pack-pane">
        <section class="db-section">
          <h3 class="db-section-title">Equipment</h3>
          <div class="db-pack-equip">${equip}</div>
        </section>
        ${slots(model.hotbar, 'Hotbar')}
        ${slots(model.slots, 'Pack')}
        <p class="db-pack-hint">${model.hasCursor ? `Carrying: ${escapeHtml(model.cursorName ?? 'item')}` : 'Drag items to move them.'}</p>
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

  const selectFromEvent = (event: Event): void => {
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

  root.addEventListener('dragstart', onDragStart)
  root.addEventListener('dragend', onDragEnd)
  root.addEventListener('dragover', onDragOver)
  root.addEventListener('dragleave', onDragLeave)
  root.addEventListener('drop', onDrop)
  root.addEventListener('mouseover', selectFromEvent)
  root.addEventListener('focusin', selectFromEvent)

  refresh()
  const unsubscribe = subscribeInventory(refresh)
  return {
    destroy() {
      unsubscribe()
      root.removeEventListener('dragstart', onDragStart)
      root.removeEventListener('dragend', onDragEnd)
      root.removeEventListener('dragover', onDragOver)
      root.removeEventListener('dragleave', onDragLeave)
      root.removeEventListener('drop', onDrop)
      root.removeEventListener('mouseover', selectFromEvent)
      root.removeEventListener('focusin', selectFromEvent)
      // Park any carried cursor back into the pack before the tab goes away.
      updateInventory(returnCursor)
      root.innerHTML = ''
    },
  }
}
