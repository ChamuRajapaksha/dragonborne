import {
  SHOP_OFFERS,
  TRADE_OFFERS,
  formatGold,
  getGold,
  getShopPrice,
  getTradePrice,
  maxAffordable,
  updateGold,
} from './economy'
import {
  addItem,
  countItem,
  getItemById,
  getInventory,
  removeItemEverywhere,
  updateInventory,
} from './inventory'
import {
  buyPrice,
  formatShopStanding,
  getAllReputation,
  getReputation,
  sellPrice,
  tierFor,
} from './factions'
import type { ReputationTier } from './factions'
import { npcGreeting } from './story'
import type { NpcDefinition } from './story'
import type { StatKey } from './inventory'
import { paintItemIcons } from './itemIcon'
import { formatStatBonus } from './itemTooltipModel'
import { showToast } from './toast'
import { chip } from './ui/chrome'
import { itemCard } from './ui/itemCard'
import { shopEmpty, shopHeader, shopTabs } from './ui/shopView'
import { pushModal, restoreFocus, snapshotFocus } from './ui/modal'

const PANEL_ID = 'trade-popup'

export function isTradePanelOpen(): boolean {
  return document.getElementById(PANEL_ID) !== null
}

let releaseModal: (() => void) | null = null

export function closeTradePanel(): void {
  document.getElementById(PANEL_ID)?.remove()
  releaseModal?.()
  releaseModal = null
}

/** An item the player carries across the pack and the hotbar. */
function countOffer(itemId: string): number {
  const state = getInventory()
  return countItem(state, itemId, 'slots') + countItem(state, itemId, 'hotbar')
}

/**
 * Drains up to `quantity` of `itemId` from the pack and hotbar, then credits the
 * gold actually earned. Nothing is paid for wood that was not removed.
 */
function sell(itemId: string, quantity: number): void {
  const base = getTradePrice(itemId) ?? 0
  const price = sellPrice(base, tierFor(getReputation('traders')))
  let removed = 0

  updateInventory((current) => {
    const result = removeItemEverywhere(current, itemId, quantity)
    removed = result.removed
    return result.state
  })

  if (removed <= 0) {
    showToast('Nothing to sell')
    return
  }

  updateGold(removed * price)
  const name = getItemById(itemId)?.name ?? itemId
  showToast(`+${removed * price} gold for ${removed} ${name}`)
}

/**
 * Fills the hotbar first so the purchase is visible without opening the pack,
 * then the grid. Gold is deducted only for units actually received — `updateGold`
 * clamps at zero, so over-deducting would silently burn the shortfall.
 */
function buy(itemId: string, quantity: number): void {
  const base = getShopPrice(itemId) ?? 0
  const price = buyPrice(base, tierFor(getReputation('traders')))
  const wanted = Math.min(quantity, maxAffordable(getGold(), price))

  if (wanted <= 0) {
    showToast('Not enough gold')
    return
  }

  let received = 0
  updateInventory((current) => {
    const intoHotbar = addItem(current, itemId, wanted, 'hotbar')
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

  updateGold(-received * price)
  const name = getItemById(itemId)?.name ?? itemId
  showToast(`-${received * price} gold for ${received} ${name}`)
}

type TradeTab = 'buy' | 'sell'

/** What an item does in one line: its stat bonuses for gear, its blurb otherwise. */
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

interface TradeRowView {
  itemId: string
  name: string
  /** The explicit exchange, e.g. `Cost: 12 gold → Get: 1 Oak Sapling`. */
  deal: string
  /** Set when the row cannot be used; shown under the row instead of hidden in a toast. */
  reason: string | null
  held: number
  actions: string
}

/** One compact shop row: icon · name + effect · what you pay → what you get · have · buttons. */
function tradeRowHtml(view: TradeRowView): string {
  const item = itemCard({
    itemId: view.itemId,
    name: view.name,
    meta: effectLine(view.itemId),
    disabled: view.reason !== null,
  })
  return `
        <div class="db-shop-row${view.reason ? ' is-disabled' : ''}">
          <div class="db-shop-row-item" style="display: flex; align-items: center; gap: var(--db-space-2); grid-column: span 2; min-width: 0;">${item}</div>
          <span class="db-shop-row-deal">${view.deal}</span>
          <span class="db-shop-row-have">Have ${view.held}</span>
          <span class="db-shop-row-actions">${view.actions}</span>
          ${view.reason ? `<span class="db-shop-row-reason">${view.reason}</span>` : ''}
        </div>`
}

/** Buy rows: what each ware costs and how many you could afford right now. */
function buyRows(gold: number, tier: ReputationTier): string {
  return SHOP_OFFERS.map((offer) => {
    const name = getItemById(offer.itemId)?.name ?? offer.itemId
    const price = buyPrice(offer.price, tier)
    const affordable = maxAffordable(gold, price)
    return tradeRowHtml({
      itemId: offer.itemId,
      name,
      deal: `Cost: ${price} gold \u2192 Get: 1 ${name}`,
      reason: affordable >= 1 ? null : `needs ${price} gold (you have ${gold})`,
      held: countOffer(offer.itemId),
      actions: `
            <button type="button" data-buy="${offer.itemId}" data-qty="1" ${
              affordable >= 1 ? '' : 'disabled'
            } title="Buy 1">&#215;1</button>
            <button type="button" data-buy="${offer.itemId}" data-qty="10" ${
              affordable >= 10 ? '' : 'disabled'
            } title="Buy 10">&#215;10</button>`,
    })
  }).join('')
}

/** Sell rows: only goods you actually carry — an empty pack shows an empty tab. */
function sellRows(tier: ReputationTier): string {
  const carried = TRADE_OFFERS.filter((offer) => countOffer(offer.itemId) >= 1)
  if (carried.length === 0) {
    return shopEmpty('Nothing to sell yet')
  }

  return carried
    .map((offer) => {
      const name = getItemById(offer.itemId)?.name ?? offer.itemId
      const price = sellPrice(offer.price, tier)
      const held = countOffer(offer.itemId)
      return tradeRowHtml({
        itemId: offer.itemId,
        name,
        deal: `Cost: 1 ${name} → Get: ${price} gold`,
        reason: null,
        held,
        actions: `
            <button type="button" data-sell="${offer.itemId}" data-qty="1" title="Sell 1">&#215;1</button>
            <button type="button" data-sell="${offer.itemId}" data-qty="10" title="Sell 10">&#215;10</button>
            <button type="button" data-sell="${offer.itemId}" data-qty="all">All</button>`,
      })
    })
    .join('')
}

/**
 * DOM overlay for talking to a trader. Mirrors `questPopup`: a fixed-id overlay
 * whose inner `render` closure rewrites itself from live store state, so gold
 * and wood counts stay truthful without the scene re-driving it. The shell is
 * a fixed header (role / name / greeting / gold), a Buy|Sell tab strip and a
 * footer, with only the list body scrolling — so Close never leaves the screen.
 */
export function showTradePanel(npc: NpcDefinition): void {
  closeTradePanel()

  const overlay = document.createElement('div')
  overlay.id = PANEL_ID
  document.body.appendChild(overlay)

  let tab: TradeTab = 'buy'

  const render = () => {
    const gold = getGold()
    const tier = tierFor(getReputation('traders'))
    const sellCount = TRADE_OFFERS.filter((offer) => countOffer(offer.itemId) >= 1).length

    const focus = snapshotFocus(overlay)
    overlay.innerHTML = `
      <div class="db-shop-panel">
        ${shopHeader({
          role: npc.role,
          name: npc.name,
          greeting: npcGreeting(npc, getAllReputation()),
          standing: formatShopStanding('traders', getReputation('traders')),
          gold: formatGold(gold),
        })}
        ${shopTabs({
          attr: 'data-tab',
          tabs: [
            { id: 'buy', label: `Buy \u00b7 ${SHOP_OFFERS.length}`, active: tab === 'buy' },
            { id: 'sell', label: `Sell \u00b7 ${sellCount}`, active: tab === 'sell' },
          ],
        })}
        <div class="db-shop-body">
          ${tab === 'buy' ? buyRows(gold, tier) : sellRows(tier)}
        </div>
        <div class="db-shop-footer db-row--between">
          <div class="db-row">
            ${chip({ label: `${SHOP_OFFERS.length} wares`, tone: 'muted', icon: 'bag' })}
            ${chip({
              label: `${sellCount} to sell`,
              tone: sellCount > 0 ? 'gold' : 'muted',
              icon: 'coin',
            })}
          </div>
          <button type="button" class="db-button trade-close">Close</button>
        </div>
      </div>
    `

    paintItemIcons(overlay)

    overlay.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((button) => {
      button.addEventListener('click', () => {
        tab = button.dataset.tab === 'sell' ? 'sell' : 'buy'
        render()
      })
    })

    overlay.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach((button) => {
      button.addEventListener('click', () => {
        buy(button.dataset.buy!, Number(button.dataset.qty))
        render()
      })
    })

    overlay.querySelectorAll<HTMLButtonElement>('[data-sell]').forEach((button) => {
      button.addEventListener('click', () => {
        const itemId = button.dataset.sell!
        const qty = button.dataset.qty
        const held = countOffer(itemId)
        sell(itemId, qty === 'all' ? held : Math.min(Number(qty), held))
        render()
      })
    })

    overlay.querySelector('.trade-close')!.addEventListener('click', () => {
      closeTradePanel()
    })

    restoreFocus(overlay, focus)
  }

  render()
  releaseModal = pushModal(overlay, {
    onClose: closeTradePanel,
    ariaLabel: `Trade with ${npc.name}`,
  })
}
