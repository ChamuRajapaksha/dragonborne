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
  if (nameInput && typeof nameInput.focus === 'function') nameInput.focus()

  form.addEventListener('submit', (event) => {
    event.preventDefault()

    const nameInput = overlay.querySelector<HTMLInputElement>('#name-input')!
    const checked = overlay.querySelector<HTMLInputElement>('input[name="class"]:checked')
    const errorEl = overlay.querySelector<HTMLElement>('#creation-error')
    if (!nameInput.value.trim() || !checked) {
      if (errorEl) errorEl.textContent = 'Enter a name and choose a class.'
      return
    }
    if (errorEl) errorEl.textContent = ''

    const character = createCharacter(nameInput.value, checked.value)
    if (!character) {
      if (errorEl) errorEl.textContent = 'Enter a name and choose a class.'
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