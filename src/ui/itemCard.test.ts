import { describe, expect, it } from 'vitest'
import { itemCard } from './itemCard'

describe('itemCard', () => {
  it('renders a base card with an item-id icon placeholder', () => {
    const html = itemCard({ itemId: 'iron-sword', name: 'Iron Sword' })

    expect(html).toContain('class="db-item-card"')
    expect(html).toContain('data-item-card="iron-sword"')
    expect(html).toContain('data-item-id="iron-sword"')
    expect(html).toContain('<span class="db-item-card-name">Iron Sword</span>')
    expect(html).not.toContain('db-item-card-meta')
    expect(html).not.toContain('db-item-card-qty')
    expect(html).not.toContain('db-item-card-trailing')
  })

  it('escapes the name, meta, and item id', () => {
    const html = itemCard({
      itemId: 'a"b',
      name: 'Sword <of> "Doom"',
      meta: "Smith's & Sons",
    })

    expect(html).toContain('Sword &lt;of&gt; &quot;Doom&quot;')
    expect(html).toContain('Smith&#39;s &amp; Sons')
    expect(html).toContain('data-item-card="a&quot;b"')
    expect(html).toContain('data-item-id="a&quot;b"')
  })

  it('shows a quantity badge only above one', () => {
    expect(itemCard({ itemId: 'heath-herb', name: 'Heath Herb', quantity: 1 })).not.toContain(
      'db-item-card-qty',
    )
    expect(itemCard({ itemId: 'heath-herb', name: 'Heath Herb', quantity: 4 })).toContain(
      '<span class="db-item-card-qty">\u00d7 4</span>',
    )
  })

  it('renders the meta line when provided', () => {
    expect(itemCard({ itemId: 'torch', name: 'Torch', meta: 'Tool' })).toContain(
      '<span class="db-item-card-meta">Tool</span>',
    )
  })

  it('passes trailing markup through unescaped', () => {
    const html = itemCard({
      itemId: 'torch',
      name: 'Torch',
      trailing: '<span class="cost">3g</span>',
    })
    expect(html).toContain('<div class="db-item-card-trailing"><span class="cost">3g</span></div>')
  })

  it('applies the selected and disabled modifiers', () => {
    const selected = itemCard({ itemId: 'torch', name: 'Torch', selected: true })
    expect(selected).toContain('class="db-item-card db-item-card--selected"')

    const disabled = itemCard({ itemId: 'torch', name: 'Torch', disabled: true })
    expect(disabled).toContain('class="db-item-card db-item-card--disabled"')
  })
})
