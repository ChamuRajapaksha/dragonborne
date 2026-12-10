import { getInventory, subscribeInventory } from '../../../inventory'
import { buildPackViewModel } from '../packView'
import { escapeHtml } from '../../chrome'
import type { CodexContext, CodexTabHandle } from '../types'

function renderPack(root: HTMLElement): void {
  const model = buildPackViewModel(getInventory())

  const equip = model.equipment
    .map(
      (cell) => `
        <div class="db-pack-cell${cell.empty ? ' db-pack-cell--empty' : ''}" data-equip="${escapeHtml(cell.slot ?? '')}">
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
              <div class="db-pack-cell${cell.empty ? ' db-pack-cell--empty' : ''}" data-container="${escapeHtml(cell.ref?.container ?? '')}" data-index="${cell.ref?.index ?? 0}">
                <span class="db-pack-cell-name">${escapeHtml(cell.empty ? '' : cell.name)}</span>
                ${cell.quantity > 1 ? `<span class="db-pack-cell-qty">x${cell.quantity}</span>` : ''}
              </div>`,
          )
          .join('')}
      </div>
    </section>`

  root.innerHTML = `
    <div class="db-pack-pane">
      <section class="db-section">
        <h3 class="db-section-title">Equipment</h3>
        <div class="db-pack-equip">${equip}</div>
      </section>
      ${slots(model.hotbar, 'Hotbar')}
      ${slots(model.slots, 'Pack')}
      <p class="db-pack-hint">${model.hasCursor ? `Carrying: ${escapeHtml(model.cursorName ?? 'item')}` : 'Select a slot to manage items.'}</p>
    </div>
  `
}

export function mountPackTab(root: HTMLElement, _context: CodexContext): CodexTabHandle {
  renderPack(root)
  const unsubscribe = subscribeInventory(() => renderPack(root))
  return {
    destroy() {
      unsubscribe()
      root.innerHTML = ''
    },
  }
}
