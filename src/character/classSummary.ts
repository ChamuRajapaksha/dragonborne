import type { CharacterClass } from './types'

export interface ClassSummary {
  classId: string
  name: string
  leadStat: string
  leadValue: number
  focus: string
}

const STAT_LABELS: Record<string, string> = {
  strength: 'Strength',
  agility: 'Agility',
  intellect: 'Intellect',
  vitality: 'Vitality',
  guard: 'Guard',
}

function labelFor(stat: string): string {
  return STAT_LABELS[stat] ?? stat.charAt(0).toUpperCase() + stat.slice(1)
}

export function summarizeClass(characterClass: CharacterClass): ClassSummary {
  const entries = Object.entries(characterClass.stats)
  const [leadStat, leadValue] = entries.reduce((best, current) =>
    current[1] > best[1] ? current : best,
  )

  return {
    classId: characterClass.id,
    name: characterClass.name,
    leadStat,
    leadValue,
    focus: `${labelFor(leadStat)}-led`,
  }
}
