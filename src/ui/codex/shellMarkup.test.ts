import { describe, expect, it } from 'vitest'
import { CODEX_TABS } from './types'
import type { CodexTabId } from './types'
import { shellMarkup } from './shellMarkup'

describe('shellMarkup', () => {
  it('renders the parchment book with a backdrop and tab panel', () => {
    const html = shellMarkup({
      activeTab: 'pack',
      characterName: 'Bran',
      characterClass: 'Warrior',
    })
    expect(html).toContain('class="db-codex-backdrop"')
    expect(html).toContain('class="db-codex-book"')
    expect(html).toContain('role="tablist"')
    expect(html).toContain('class="db-codex-tabpanel"')
    expect(html).toContain('role="tabpanel"')
  })

  it('renders the header identity and escapes game text', () => {
    const html = shellMarkup({
      activeTab: 'character',
      characterName: 'Bran <the> Bold',
      characterClass: 'Warrior & "friend"',
    })
    expect(html).toContain('<p class="db-kicker">DragonBorne</p>')
    expect(html).toContain('<h1 class="db-codex-title">Field Journal</h1>')
    expect(html).toContain('Bran &lt;the&gt; Bold')
    expect(html).toContain('Warrior &amp; &quot;friend&quot;')
  })

  it('renders one tab per registered tab, in menu order', () => {
    const html = shellMarkup({
      activeTab: 'pack',
      characterName: 'Bran',
      characterClass: 'Warrior',
    })
    for (const tab of CODEX_TABS) {
      expect(html).toContain(`data-tab="${tab.id}"`)
      expect(html).toContain(`id="codex-tab-${tab.id}"`)
      expect(html).toContain(`aria-controls="codex-panel-${tab.id}"`)
    }
    expect(html.match(/role="tab"/g)).toHaveLength(CODEX_TABS.length)
  })

  it('marks only the active tab as selected and focusable', () => {
    const html = shellMarkup({
      activeTab: 'journal',
      characterName: 'Bran',
      characterClass: 'Warrior',
    })
    expect(html).toContain(
      `id="codex-tab-journal" aria-selected="true" aria-controls="codex-panel-journal" tabindex="0"`,
    )
    expect(html).toContain(
      `id="codex-tab-pack" aria-selected="false" aria-controls="codex-panel-pack" tabindex="-1"`,
    )
  })

  it('points the panel at the active tab', () => {
    const html = shellMarkup({
      activeTab: 'standing',
      characterName: 'Bran',
      characterClass: 'Warrior',
    })
    expect(html).toContain('id="codex-panel-standing"')
    expect(html).toContain('aria-labelledby="codex-tab-standing"')
  })

  it('renders the footer summary page and close hint', () => {
    const html = shellMarkup({
      activeTab: 'crafting',
      characterName: 'Bran',
      characterClass: 'Warrior',
    })
    const page = CODEX_TABS.findIndex((tab) => tab.id === 'crafting') + 1
    expect(html).toContain(`Page ${page} of ${CODEX_TABS.length}`)
    expect(html).toContain('data-codex-summary')
    expect(html).toContain('Switch tabs')
    expect(html).toContain('Close')
  })

  it('renders an accessible close button wired to the shell hook', () => {
    const html = shellMarkup({
      activeTab: 'pack',
      characterName: 'Bran',
      characterClass: 'Warrior',
    })
    expect(html).toContain('data-codex-close')
    expect(html).toContain('aria-label="Close journal"')
  })

  it('falls back to the first tab when given an unknown id', () => {
    const html = shellMarkup({
      activeTab: 'nope' as CodexTabId,
      characterName: 'Bran',
      characterClass: 'Warrior',
    })
    const first = CODEX_TABS[0]
    expect(html).toContain(`id="codex-tab-${first.id}" aria-selected="true"`)
    expect(html).toContain(`id="codex-panel-${first.id}"`)
  })
})
