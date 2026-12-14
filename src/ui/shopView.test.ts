import { describe, expect, it } from 'vitest'
import { shopCosts, shopEmpty, shopHeader, shopRow, shopTabs } from './shopView'

describe('shopHeader', () => {
  it('renders role, name, greeting, crest, and gold', () => {
    const html = shopHeader({
      role: 'Village Trader',
      name: 'Mira',
      greeting: 'Fair roads.',
      gold: '24 gold',
      crest: 'crest',
    })
    expect(html).toContain('db-shop-header')
    expect(html).toContain('Village Trader')
    expect(html).toContain('Mira')
    expect(html).toContain('Fair roads.')
    expect(html).toContain('24 gold')
    expect(html).toContain('<svg')
  })

  it('escapes text and renders optional standing', () => {
    const html = shopHeader({
      role: 'Smith <a>',
      name: 'Bren "Forge"',
      greeting: "Mind the sparks & heat",
      standing: 'Allied (+10%)',
      gold: '1 gold',
    })
    expect(html).toContain('Smith &lt;a&gt;')
    expect(html).toContain('Bren &quot;Forge&quot;')
    expect(html).toContain('Mind the sparks &amp; heat')
    expect(html).toContain('Allied (+10%)')
  })
})

describe('shopTabs', () => {
  it('renders tabs with active state and data attribute', () => {
    const html = shopTabs({
      attr: 'data-tab',
      tabs: [
        { id: 'buy', label: 'Buy', active: true },
        { id: 'sell', label: 'Sell' },
      ],
    })
    expect(html).toContain('data-tab="buy"')
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('aria-pressed="false"')
    expect(html).toContain('is-active')
    expect(html).toContain('Buy')
    expect(html).toContain('Sell')
  })
})

describe('shopCosts', () => {
  it('renders met and short cost parts', () => {
    const html = shopCosts([
      { label: '20 gold', met: true },
      { label: '2 Iron Ore', met: false },
    ])
    expect(html).toContain('cost-met')
    expect(html).toContain('cost-short')
    expect(html).toContain('20 gold')
    expect(html).toContain('2 Iron Ore')
    expect(html).toContain(' + ')
  })

  it('returns empty string for no parts', () => {
    expect(shopCosts([])).toBe('')
  })
})

describe('shopRow', () => {
  it('renders row content, actions, and reason', () => {
    const html = shopRow({
      itemId: 'torch',
      name: 'Torch',
      effect: 'Lights the dark',
      deal: '5 gold',
      held: 'Have 2',
      actions: '<button>Buy</button>',
      reason: 'Too expensive',
      disabled: true,
    })
    expect(html).toContain('db-shop-row is-disabled')
    expect(html).toContain('data-item-id="torch"')
    expect(html).toContain('Torch')
    expect(html).toContain('Lights the dark')
    expect(html).toContain('5 gold')
    expect(html).toContain('Have 2')
    expect(html).toContain('<button>Buy</button>')
    expect(html).toContain('Too expensive')
  })

  it('escapes text fields', () => {
    const html = shopRow({ itemId: 'x"y', name: '<N>', effect: 'A&B', deal: '1<2', held: 'H', reason: 'no "way"' })
    expect(html).toContain('data-item-id="x&quot;y"')
    expect(html).toContain('&lt;N&gt;')
    expect(html).toContain('A&amp;B')
    expect(html).toContain('1&lt;2')
    expect(html).toContain('no &quot;way&quot;')
  })
})

describe('shopEmpty', () => {
  it('renders escaped empty message', () => {
    expect(shopEmpty('Nothing <here>')).toContain('Nothing &lt;here&gt;')
  })
})
