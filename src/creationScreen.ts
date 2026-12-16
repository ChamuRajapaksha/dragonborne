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

export function showCreationScreen(onCreated: (character: Character) => void): void {
  const overlay = document.createElement('div')
  overlay.id = 'character-creation'
  overlay.innerHTML = creationMarkup()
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