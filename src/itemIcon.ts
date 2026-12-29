import { getItemById } from './inventory'
import { itemSpriteSvg } from './art/itemModels'

/**
 * Item icon: the item's 16x16 pixel model rendered as crisp inline SVG.
 * Deliberately a span rather than a canvas — the panel markup is plain HTML and
 * hand-restyled later, so nothing here should need a re-render path.
 */
export function itemSpriteMarkup(itemId: string): string {
  return itemSpriteSvg(itemId)
}

export function createItemIcon(itemId: string): HTMLElement {
  const item = getItemById(itemId)
  const icon = document.createElement('span')
  icon.className = 'inv-slot-glyph db-item-icon'
  icon.dataset.itemId = itemId
  icon.setAttribute('role', 'img')
  icon.innerHTML = itemSpriteMarkup(itemId)

  if (!item) {
    icon.setAttribute('aria-label', 'Unknown item')
    icon.title = 'Unknown item'
    return icon
  }

  icon.setAttribute('aria-label', item.name)
  icon.title = item.name
  return icon
}

/**
 * Fills every `[data-item-id]` placeholder inside `root` with a real icon. Called
 * after the panel re-renders, since `innerHTML` wipes the painted spans.
 */
export function paintItemIcons(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('[data-item-id]').forEach((placeholder) => {
    const itemId = placeholder.dataset.itemId
    if (!itemId) return
    placeholder.replaceWith(createItemIcon(itemId))
  })
}
