/**
 * DOM overlay for Brennan's smithy. Mirrors `tradePanel`: a fixed-id overlay
 * whose inner `render` closure rewrites itself from live store state, so gold
 * and material counts stay truthful without the scene re-driving it. Every ware
 * costs gold AND materials, so affordability folds through `smithShortfall`
 * before the buy button is even offered — the purchase flow never sees a cost
 * it cannot charge in full. An "Ask about work" button layers his quest popup
 * on top of the shop; closing quests lands back on the wares.
 */
import {
  SMELTING_RECIPES,
  SMITH_OFFERS,
  discountedSmithOffer,
  formatGold,
  formatSmithCost,
  formatSmeltingCost,
  getGold,
  getSmithOffer,
  getSmeltingRecipe,
  smeltBatch,
  smeltingShortfall,
  smeltingStatus,
  smithShortfall,
  updateGold,
} from './economy'
import type { SmithItemCost, SmithOffer, SmithShortfall, SmeltingRecipe } from './economy'
import { formatShopStanding, getAllReputation, getReputation, tierFor } from './factions'
import {
  addItem,
  countItem,
  getItemById,
  getInventory,
  removeItemEverywhere,
  updateInventory,
} from './inventory'
import type { InventoryState, ItemKind, StatKey } from './inventory'
import { npcGreeting } from './story'
import type { NpcDefinition } from './story'
import { paintItemIcons } from './itemIcon'
import { formatStatBonus } from './itemTooltipModel'
import { showQuestPopup } from './questPopup'
import { showToast } from './toast'
import { itemCard } from './ui/itemCard'
import {
  craftRowView,
  getCraftCount,
  getCraftRecipe,
  getCraftRecipesForStation,
  heldCounts,
  maxCraftable,
  performCraft,
} from './crafting'
import { craftRowHtml } from './crafting/panelView'
import { shopEmpty, shopHeader, shopTabs } from './ui/shopView'
import { pushModal, restoreFocus, snapshotFocus } from './ui/modal'

const FORGE_STATIONS = ['hand', 'workbench', 'forge'] as const

const PANEL_ID = 'smith-popup'

export function isSmithPanelOpen(): boolean {
  return document.getElementById(PANEL_ID) !== null
}

let releaseModal: (() => void) | null = null

export function closeSmithPanel(): void {
  document.getElementById(PANEL_ID)?.remove()
  releaseModal?.()
  releaseModal = null
}

function nameFor(itemId: string): string {
  return getItemById(itemId)?.name ?? itemId
}

/** One material count across the pack and the hotbar. */
function countHeld(itemId: string): number {
  const state = getInventory()
  return countItem(state, itemId, 'slots') + countItem(state, itemId, 'hotbar')
}

/** Every cost material the smith accepts, held count included. */
function heldByMaterial(): Record<string, number> {
  const held: Record<string, number> = {}
  const materials = [
    ...SMITH_OFFERS.flatMap((offer) => offer.cost.items),
    ...SMELTING_RECIPES.flatMap((recipe) => recipe.inputs),
  ]
  for (const line of materials) {
    if (held[line.itemId] === undefined) held[line.itemId] = countHeld(line.itemId)
  }
  return held
}

/** The smith's category chips, in display order. `Materials` is the resource kind. */
const CHIPS: readonly { id: ItemKind | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'weapon', label: 'Weapons' },
  { id: 'armour', label: 'Armour' },
  { id: 'tool', label: 'Tools' },
  { id: 'resource', label: 'Materials' },
]

type SmithChip = ItemKind | 'all'

/** What a ware does in one line: its stat bonuses, or its blurb otherwise. */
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

/**
 * `50 gold + 2 Steel Ingot`, each component coloured by whether you cover it —
 * green when owned, red when short, both decided by the same `smithShortfall`
 * that gates the purchase.
 */
interface CostGap {
  gold: number
  items: readonly SmithItemCost[]
}

function costHtml(
  gold: number,
  items: readonly SmithItemCost[],
  missing: CostGap | null,
): string {
  const shortGold = (missing?.gold ?? 0) > 0
  const shortItems = new Set(missing?.items.map((line) => line.itemId) ?? [])
  const parts = [
    `<span class="${shortGold ? 'cost-short' : 'cost-met'}">${gold} gold</span>`,
    ...items.map(
      (line) =>
        `<span class="${shortItems.has(line.itemId) ? 'cost-short' : 'cost-met'}">${
          line.quantity
        } ${nameFor(line.itemId)}</span>`,
    ),
  ]
  return parts.join(' + ')
}

/** Why a ware is unaffordable: coin short first, then each material short. */
function shortfallReason(
  missing: SmithShortfall,
  gold: number,
  held: Readonly<Record<string, number>>,
): string {
  const parts: string[] = []
  if (missing.gold > 0) parts.push(`needs ${missing.gold} more gold (you have ${gold})`)
  for (const line of missing.items) {
    parts.push(
      `needs ${line.quantity} ${nameFor(line.itemId)} (you have ${held[line.itemId] ?? 0})`,
    )
  }
  return parts.join(', ')
}

function smithRowHtml(
  offer: SmithOffer,
  gold: number,
  held: Readonly<Record<string, number>>,
): string {
  const itemId = offer.itemId
  const missing = smithShortfall(gold, held, offer)
  const item = itemCard({
    itemId,
    name: nameFor(itemId),
    meta: effectLine(itemId),
    disabled: missing !== null,
  })
  return `
        <div class="db-shop-row${missing ? ' is-disabled' : ''}">
          <div class="db-shop-row-item" style="display: flex; align-items: center; gap: var(--db-space-2); grid-column: span 2; min-width: 0;">${item}</div>
          <span class="db-shop-row-deal db-shop-cost">${costHtml(offer.cost.gold, offer.cost.items, missing)}</span>
          <span class="db-shop-row-have"></span>
          <span class="db-shop-row-actions">
            <button type="button" class="db-button db-button--sm" data-smith-buy="${itemId}" ${
              missing ? 'disabled' : ''
            }>Buy</button>
          </span>
          ${
            missing
              ? `<span class="db-shop-row-reason">${shortfallReason(missing, gold, held)}</span>`
              : ''
          }
        </div>`
}

function smeltingRowHtml(
  recipe: SmeltingRecipe,
  gold: number,
  held: Record<string, number>,
  state: InventoryState,
): string {
  const status = smeltingStatus(gold, held, state, recipe, nameFor)
  const ready = status.kind === 'ready'
  const item = itemCard({
    itemId: recipe.output.itemId,
    name: `Smelt ${nameFor(recipe.output.itemId)}`,
    meta: formatSmeltingCost(recipe, nameFor),
    disabled: !ready,
  })
  return `
        <div class="db-shop-row${ready ? '' : ' is-disabled'}">
          <div class="db-shop-row-item" style="display: flex; align-items: center; gap: var(--db-space-2); grid-column: span 2; min-width: 0;">${item}</div>
          <span class="db-shop-row-deal db-shop-cost">${costHtml(recipe.gold, recipe.inputs, status.missing)}</span>
          <span class="db-shop-row-have"></span>
          <span class="db-shop-row-actions">
            <button type="button" class="db-button db-button--sm db-button--gold" data-smelt="${recipe.id}" ${ready ? '' : 'disabled'}>Smelt</button>
          </span>
          ${ready ? '' : `<span class="db-shop-row-reason">${status.reason}</span>`}
        </div>`
}

/** Human-readable toasts for a failed payment — coin short, then materials. */
function nameShortfall(missing: SmithShortfall): string[] {
  const messages: string[] = []
  if (missing.gold > 0) messages.push(`Need ${missing.gold} more gold`)
  for (const line of missing.items) {
    messages.push(`Need ${line.quantity} more ${nameFor(line.itemId)}`)
  }
  return messages
}

function smelt(recipeId: string): void {
  const recipe = getSmeltingRecipe(recipeId)
  if (!recipe) return

  const missing = smeltingShortfall(getGold(), heldByMaterial(), recipe)
  if (missing) {
    for (const message of nameShortfall(missing)) showToast(message)
    return
  }

  const result = smeltBatch(getInventory(), recipe)
  if (result.reason === 'full') {
    showToast('Your pack is full')
    return
  }
  if (result.reason !== 'ok') {
    showToast('Missing materials for smelting')
    return
  }

  updateInventory(() => result.state)
  updateGold(-recipe.gold)
  showToast(`Smelted ${nameFor(recipe.output.itemId)} for ${formatSmeltingCost(recipe, nameFor)}`)
}

function forgeCraft(recipeId: string, times: number): void {
  const outcome = performCraft(recipeId, times, FORGE_STATIONS)
  if (outcome.reason === 'ok') {
    const recipe = getCraftRecipe(outcome.recipeId)
    showToast(`Crafted ${outcome.crafted} \u00d7 ${nameFor(recipe?.output.itemId ?? '')}`)
    return
  }

  if (outcome.reason === 'full') showToast('Your pack is full')
  else if (outcome.reason === 'locked') showToast('Use the workbench first')
  else if (outcome.reason === 'short') showToast('Missing materials for crafting')
  else showToast('Could not craft that')
}

/**
 * Buys one ware. The whole payment is pre-validated, then the ware is added
 * first — a full pack toasts and charges nothing — and gold plus materials are
 * only deducted for a ware that actually landed.
 */
function buy(itemId: string): void {
  const base = getSmithOffer(itemId)
  if (!base) return

  const offer = discountedSmithOffer(base, tierFor(getReputation('forge')))
  const missing = smithShortfall(getGold(), heldByMaterial(), offer)
  if (missing) {
    for (const message of nameShortfall(missing)) showToast(message)
    return
  }

  let received = 0
  updateInventory((current) => {
    const intoHotbar = addItem(current, itemId, 1, 'hotbar')
    const result =
      intoHotbar.remainder > 0
        ? addItem(intoHotbar.state, itemId, intoHotbar.remainder, 'slots')
        : intoHotbar
    received = result.added
    return result.state
  })

  if (received <= 0) {
    showToast('Your pack is full')
    return
  }

  updateGold(-offer.cost.gold)
  for (const line of offer.cost.items) {
    updateInventory((current) => removeItemEverywhere(current, line.itemId, line.quantity).state)
  }

  showToast(`Bought ${nameFor(itemId)} for ${formatSmithCost(offer, nameFor)}`)
}

export function showSmithPanel(
  npc: NpcDefinition,
  classId: string,
  stats: Record<string, number>,
): void {
  closeSmithPanel()

  const overlay = document.createElement('div')
  overlay.id = PANEL_ID
  overlay.className = 'db-shop-overlay'
  document.body.appendChild(overlay)

  let chip: SmithChip = 'all'

  const render = () => {
    const gold = getGold()
    const held = heldByMaterial()
    const state = getInventory()
    const tier = tierFor(getReputation('forge'))
    const wares = SMITH_OFFERS.filter(
      (offer) => chip === 'all' || (getItemById(offer.itemId)?.kind ?? 'resource') === chip,
    ).map((offer) => discountedSmithOffer(offer, tier))

    const focus = snapshotFocus(overlay)
    overlay.innerHTML = `
      <div class="db-shop-panel">
        ${shopHeader({
          role: npc.role,
          name: npc.name,
          greeting: npcGreeting(npc, getAllReputation()),
          standing: formatShopStanding('forge', getReputation('forge')),
          gold: formatGold(gold),
          crest: 'anvil',
        })}
        ${shopTabs({
          attr: 'data-chip',
          tabs: CHIPS.map((entry) => ({
            id: entry.id,
            label: entry.label,
            active: chip === entry.id,
          })),
        })}
        <div class="db-shop-body">
          <div class="db-shop-forge">
            <p class="db-shop-forge-title">Forge work</p>
            ${SMELTING_RECIPES.map((recipe) =>
              smeltingRowHtml(recipe, gold, held, state),
            ).join('')}
            <p class="db-shop-forge-title">Forge crafting</p>
            ${getCraftRecipesForStation('forge')
              .map((recipe) => {
                const row = craftRowView(
                  recipe,
                  heldCounts(state),
                  state,
                  FORGE_STATIONS,
                  getCraftCount(recipe.id),
                  nameFor,
                )
                return craftRowHtml(recipe, row, maxCraftable(state, recipe))
              })
              .join('')}
          </div>
          ${
            wares.length === 0
              ? shopEmpty('Nothing in this category yet')
              : wares.map((offer) => smithRowHtml(offer, gold, held)).join('')
          }
        </div>
        <div class="db-shop-footer db-row--between">
          <button type="button" class="db-button db-button--primary smith-jobs">Ask about work</button>
          <button type="button" class="db-button trade-close">Close</button>
        </div>
      </div>
    `

    paintItemIcons(overlay)

    overlay.querySelectorAll<HTMLButtonElement>('[data-chip]').forEach((button) => {
      button.addEventListener('click', () => {
        chip = (button.dataset.chip as SmithChip) ?? 'all'
        render()
      })
    })

    overlay.querySelectorAll<HTMLButtonElement>('[data-smith-buy]').forEach((button) => {
      button.addEventListener('click', () => {
        buy(button.dataset.smithBuy!)
        render()
      })
    })

    overlay.querySelectorAll<HTMLButtonElement>('[data-smelt]').forEach((button) => {
      button.addEventListener('click', () => {
        smelt(button.dataset.smelt!)
        render()
      })
    })

    overlay.querySelectorAll<HTMLButtonElement>('[data-craft]').forEach((button) => {
      button.addEventListener('click', () => {
        forgeCraft(button.dataset.craft!, 1)
        render()
      })
    })

    overlay.querySelectorAll<HTMLButtonElement>('[data-craft-all]').forEach((button) => {
      button.addEventListener('click', () => {
        const recipe = getCraftRecipesForStation('forge').find(
          (entry) => entry.id === button.dataset.craftAll,
        )
        if (!recipe) return
        forgeCraft(recipe.id, maxCraftable(getInventory(), recipe))
        render()
      })
    })

    overlay.querySelector('.smith-jobs')!.addEventListener('click', () => {
      showQuestPopup(npc, classId, stats)
    })

    overlay.querySelector('.trade-close')!.addEventListener('click', () => {
      closeSmithPanel()
    })

    restoreFocus(overlay, focus)
  }

  render()
  releaseModal = pushModal(overlay, {
    onClose: closeSmithPanel,
    ariaLabel: `Smith with ${npc.name}`,
  })
}
