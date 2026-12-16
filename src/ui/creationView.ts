import { CLASSES } from '../character'
import type { CharacterClass } from '../character'
import { summarizeClass } from '../character/classSummary'

export interface CreationViewOptions {
  classes: readonly CharacterClass[]
}

/** Returns the full character-creation folio markup for the overlay innerHTML. */
export function creationMarkup(options: CreationViewOptions = { classes: CLASSES }): string {
  const classes = options.classes
  const classCards = classes
    .map((c) => {
      const summary = summarizeClass(c)
      return `
          <label class="db-class-card class-option">
            <input type="radio" name="class" value="${escapeHtml(c.id)}" />
            <span class="db-class-body">
              <span class="db-class-name">${escapeHtml(c.name)}</span>
              <span class="db-class-blurb">${escapeHtml(summary.focus)} start</span>
            </span>
          </label>`
    })
    .join('')

  return `
    <form id="creation-form" class="db-folio">
      <p class="db-folio-kicker">A new tale begins</p>
      <h1 class="db-folio-title">Create your character</h1>
      <p class="db-folio-sub">Choose a name and a path. You can change course later only in story, not in stats.</p>
      <label>
        Name
        <input id="name-input" type="text" maxlength="20" autocomplete="off" placeholder="Your name" />
      </label>
      <fieldset>
        <legend>Class</legend>
        <div class="db-class-grid">
          ${classCards}
        </div>
      </fieldset>
      <p class="db-folio-error" id="creation-error" role="status" aria-live="polite"></p>
      <button type="submit">Start adventuring</button>
    </form>
  `
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
