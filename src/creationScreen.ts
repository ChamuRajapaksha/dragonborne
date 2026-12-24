import {
  CHARACTER_STYLES,
  SPRITE_FRAME_HEIGHT,
  SPRITE_FRAME_WIDTH,
  drawCharacterFrame,
} from './art/sprites'
import { createCharacter, saveCharacter } from './character'
import type { Character } from './character'
import { resetCrafting } from './crafting'
import { resetGold } from './economy'
import { resetEscorts } from './escort'
import { resetReputation } from './factions'
import { grantStartingKit, resetInventory, updateInventory } from './inventory'
import { resetOnboarding } from './onboarding'
import { resetProgression } from './progression'
import { clearCompletedQuests, clearTrackedQuest } from './story'
import { creationMarkup } from './ui/creationView'
import { clearClockSave } from './world/clockStorage'

const PORTRAIT_SCALE = 3

function paintClassPortraits(overlay: HTMLElement): void {
  if (typeof overlay.querySelectorAll !== 'function') return
  for (const card of overlay.querySelectorAll<HTMLElement>('.db-class-card')) {
    const input = typeof card.querySelector === 'function'
      ? card.querySelector<HTMLInputElement>('input[name="class"]')
      : null
    const classId = input?.value
    if (!classId || !(classId in CHARACTER_STYLES)) continue
    const canvas = document.createElement('canvas')
    if (!canvas || typeof canvas.getContext !== 'function') continue
    canvas.width = SPRITE_FRAME_WIDTH * PORTRAIT_SCALE
    canvas.height = SPRITE_FRAME_HEIGHT * PORTRAIT_SCALE
    canvas.className = 'db-class-portrait'
    canvas.setAttribute('aria-hidden', 'true')
    const ctx = canvas.getContext('2d')
    if (!ctx) continue
    ctx.imageSmoothingEnabled = false
    ctx.scale(PORTRAIT_SCALE, PORTRAIT_SCALE)
    drawCharacterFrame(ctx, 0, 0, CHARACTER_STYLES[classId], 0)
    if (typeof card.prepend === 'function') card.prepend(canvas)
    else if (typeof card.appendChild === 'function') card.appendChild(canvas)
  }
}

export function showCreationScreen(onCreated: (character: Character) => void): void {
  const overlay = document.createElement('div')
  overlay.id = 'character-creation'
  overlay.innerHTML = creationMarkup()
  paintClassPortraits(overlay)
  document.body.appendChild(overlay)

  const form = overlay.querySelector<HTMLFormElement>('#creation-form')
  if (!form) return

  const nameInput = overlay.querySelector<HTMLInputElement>('#name-input')
  const submitBtn = overlay.querySelector<HTMLButtonElement>('button[type="submit"]')
  if (nameInput && typeof nameInput.focus === 'function') nameInput.focus()

  const clearError = () => {
    const errorEl = overlay.querySelector<HTMLElement>('#creation-error')
    if (errorEl) errorEl.textContent = ''
    if (nameInput && typeof nameInput.removeAttribute === 'function') nameInput.removeAttribute('aria-invalid')
    if (nameInput && typeof nameInput.classList?.remove === 'function') nameInput.classList.remove('is-invalid')
  }

  if (nameInput && typeof nameInput.addEventListener === 'function') {
    nameInput.addEventListener('input', clearError)
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault()

    const nameInput = overlay.querySelector<HTMLInputElement>('#name-input')!
    const checked = overlay.querySelector<HTMLInputElement>('input[name="class"]:checked')
    const errorEl = overlay.querySelector<HTMLElement>('#creation-error')
    const missingName = !nameInput.value.trim()
    const missingClass = !checked
    if (missingName || missingClass) {
      if (errorEl) errorEl.textContent = 'Enter a name and choose a class.'
      if (missingName) {
        nameInput.setAttribute('aria-invalid', 'true')
        nameInput.classList.add('is-invalid')
      } else {
        nameInput.removeAttribute('aria-invalid')
        nameInput.classList.remove('is-invalid')
      }
      return
    }
    if (errorEl) errorEl.textContent = ''
    if (typeof nameInput.removeAttribute === 'function') nameInput.removeAttribute('aria-invalid')
    if (typeof nameInput.classList?.remove === 'function') nameInput.classList.remove('is-invalid')
    if (submitBtn) submitBtn.disabled = true

    const character = createCharacter(nameInput.value, checked.value)
    if (!character) {
      if (errorEl) errorEl.textContent = 'Enter a name and choose a class.'
      if (submitBtn) submitBtn.disabled = false
      return
    }

    saveCharacter(character)
    resetInventory()
    resetGold()
    resetReputation()
    resetProgression()
    resetOnboarding()
    resetEscorts()
    resetCrafting()
    clearCompletedQuests()
    clearTrackedQuest()
    clearClockSave()
    updateInventory(grantStartingKit)
    overlay.remove()
    onCreated(character)
  })
}