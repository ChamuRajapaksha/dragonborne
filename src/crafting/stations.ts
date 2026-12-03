import type { CraftStationId } from './types'

export interface CraftStation {
  id: CraftStationId
  name: string
  /** Shown on a locked row, e.g. "Use the Emberhold workbench". */
  requirement: string
  order: number
}

export const CRAFT_STATIONS: readonly CraftStation[] = [
  {
    id: 'hand',
    name: 'Hand',
    requirement: 'Craft anywhere',
    order: 0,
  },
  {
    id: 'workbench',
    name: 'Workbench',
    requirement: 'Use the Emberhold workbench',
    order: 1,
  },
  {
    id: 'forge',
    name: 'Forge',
    requirement: "Use Brennan's forge",
    order: 2,
  },
]

export function getCraftStation(stationId: string): CraftStation | undefined {
  return CRAFT_STATIONS.find((station) => station.id === stationId)
}
