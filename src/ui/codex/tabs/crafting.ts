import {
  heldCounts,
  maxCraftable,
  performCraft,
  getCraftRecipe,
  subscribeCrafting,
  type CraftCategory,
  type CraftOutcome,
  type CraftStationId,
} from '../../../crafting'
import {
  getInventory,
  getItemById,
  subscribeInventory,
} from '../../../inventory'
import { getLevel } from '../../../progression'
import { paintItemIcons } from '../../../itemIcon'
import { showToast } from '../../../toast'
import { button, escapeHtml, sectionHead } from '../../chrome'
import { itemCard } from '../../itemCard'
import { buildCraftingViewModel, type CraftingRowView } from '../craftingView'
import type { CodexContext, CodexTabHandle } from '../types'

const CATEGORIES: readonly { id: CraftCategory; label: string }[] = [
  { id: 'materials', label: 'Materials' },
  { id: 'tools', label: 'Tools' },
  { id: 'weapons', label: 'Weapons' },
  { id: 'armour', label: 'Armour' },
]

function nameFor(itemId: string): string {
  return getItemById(itemId)?.name ?? itemId
}

function announce(outcome: CraftOutcome): void {
  const recipe = getCraftRecipe(outcome.recipeId)
  const name = recipe ? nameFor(recipe.output.itemId) : 'item'

  if (outcome.reason === 'ok') {
    showToast(`Crafted ${outcome.crafted} ${name}`)
    if (outcome.xp > 0) showToast(`+${outcome.xp} XP`)
    if (outcome.levelsGained > 0) {
      showToast(`Level up! You are now level ${getLevel()}`)
    }
    return
  }

  if (outcome.reason === 'short') {
    showToast(`Need more materials for ${name}`)
  } else if (outcome.reason === 'full') {
    showToast('Your pack is full')
  } else if (outcome.reason === 'locked' && recipe) {
    showToast('That station is out of reach')
  } else {
    showToast('Cannot craft that')
  }
}

function costMarkup(row: CraftingRowView, held: Readonly<Record<string, number>>): string {
  return row.cost
    .map((cost) => {
      const has = held[cost.itemId] ?? 0
      const tone = cost.met ? 'db-chip--teal' : 'db-chip--rust'
      return `<span class="db-chip ${tone}">${escapeHtml(`${has}/${cost.quantity} ${nameFor(cost.itemId)}`)}</span>`
    })
    .join('')
}

function rowMarkup(row: CraftingRowView, held: Readonly<Record<string, number>>): string {
  const actions =
    row.kind === 'locked'
      ? ''
      : `<span class="db-craft-actions">${button({
          label: 'Craft',
          size: 'sm',
          variant: 'primary',
          disabled: !row.canCraft,
          attrs: { 'data-craft': row.recipeId },
        })}${button({
          label: row.maxCraftable > 0 ? `All \u00d7${row.maxCraftable}` : 'All',
          size: 'sm',
          variant: 'quiet',
          disabled: !row.canCraft || row.maxCraftable < 1,
          attrs: { 'data-craft-all': row.recipeId },
        })}</span>`

  const trailing = `<span class="db-craft-costs">${costMarkup(row, held)}</span>${actions}`
  const meta = `${row.stationName}${row.crafted > 0 ? ` \u00b7 crafted \u00d7${row.crafted}` : ''}`

  return `
    <div class="db-craft-row" data-craft-row="${escapeHtml(row.recipeId)}">
      ${itemCard({
        itemId: row.outputItemId,
        name: row.outputName,
        meta,
        quantity: row.outputQuantity,
        disabled: !row.canCraft,
        trailing,
      })}
      ${row.canCraft ? '' : `<p class="db-craft-reason">${escapeHtml(row.reason)}</p>`}
    </div>
  `
}

export function mountCraftingTab(root: HTMLElement, context: CodexContext): CodexTabHandle {
  const stations: readonly CraftStationId[] = context.availableStations
  let activeCategory: CraftCategory = 'materials'
  let lastKey = ''

  const render = (force = false): void => {
    const state = getInventory()
    const held = heldCounts(state)
    const model = buildCraftingViewModel(state, stations)
    const category =
      model.categories.find((entry) => entry.id === activeCategory) ?? model.categories[0]

    const missingStations = Array.from(
      new Set(
        model.categories
          .flatMap((entry) => entry.rows)
          .filter((row) => row.kind === 'locked')
          .map((row) => row.stationName),
      ),
    )

    const key = JSON.stringify({
      category: category?.id,
      stations: model.stationNames,
      missing: missingStations,
      rows: category?.rows.map((row) => [
        row.recipeId,
        row.kind,
        row.canCraft,
        row.crafted,
        row.maxCraftable,
        row.cost.map((cost) => cost.met),
      ]),
    })
    if (!force && key === lastKey) return
    lastKey = key

    const tabs = CATEGORIES.map((entry) =>
      button({
        label: entry.label,
        size: 'sm',
        variant: entry.id === category?.id ? 'primary' : 'quiet',
        attrs: { 'data-craft-category': entry.id },
      }),
    ).join('')

    const lockNote = missingStations.length
      ? `<p class="db-craft-lock">Locked: ${escapeHtml(
          missingStations.join(', '),
        )} \u2014 get in reach to unlock these recipes.</p>`
      : ''

    const rows = category?.rows.length
      ? category.rows.map((row) => rowMarkup(row, held)).join('')
      : '<p class="db-craft-empty">Nothing to craft here yet.</p>'

    root.innerHTML = `
      <div class="db-crafting-pane">
        <div class="db-craft-stations">${escapeHtml(
          model.stationNames.length > 0 ? model.stationNames.join(' + ') : 'Hand',
        )}</div>
        <div class="db-craft-tabs">${tabs}</div>
        ${lockNote}
        ${sectionHead({ title: category?.label ?? 'Crafting', count: category?.rows.length ?? 0 })}
        <div class="db-craft-list">${rows}</div>
      </div>
    `
    paintItemIcons(root)
  }

  const onClick = (event: Event): void => {
    const target = event.target as Element | null
    const categoryButton = target?.closest('[data-craft-category]')
    if (categoryButton) {
      const next = categoryButton.getAttribute('data-craft-category') as CraftCategory | null
      if (next) {
        activeCategory = next
        render(true)
      }
      return
    }

    const all = target?.closest('[data-craft-all]')
    if (all) {
      const recipeId = all.getAttribute('data-craft-all')
      const recipe = recipeId ? getCraftRecipe(recipeId) : undefined
      if (!recipe) return
      const max = maxCraftable(getInventory(), recipe)
      if (max < 1) return
      announce(performCraft(recipe.id, max, stations))
      render(true)
      return
    }

    const craft = target?.closest('[data-craft]')
    if (craft) {
      const recipeId = craft.getAttribute('data-craft')
      if (!recipeId) return
      announce(performCraft(recipeId, 1, stations))
      render(true)
    }
  }

  root.addEventListener('click', onClick)
  render(true)
  const unsubscribeInventory = subscribeInventory(() => render())
  const unsubscribeCrafting = subscribeCrafting(() => render())

  return {
    destroy() {
      unsubscribeInventory()
      unsubscribeCrafting()
      root.removeEventListener('click', onClick)
      root.innerHTML = ''
    },
  }
}
