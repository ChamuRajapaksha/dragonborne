import { describe, expect, it } from 'vitest'
import { CLASSES } from '../character'
import { creationMarkup } from './creationView'

describe('creationMarkup', () => {
  it('renders the folio form with class cards', () => {
    const html = creationMarkup({ classes: CLASSES })
    expect(html).toContain('id="creation-form"')
    expect(html).toContain('id="name-input"')
    expect(html).toContain('name="class"')
    expect(html).toContain('db-folio')
    expect(html).toContain('Start adventuring')
  })
})
