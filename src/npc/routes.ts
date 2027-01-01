import type { TilePoint } from '../world/maps'

export interface NpcRouteStop {
  atMinute: number
  tile: TilePoint
  label: string
}

export interface NpcRoute {
  npcId: string
  areaId: string
  stops: readonly NpcRouteStop[]
}

export const NPC_ROUTES: readonly NpcRoute[] = [
  {
    npcId: 'village-smith',
    areaId: 'village',
    stops: [
      { atMinute: 0, tile: { x: 12, y: 13 }, label: 'Resting at the forge' },
      { atMinute: 360, tile: { x: 12, y: 13 }, label: 'Opening the forge' },
      { atMinute: 600, tile: { x: 9, y: 16 }, label: 'Stepping outside the forge' },
      { atMinute: 630, tile: { x: 9, y: 16 }, label: 'Air by the forge door' },
      { atMinute: 660, tile: { x: 54, y: 37 }, label: 'Checking the workbench' },
      { atMinute: 720, tile: { x: 54, y: 37 }, label: 'Workbench errand' },
      { atMinute: 750, tile: { x: 12, y: 13 }, label: 'Back at the forge' },
      { atMinute: 900, tile: { x: 12, y: 13 }, label: 'Tending the coals' },
      { atMinute: 930, tile: { x: 20, y: 34 }, label: 'Visiting the Hall' },
      { atMinute: 990, tile: { x: 20, y: 34 }, label: 'Hall errand' },
      { atMinute: 1020, tile: { x: 12, y: 13 }, label: 'Back at the forge' },
      { atMinute: 1200, tile: { x: 12, y: 13 }, label: 'Closing the forge' },
      { atMinute: 1230, tile: { x: 12, y: 13 }, label: 'Resting at the forge' },
    ],
  },
  {
    npcId: 'village-archivist',
    areaId: 'village',
    stops: [
      { atMinute: 0, tile: { x: 48, y: 4 }, label: 'Study in the Archive' },
      { atMinute: 540, tile: { x: 48, y: 4 }, label: 'Opening the Archive' },
      { atMinute: 660, tile: { x: 48, y: 7 }, label: 'Archive courtyard' },
      { atMinute: 690, tile: { x: 31, y: 6 }, label: 'Reading in the Keep' },
      { atMinute: 780, tile: { x: 31, y: 6 }, label: 'Keep errand' },
      { atMinute: 810, tile: { x: 56, y: 25 }, label: 'Browsing the Store' },
      { atMinute: 900, tile: { x: 56, y: 25 }, label: 'Store errand' },
      { atMinute: 930, tile: { x: 48, y: 4 }, label: 'Back at the Archive' },
      { atMinute: 1020, tile: { x: 48, y: 4 }, label: 'Closing the Archive' },
    ],
  },
  {
    npcId: 'village-host',
    areaId: 'village',
    stops: [
      { atMinute: 0, tile: { x: 27, y: 42 }, label: 'At the Inn' },
      { atMinute: 960, tile: { x: 27, y: 42 }, label: 'Opening the Inn' },
      { atMinute: 1080, tile: { x: 27, y: 45 }, label: 'Stepping outside the Inn' },
      { atMinute: 1110, tile: { x: 56, y: 25 }, label: 'Fetching supplies from the Store' },
      { atMinute: 1170, tile: { x: 56, y: 25 }, label: 'Store errand' },
      { atMinute: 1200, tile: { x: 27, y: 42 }, label: 'Back at the Inn' },
      { atMinute: 1320, tile: { x: 36, y: 35 }, label: 'Evening at the crossroads' },
      { atMinute: 1380, tile: { x: 36, y: 35 }, label: 'Crossroads errand' },
      { atMinute: 1410, tile: { x: 27, y: 42 }, label: 'Back at the Inn' },
    ],
  },
  {
    npcId: 'village-trader',
    areaId: 'village',
    stops: [
      { atMinute: 0, tile: { x: 56, y: 22 }, label: 'At the Store' },
      { atMinute: 420, tile: { x: 56, y: 22 }, label: 'Opening the Store' },
      { atMinute: 540, tile: { x: 56, y: 25 }, label: 'Setting out stock' },
      { atMinute: 570, tile: { x: 9, y: 16 }, label: 'Visiting the Forge' },
      { atMinute: 660, tile: { x: 9, y: 16 }, label: 'Forge errand' },
      { atMinute: 690, tile: { x: 56, y: 22 }, label: 'Back at the Store' },
      { atMinute: 780, tile: { x: 55, y: 45 }, label: 'Checking the Warehouse' },
      { atMinute: 840, tile: { x: 55, y: 45 }, label: 'Warehouse errand' },
      { atMinute: 870, tile: { x: 56, y: 22 }, label: 'Back at the Store' },
      { atMinute: 1140, tile: { x: 56, y: 22 }, label: 'Closing the Store' },
    ],
  },
  {
    npcId: 'night-watch',
    areaId: 'village',
    stops: [
      { atMinute: 0, tile: { x: 50, y: 36 }, label: 'On watch at the gate' },
      { atMinute: 60, tile: { x: 50, y: 36 }, label: 'Gate patrol' },
      { atMinute: 180, tile: { x: 20, y: 34 }, label: 'Patrol: hall yard' },
      { atMinute: 240, tile: { x: 50, y: 36 }, label: 'Back at the gate' },
      { atMinute: 300, tile: { x: 50, y: 36 }, label: 'Ending the watch' },
      { atMinute: 1200, tile: { x: 50, y: 36 }, label: 'Starting the watch' },
      { atMinute: 1260, tile: { x: 36, y: 35 }, label: 'Patrol: crossroads' },
      { atMinute: 1320, tile: { x: 2, y: 39 }, label: 'Patrol: west gate' },
      { atMinute: 1380, tile: { x: 27, y: 45 }, label: 'Patrol: inn yard' },
    ],
  },
  {
    npcId: 'forest-guide',
    areaId: 'forest',
    stops: [
      { atMinute: 0, tile: { x: 16, y: 22 }, label: 'By the fire ring' },
      { atMinute: 360, tile: { x: 16, y: 22 }, label: 'Watching the track' },
      { atMinute: 420, tile: { x: 26, y: 24 }, label: 'Walking the east track' },
      { atMinute: 540, tile: { x: 26, y: 24 }, label: 'Trailhead errand' },
      { atMinute: 600, tile: { x: 16, y: 22 }, label: 'Back at the fire ring' },
      { atMinute: 1320, tile: { x: 16, y: 22 }, label: 'Resting by the fire' },
    ],
  },
  {
    npcId: 'forest-forager',
    areaId: 'forest',
    stops: [
      { atMinute: 0, tile: { x: 20, y: 24 }, label: 'At the trailhead' },
      { atMinute: 420, tile: { x: 20, y: 24 }, label: 'Setting out at dawn' },
      { atMinute: 480, tile: { x: 3, y: 23 }, label: 'Near the cave path' },
      { atMinute: 600, tile: { x: 3, y: 23 }, label: 'Gathering by the west track' },
      { atMinute: 660, tile: { x: 50, y: 24 }, label: 'Checking the eastern grove' },
      { atMinute: 780, tile: { x: 50, y: 24 }, label: 'Grove errand' },
      { atMinute: 840, tile: { x: 20, y: 24 }, label: 'Back at the trailhead' },
      { atMinute: 1050, tile: { x: 20, y: 24 }, label: 'Sorting the morning haul' },
    ],
  },
  {
    npcId: 'plains-waystone-keeper',
    areaId: 'plains',
    stops: [
      { atMinute: 0, tile: { x: 40, y: 17 }, label: 'At the waystone' },
      { atMinute: 360, tile: { x: 40, y: 17 }, label: 'Reading the stones' },
      { atMinute: 420, tile: { x: 40, y: 20 }, label: 'Down to the crossroads' },
      { atMinute: 540, tile: { x: 2, y: 18 }, label: 'Greeting the wood road' },
      { atMinute: 660, tile: { x: 2, y: 18 }, label: 'Waystone watch' },
      { atMinute: 720, tile: { x: 61, y: 18 }, label: 'Watching the village road' },
      { atMinute: 840, tile: { x: 61, y: 18 }, label: 'Crossroads errand' },
      { atMinute: 900, tile: { x: 40, y: 17 }, label: 'Back at the waystone' },
      { atMinute: 1320, tile: { x: 40, y: 17 }, label: 'Tending the stones' },
    ],
  },
  {
    npcId: 'plains-scout',
    areaId: 'plains',
    stops: [
      { atMinute: 0, tile: { x: 45, y: 20 }, label: 'At the roadside' },
      { atMinute: 360, tile: { x: 45, y: 20 }, label: 'Taking the morning watch' },
      { atMinute: 420, tile: { x: 32, y: 20 }, label: 'Crossroads patrol' },
      { atMinute: 540, tile: { x: 32, y: 30 }, label: 'South road patrol' },
      { atMinute: 660, tile: { x: 32, y: 20 }, label: 'Back at the crossroads' },
      { atMinute: 780, tile: { x: 50, y: 20 }, label: 'Scanning the eastern grass' },
      { atMinute: 900, tile: { x: 45, y: 20 }, label: 'Back on watch' },
      { atMinute: 1140, tile: { x: 45, y: 20 }, label: 'Evening watch' },
    ],
  },
  {
    npcId: 'village-herbalist',
    areaId: 'village',
    stops: [
      { atMinute: 0, tile: { x: 3, y: 25 }, label: 'By the cottage lane' },
      { atMinute: 480, tile: { x: 3, y: 25 }, label: 'Opening her herb stall' },
      { atMinute: 540, tile: { x: 9, y: 25 }, label: 'Outside the Cottage' },
      { atMinute: 600, tile: { x: 9, y: 22 }, label: 'Checking on the cottage' },
      { atMinute: 660, tile: { x: 9, y: 25 }, label: 'Back outside the Cottage' },
      { atMinute: 720, tile: { x: 9, y: 34 }, label: 'Outside the Longhouse' },
      { atMinute: 780, tile: { x: 9, y: 31 }, label: 'Inside the Longhouse' },
      { atMinute: 840, tile: { x: 9, y: 34 }, label: 'Leaving the Longhouse' },
      { atMinute: 900, tile: { x: 3, y: 25 }, label: 'Back at the herb lane' },
      { atMinute: 1070, tile: { x: 3, y: 25 }, label: 'Sorting dried herbs' },
    ],
  },
  {
    npcId: 'village-carpenter',
    areaId: 'village',
    stops: [
      { atMinute: 0, tile: { x: 46, y: 36 }, label: 'At the timber road' },
      { atMinute: 420, tile: { x: 46, y: 36 }, label: 'Opening the workshop' },
      { atMinute: 480, tile: { x: 54, y: 37 }, label: 'At the workbench' },
      { atMinute: 600, tile: { x: 54, y: 37 }, label: 'Planing boards' },
      { atMinute: 660, tile: { x: 56, y: 25 }, label: 'Outside the Store' },
      { atMinute: 720, tile: { x: 56, y: 22 }, label: 'Delivering timber to the Store' },
      { atMinute: 780, tile: { x: 56, y: 25 }, label: 'Back outside the Store' },
      { atMinute: 840, tile: { x: 46, y: 36 }, label: 'Back at the timber road' },
      { atMinute: 1010, tile: { x: 46, y: 36 }, label: 'Stacking spare planks' },
    ],
  },
  {
    npcId: 'village-courier',
    areaId: 'village',
    stops: [
      { atMinute: 0, tile: { x: 40, y: 36 }, label: 'At the crossroads' },
      { atMinute: 540, tile: { x: 40, y: 36 }, label: 'Sorting the post' },
      { atMinute: 600, tile: { x: 36, y: 35 }, label: 'By the plains waystone' },
      { atMinute: 660, tile: { x: 50, y: 36 }, label: 'At the gate' },
      { atMinute: 720, tile: { x: 50, y: 36 }, label: 'Gate delivery' },
      { atMinute: 780, tile: { x: 27, y: 45 }, label: 'Outside the Inn' },
      { atMinute: 840, tile: { x: 27, y: 42 }, label: 'Delivering to the Inn' },
      { atMinute: 900, tile: { x: 27, y: 45 }, label: 'Leaving the Inn' },
      { atMinute: 960, tile: { x: 20, y: 34 }, label: 'Outside the Hall' },
      { atMinute: 1020, tile: { x: 40, y: 36 }, label: 'Back at the crossroads' },
      { atMinute: 1250, tile: { x: 40, y: 36 }, label: 'Locking the post bag' },
    ],
  },
]

export function getNpcRoute(areaId: string, npcId: string): NpcRoute | null {
  return NPC_ROUTES.find((route) => route.areaId === areaId && route.npcId === npcId) ?? null
}
