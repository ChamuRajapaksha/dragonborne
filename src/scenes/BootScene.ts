import Phaser from 'phaser'
import { loadCharacter } from '../character'
import type { Character } from '../character'
import { hydrateCrafting } from '../crafting'
import { showCreationScreen } from '../creationScreen'
import { hydrateGold } from '../economy'
import { hydrateEscorts } from '../escort'
import { hydrateReputation } from '../factions'
import { hydrateInventory } from '../inventory'
import { hydrateOnboarding } from '../onboarding'
import { hydrateProgression } from '../progression'
import { AREAS } from '../world/areas'
import { loadProgress, migrateCaveLayout } from '../world/progress'

const artGenerators: ((scene: Phaser.Scene) => void)[] = []

export function registerArtGenerator(generator: (scene: Phaser.Scene) => void): void {
  if (!artGenerators.includes(generator)) artGenerators.push(generator)
}

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('boot')
  }

  create(): void {
    this.prepareGeneratedArt()
    migrateCaveLayout()
    hydrateInventory()
    hydrateGold()
    hydrateReputation()
    hydrateProgression()
    hydrateOnboarding()
    hydrateEscorts()
    hydrateCrafting()
    const saved = loadCharacter()
    if (saved) {
      this.gotoWorld(saved)
      return
    }

    showCreationScreen((character) => {
      this.gotoWorld(character)
    })
  }

  private prepareGeneratedArt(): void {
    if (this.registry.get('art:generated')) return
    for (const generate of artGenerators) generate(this)
    this.registry.set('art:generated', true)
  }

  private gotoWorld(character: Character): void {
    const progress = loadProgress()
    const resumable = progress && progress.areaId in AREAS ? progress : null

    this.scene.start('world', {
      character,
      areaId: resumable?.areaId,
      spawnPx: resumable ? { x: resumable.x, y: resumable.y } : undefined,
    })
  }
}
