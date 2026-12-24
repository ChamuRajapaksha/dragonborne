import { actionPromptView, type ActionPromptInput } from './actionPromptModel'

const PROMPT_ID = 'db-action-prompt'

export function showActionPrompt(input: ActionPromptInput): void {
  const view = actionPromptView(input)
  if (!view) {
    hideActionPrompt()
    return
  }
  let el = document.getElementById(PROMPT_ID)
  if (!el) {
    el = document.createElement('div')
    el.id = PROMPT_ID
    el.className = 'db-action-prompt'
    document.body.appendChild(el)
  }
  el.className = `db-action-prompt ${view.tone === 'warn' ? 'db-action-prompt--warn' : ''}`.trim()
  el.innerHTML = `
    <span class="db-action-prompt-key db-pixel">${escapeHtml(view.key)}</span>
    <span class="db-action-prompt-glyph" aria-hidden="true">◆</span>
    <span class="db-action-prompt-label db-pixel">${escapeHtml(view.label)}</span>
    ${view.requirement ? `<span class="db-action-prompt-req db-pixel">${escapeHtml(view.requirement)}</span>` : ''}
  `
}

export function hideActionPrompt(): void {
  document.getElementById(PROMPT_ID)?.remove()
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export { actionPromptView }