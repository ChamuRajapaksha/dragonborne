import {
  CRAFT_RECIPES,
  craftRowView,
  getCraftCount,
  getCraftRecipe,
  getCraftStation,
  heldCounts,
  maxCraftable,
  performCraft,
  type CraftCategory,
  type CraftOutcome,
  type CraftStationId,
} from './crafting'
import { getItemById, getInventory } from './inventory'
import { getLevel } from './progression'
import { paintItemIcons } from './itemIcon'
import { craftRowHtml } from './crafting/panelView'
import { showToast } from './toast'
import { pushModal, restoreFocus, snapshotFocus } from './ui/modal'

const PANEL_ID = 'crafting-popup'

const CATEGORIES: readonly { id: CraftCategory; label: string }[] = [
  { id: 'materials', label: 'Materials' },
  { id: 'tools', label: 'Tools' },
  { id: 'weapons', label: 'Weapons' },
  { id: 'armour', label: 'Armour' },
]

function nameFor(itemId: string): string {
  return getItemById(itemId)?.name ?? itemId
}

export function isCraftingPanelOpen(): boolean {
  return document.getElementById(PANEL_ID) !== null
}

let releaseModal: (() => void) | null = null

export function closeCraftingPanel(): void {
  document.getElementById(PANEL_ID)?.remove()
  releaseModal?.()
  releaseModal = null
}

function firstCategory(stations: readonly CraftStationId[]): CraftCategory {
  const found = CATEGORIES.find((entry) =>
    CRAFT_RECIPES.some(
      (recipe) => recipe.category === entry.id && stations.includes(recipe.station),
    ),
  )
  return found?.id ?? 'materials'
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
    const station = getCraftStation(recipe.station)
    showToast(station?.requirement ?? 'That station is out of reach')
  } else {
    showToast('Cannot craft that')
  }
}

export function showCraftingPanel(
  stations: readonly CraftStationId[],
  title?: string,
): void {
  closeCraftingPanel()

  const overlay = document.createElement('div')
  overlay.id = PANEL_ID
  document.body.appendChild(overlay)

  const stationNames = stations
    .map((stationId) => getCraftStation(stationId)?.name ?? stationId)
    .join(' + ')

  let category = firstCategory(stations)

  const render = () => {
    const state = getInventory()
    const held = heldCounts(state)
    const recipes = CRAFT_RECIPES.filter((recipe) => recipe.category === category)
    const rows = recipes
      .map((recipe) => {
        const row = craftRowView(
          recipe,
          held,
          state,
          stations,
          getCraftCount(recipe.id),
          nameFor,
        )
        return craftRowHtml(recipe, row, maxCraftable(state, recipe))
      })
      .join('')

    const focus = snapshotFocus(overlay)
    overlay.innerHTML = `
      <div class="trade-panel">
        <div class="trade-header">
          <p class="trade-npc-role">${stationNames || 'Crafting'}</p>
          <h2>${title ?? (stations.includes('workbench') ? 'Workbench' : 'Crafting')}</h2>
          <p class="trade-npc-greeting">${
            stations.includes('workbench')
              ? 'Hand and workbench recipes in one place.'
              : 'Everything you can make without a bench.'
          }</p>
        </div>
        <div class="trade-tabs">
          ${CATEGORIES.map(
            (entry) => `
          <button type="button" class="trade-tab${
            category === entry.id ? ' active' : ''
          }" data-craft-chip="${entry.id}">${entry.label}</button>`,
          ).join('')}
        </div>
        <div class="trade-body">
          ${
            rows ||
            '<p class="trade-empty">Nothing to craft in this category yet</p>'
          }
        </div>
        <div class="trade-footer">
          <button type="button" class="trade-close">Close</button>
        </div>
      </div>
    `

    paintItemIcons(overlay)

    overlay.querySelectorAll<HTMLButtonElement>('[data-craft-chip]').forEach((button) => {
      button.addEventListener('click', () => {
        category = (button.dataset.craftChip as CraftCategory) ?? 'materials'
        render()
      })
    })

    overlay.querySelectorAll<HTMLButtonElement>('[data-craft]').forEach((button) => {
      button.addEventListener('click', () => {
        const recipeId = button.dataset.craft
        if (!recipeId) return
        announce(performCraft(recipeId, 1, stations))
        render()
      })
    })

    overlay.querySelectorAll<HTMLButtonElement>('[data-craft-all]').forEach((button) => {
      button.addEventListener('click', () => {
        const recipeId = button.dataset.craftAll
        if (!recipeId) return
        const recipe = getCraftRecipe(recipeId)
        if (!recipe) return
        const max = maxCraftable(getInventory(), recipe)
        if (max <= 0) return
        announce(performCraft(recipeId, max, stations))
        render()
      })
    })

    overlay.querySelector('.trade-close')?.addEventListener('click', () => {
      closeCraftingPanel()
    })

    restoreFocus(overlay, focus)
  }

  render()
  releaseModal = pushModal(overlay, {
    onClose: closeCraftingPanel,
    ariaLabel: title ?? (stations.includes('workbench') ? 'Workbench' : 'Crafting'),
  })
}
