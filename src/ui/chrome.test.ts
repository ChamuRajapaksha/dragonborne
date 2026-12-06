import { describe, expect, it } from 'vitest'
import {
  button,
  chip,
  emptyState,
  escapeHtml,
  keycap,
  panelHead,
  progressBar,
  sectionHead,
} from './chrome'

describe('escapeHtml', () => {
  it('escapes every HTML-significant character', () => {
    expect(escapeHtml(`& < > " '`)).toBe('&amp; &lt; &gt; &quot; &#39;')
  })

  it('leaves ordinary text untouched', () => {
    expect(escapeHtml('The Thornwood')).toBe('The Thornwood')
  })
})

describe('panelHead', () => {
  it('renders a title and escapes it', () => {
    const html = panelHead({ title: 'Pack <of> "things"' })
    expect(html).toContain('<div class="db-panel-head">')
    expect(html).toContain('<h2 class="db-title">Pack &lt;of&gt; &quot;things&quot;</h2>')
    expect(html).not.toContain('db-kicker')
    expect(html).not.toContain('db-subtitle')
  })

  it('renders the optional kicker, subtitle, and actions', () => {
    const html = panelHead({
      kicker: 'DragonBorne',
      title: 'Field Journal',
      subtitle: 'Bran the Warrior',
      actions: '<button>x</button>',
    })
    expect(html).toContain('<p class="db-kicker">DragonBorne</p>')
    expect(html).toContain('<p class="db-subtitle">Bran the Warrior</p>')
    expect(html).toContain('<div class="db-panel-actions"><button>x</button></div>')
  })

  it('uses the compact title size when asked', () => {
    expect(panelHead({ title: 'Pack', small: true })).toContain(
      '<h2 class="db-title db-title--sm">Pack</h2>',
    )
  })
})

describe('sectionHead', () => {
  it('renders a title without a count', () => {
    const html = sectionHead({ title: 'Available' })
    expect(html).toContain('<div class="db-section-head">')
    expect(html).toContain('<h3 class="db-section-title">Available</h3>')
    expect(html).not.toContain('db-count')
  })

  it('renders numeric and string counts', () => {
    expect(sectionHead({ title: 'Available', count: 3 })).toContain(
      '<span class="db-count">3</span>',
    )
    expect(sectionHead({ title: 'Completed', count: '2 / 7' })).toContain(
      '<span class="db-count">2 / 7</span>',
    )
  })
})

describe('chip', () => {
  it('renders a default chip and escapes the label', () => {
    const html = chip({ label: 'Neutral <tier>' })
    expect(html).toBe('<span class="db-chip"><span>Neutral &lt;tier&gt;</span></span>')
  })

  it('adds a tone modifier', () => {
    expect(chip({ label: 'Gold', tone: 'gold' })).toContain('class="db-chip db-chip--gold"')
    expect(chip({ label: 'Plain', tone: 'default' })).toContain('class="db-chip"')
    expect(chip({ label: 'Plain', tone: 'default' })).not.toContain('db-chip--')
  })

  it('renders an icon and escapes a title', () => {
    const html = chip({ label: 'Gold', icon: 'gold', title: 'a "tip"' })
    expect(html).toContain('<svg')
    expect(html).toContain('title="a &quot;tip&quot;"')
  })
})

describe('button', () => {
  it('renders a plain button by default', () => {
    expect(button({ label: 'Save' })).toBe(
      '<button class="db-button" type="button"><span>Save</span></button>',
    )
  })

  it('escapes the visible label', () => {
    expect(button({ label: 'a "b" <c>' })).toContain('<span>a &quot;b&quot; &lt;c&gt;</span>')
  })

  it('adds variant, size, and class modifiers', () => {
    const html = button({
      label: 'Craft',
      variant: 'gold',
      size: 'sm',
      className: 'craft-all',
    })
    expect(html).toContain('class="db-button db-button--gold db-button--sm craft-all"')
  })

  it('renders an icon next to the label', () => {
    const html = button({ label: 'Close', icon: 'close' })
    expect(html).toContain('<svg')
    expect(html).toContain('<span>Close</span>')
  })

  it('renders an icon-only button with an accessible name', () => {
    const html = button({ label: 'Close', icon: 'close', iconOnly: true })
    expect(html).toContain('db-button db-button--icon')
    expect(html).toContain('aria-label="Close"')
    expect(html).not.toContain('<span>Close</span>')
  })

  it('renders disabled, title, and custom type', () => {
    const html = button({ label: 'Buy', disabled: true, title: 'Not enough gold', type: 'submit' })
    expect(html).toContain('type="submit"')
    expect(html).toContain(' disabled')
    expect(html).toContain('title="Not enough gold"')
  })

  it('serializes custom attributes, skipping false and undefined', () => {
    const html = button({
      label: 'Track',
      attrs: {
        'data-action': 'track',
        'data-count': 2,
        'aria-pressed': true,
        hidden: false,
        missing: undefined,
      },
    })
    expect(html).toContain('data-action="track"')
    expect(html).toContain('data-count="2"')
    expect(html).toContain('aria-pressed')
    expect(html).toContain('aria-pressed>')
    expect(html).not.toContain('hidden')
    expect(html).not.toContain('missing')
  })
})

describe('emptyState', () => {
  it('renders and escapes a message', () => {
    expect(emptyState({ message: 'Nothing <here>' })).toBe(
      '<div class="db-empty"><span>Nothing &lt;here&gt;</span></div>',
    )
  })

  it('renders an optional icon', () => {
    expect(emptyState({ message: 'Empty', icon: 'bag' })).toContain('<svg')
  })
})

describe('progressBar', () => {
  it('renders the clamped percentage and fill width', () => {
    const html = progressBar({ ratio: 0.5 })
    expect(html).toContain('role="progressbar"')
    expect(html).toContain('aria-valuenow="50"')
    expect(html).toContain('aria-valuemin="0"')
    expect(html).toContain('aria-valuemax="100"')
    expect(html).toContain('style="width:50%"')
  })

  it('clamps out-of-range and non-finite ratios', () => {
    expect(progressBar({ ratio: 2 })).toContain('aria-valuenow="100"')
    expect(progressBar({ ratio: -1 })).toContain('aria-valuenow="0"')
    expect(progressBar({ ratio: Number.NaN })).toContain('aria-valuenow="0"')
  })

  it('renders labels and value text', () => {
    const html = progressBar({ ratio: 0.25, label: 'XP', valueText: '25 of 100' })
    expect(html).toContain('aria-label="XP"')
    expect(html).toContain('aria-valuetext="25 of 100"')
  })
})

describe('keycap', () => {
  it('renders and escapes the key', () => {
    expect(keycap('E')).toBe('<span class="db-keycap">E</span>')
    expect(keycap('<')).toBe('<span class="db-keycap">&lt;</span>')
  })
})
