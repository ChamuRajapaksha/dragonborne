import { getItemById } from '../inventory'
import { formatStatBonus } from '../itemTooltipModel'
import type { StatKey } from '../inventory'
import type { CraftRecipe } from './types'
import type { CraftRowView } from './view'

function nameFor(itemId: string): string {
  return getItemById(itemId)?.name ?? itemId
}

function effectLine(itemId: string): string {
  const item = getItemById(itemId)
  if (!item) return ''
  const bonuses = item.statBonuses
    ? Object.entries(item.statBonuses)
        .map(([key, value]) => formatStatBonus(key as StatKey, value))
        .join(', ')
    : ''
  return bonuses || item.description
}

function costHtml(row: CraftRowView): string {
  return row.cost
    .map(
      (cost) =>
        `<span class="${cost.met ? 'cost-met' : 'cost-short'}">${cost.quantity} ${nameFor(
          cost.itemId,
        )}</span>`,
    )
    .join(' + ')
}

function metaLine(row: CraftRowView): string {
  const parts: string[] = []
  if (row.crafted > 0) parts.push(`Crafted ×${row.crafted}`)
  if (row.crafted === 0 && row.xp > 0) parts.push(`+${row.xp} XP first`)
  return parts.join(' · ')
}

export function craftRowHtml(
  recipe: CraftRecipe,
  row: CraftRowView,
  max: number,
): string {
  const blocked = !row.canCraft
  const locked = row.kind === 'locked'
  const actions = locked
    ? ''
    : `
          <span class="trade-row-actions">
            <button type="button" data-craft="${recipe.id}" ${
              row.canCraft ? '' : 'disabled'
            }>Craft</button>
            <button type="button" data-craft-all="${recipe.id}" ${
              row.canCraft && max > 0 ? '' : 'disabled'
            }>All${max > 0 ? ` ×${max}` : ''}</button>
          </span>`

  return `
        <div class="trade-row${blocked ? ' is-disabled' : ''}">
          <span class="trade-row-icon"><span data-item-id="${row.outputItemId}"></span></span>
          <span class="trade-row-main">
            <span class="trade-row-name">${nameFor(row.outputItemId)}${
              row.outputQuantity > 1 ? ` ×${row.outputQuantity}` : ''
            }</span>
            <span class="trade-row-effect">${effectLine(row.outputItemId)}</span>
          </span>
          <span class="trade-row-deal">${costHtml(row)}</span>
          <span class="trade-row-have">${metaLine(row)}</span>
          ${actions}
          ${
            blocked
              ? `<span class="trade-row-reason">${row.reason}</span>`
              : ''
          }
        </div>`
}
