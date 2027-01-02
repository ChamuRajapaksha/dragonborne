import Phaser from 'phaser'
import { ensurePixelArt } from '../art'
import {
  SPRITE_DIRECTIONS,
  characterSpriteKey,
  spriteFrameIndices,
} from '../art/sprites'
import {
  createMovementState,
  movementInputFromFlags,
  resolveMovementContext,
  resolveMovementProfile,
  stepMovement,
} from '../movement'
import type { KeyFlags, MovementProfile, MovementState } from '../movement'
import {
  advanceEscort,
  canCrossPortalWithEscort,
  escortArrivalLine,
  escortHudLine,
  escortPortalWaitLine,
  getActiveEscort,
  getEscortDefinition,
  relocateEscortAfterPortal,
  setActiveEscort,
  stepFollower,
  subscribeEscorts,
} from '../escort'
import type { EscortProgress } from '../escort'
import { formatCompassReading, questCompassLine, questCompassPoint } from '../compass'
import type { Character } from '../character'
import { getClassById } from '../character'
import { formatGold, getGold, subscribeGold } from '../economy'
import {
  formatStanding,
  getAllReputation,
  subscribeReputation,
  topStanding,
} from '../factions'
import { showIntroCard } from '../introCard'
import { claimTip } from '../onboarding'
import type { OnboardingTrigger } from '../onboarding'
import { closeOnboardingHint, isOnboardingHintOpen, showOnboardingHint } from '../onboardingHint'
import { showQuestPopup, closeQuestPopup, isQuestPopupOpen } from '../questPopup'
import { openCodex, closeCodex, isCodexOpen, activeCodexTab } from '../ui/codex'
import {
  CRAFT_RECIPES,
  discoveredRecipeCount,
  getCraftingState,
  subscribeCrafting,
} from '../crafting'
import { closeTradePanel, isTradePanelOpen, showTradePanel } from '../tradePanel'
import { showSmithPanel, closeSmithPanel, isSmithPanelOpen } from '../smithPanel'
import {
  addItem,
  countItem,
  getItemById,
  getInventory,
  remainingCapacity,
  removeItemEverywhere,
  subscribeInventory,
  updateInventory,
} from '../inventory'
import type { InventoryState } from '../inventory'
import {
  characterStats,
  getLevel,
  getXp,
  levelProgress,
  MAX_LEVEL,
  subscribeProgression,
} from '../progression'
import { destroyHotbar, mountHotbar, renderHotbar } from '../hotbar'
import { destroyHudPanel, mountHudPanel, closeHudSettings, toggleHudPanelOpen, toggleHudSettings, updateHudSnapshot } from '../hudPanel'
import { standingToneFromText } from '../hud'
import type { HudSnapshot } from '../hud'
import { showToast } from '../toast'
import { subscribeUiActions } from '../ui/actions'
import { showAreaBanner } from '../ui/areaBanner'
import { hideActionPrompt, showActionPrompt } from '../ui/actionPrompt'
import type { ActionPromptInput } from '../ui/actionPromptModel'
import { getNpcById, isNpcActive } from '../story'
import type { QuestLogEntry } from '../story'
import {
  buildQuestLog,
  getCompletedQuestIds,
  getTrackedQuestId,
  reconcileTrackedQuestId,
  resolveTrackedQuest,
  setTrackedQuestId,
  trackedQuestHudLine,
} from '../story'
import { CaveDarkness } from './caveDarkness'
import { AmbientOverlay } from './ambientOverlay'
import { BakedLighting } from './bakedLighting'
import { WeatherLayer } from './weatherLayer'
import { getNpcRoute, npcPoseAt } from '../npc'
import { AREAS, getAreaById, getAreaSpawn, resolveAreaRows, tileToWorld, worldToTile } from '../world/areas'
import type { AreaDefinition, AreaRoom, AreaRoomDoor } from '../world/areas'
import type { AreaNpcMarker, AreaItemMarker, AreaPortalMarker, AreaChestMarker, AreaStationMarker } from '../world/buildArea'
import { buildChests, buildItems, buildMarkers, buildPortals, buildStations, buildTerrain } from '../world/buildArea'
import { mineHitsRemaining, oreForTile } from '../world/ore'
import { roomIdAt } from '../world/roofRules'
import type { TorchLightState } from '../world/torch'
import { TORCH_BURN_MS, burnFuel, caveLightState, formatTorchTime, isLowFuel } from '../world/torch'
import { loadTorchFuel, saveTorchFuel } from '../world/torchFuel'
import type { ClockState } from '../world/time'
import { START_MINUTES, advanceClock, formatClock, phaseAt } from '../world/time'
import type { WeatherState } from '../world/weatherSchedule'
import { advanceWeather, createWeatherState } from '../world/weatherSchedule'
import type { WeatherKind } from '../world/weather'
import { WEATHER } from '../world/weather'
import { loadClockSave, saveClockSave } from '../world/clockStorage'
import { ambientAt } from '../world/ambient'
import {
  chopFlagKey,
  clearChopFlag,
  loadProgress,
  mineFlagKey,
  saveProgress,
  setProgressFlag,
} from '../world/progress'
import {
  MINED_OUT_INDEX,
  STUMP_TILE_INDEX,
  TILE_SIZE,
  TREE_TRUNK_INDEX,
  chopHitsRemaining,
  isOreNodeTile,
  isStumpTile,
  isTreeTrunkTile,
} from '../world/tileset'
import { buildRoofs, depthForY, type AreaRoofMarker } from '../world/buildArea'
import { TreeLayer } from '../world/treeLayer'

const NEW_CHARACTER_AREA_ID = 'forest'
const INTERACT_RANGE = 55
const PORTAL_RANGE = 34
const IDLE_SAVE_SECONDS = 1.5
const UNSAVED_POINT = Number.NaN
const TORCH_FUEL_SAVE_INTERVAL_MS = 1000
const CLOCK_SAVE_INTERVAL_MS = 1000
const TORCH_ITEM_ID = 'torch'
const AXE_ITEM_ID = 'axe'
const PICKAXE_ITEM_ID = 'pickaxe'
const SAPLING_ITEM_ID = 'sapling'
const WOOD_ITEM_ID = 'wood'
const WOOD_YIELD = 3

function introFlagKey(areaId: string): string {
  return `intro:${areaId}`
}

interface Waypoint {
  label: string
  x: number
  y: number
}

function resolveAreaId(requestedAreaId?: string): string {
  const candidate = requestedAreaId ?? loadProgress()?.areaId ?? ''
  return candidate in AREAS ? candidate : NEW_CHARACTER_AREA_ID
}

interface WasdKeys {
  W: Phaser.Input.Keyboard.Key
  A: Phaser.Input.Keyboard.Key
  S: Phaser.Input.Keyboard.Key
  D: Phaser.Input.Keyboard.Key
}

/** A choppable tree trunk, located by tile so its progress can be keyed. */
interface TreeSpot {
  tileX: number
  tileY: number
  x: number
  y: number
}

/** A felled stump, located by tile so a sapling can replant it. */
interface StumpSpot {
  tileX: number
  tileY: number
  x: number
  y: number
}

/** A mineable ore node, located by tile so its progress can be keyed. */
interface OreSpot {
  tileX: number
  tileY: number
  x: number
  y: number
}

interface WorldSceneData {
  character?: Character
  areaId?: string
  spawnPx?: { x: number; y: number }
}

export default class WorldScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Sprite
  private playerBody!: Phaser.Physics.Arcade.Body
  private playerPoint: { x: number; y: number } = { x: 0, y: 0 }
  private movementState: MovementState = createMovementState()
  private activeMovementProfileId = ''
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys
  private wasd!: WasdKeys
  private shiftKey: Phaser.Input.Keyboard.Key | null = null
  private interactKey!: Phaser.Input.Keyboard.Key
  private inventoryKey!: Phaser.Input.Keyboard.Key
  private craftingKey!: Phaser.Input.Keyboard.Key
  private journalKey!: Phaser.Input.Keyboard.Key
  private reputationKey!: Phaser.Input.Keyboard.Key
  private characterKey!: Phaser.Input.Keyboard.Key
  private hotbarKeys: Phaser.Input.Keyboard.Key[] = []
  private hudToggleKey: Phaser.Input.Keyboard.Key | null = null
  private hudSettingsKey: Phaser.Input.Keyboard.Key | null = null
  private escapeKey: Phaser.Input.Keyboard.Key | null = null
  private trackedQuest: QuestLogEntry | null = null
  private waypoint: Waypoint | null = null
  private npcMarkers: AreaNpcMarker[] = []
  private roofMarkers: AreaRoofMarker[] = []
  private activeEscort: EscortProgress | null = null
  private portalMarkers: AreaPortalMarker[] = []
  /** Items lying in the area, kept live so pickups can remove them. */
  private itemMarkers: AreaItemMarker[] = []
  /** Chests in the area, kept live so opening can remove them. */
  private chestMarkers: AreaChestMarker[] = []
  /** Crafting stations placed in the area. */
  private stationMarkers: AreaStationMarker[] = []
  private terrain!: Phaser.Tilemaps.TilemapLayerBase
  private treeLayer!: TreeLayer
  /** Transient hits remaining per tree tile, keyed `"x,y"`; never persisted. */
  private chopProgress = new Map<string, number>()
  /** Transient swings remaining per ore tile, keyed `"x,y"`; never persisted. */
  private mineProgress = new Map<string, number>()
  private popupOpen = false
  private introCardOpen = false
  private onboardingOpen = false
  private tradeOpen = false
  private smithOpen = false
  private lastAreaBannerLabel: string | null = null
  private lastActionPromptKey = ''
  private hudCompassLine = ''
  private hudCompassVisible = false
  private unsubscribeInventory: (() => void) | null = null
  private unsubscribeGold: (() => void) | null = null
  private unsubscribeCrafting: (() => void) | null = null
  private unsubscribeReputation: (() => void) | null = null
  private unsubscribeProgression: (() => void) | null = null
  private unsubscribeEscorts: (() => void) | null = null
  private unsubscribeUiActions: (() => void) | null = null
  private character: Character | undefined = undefined
  private areaId = NEW_CHARACTER_AREA_ID
  private spawnPx: { x: number; y: number } | null = null
  private idleSeconds = 0
  private savedPoint: { x: number; y: number } = { x: UNSAVED_POINT, y: UNSAVED_POINT }
  private areaDef!: AreaDefinition
  private dimRects: Phaser.GameObjects.Rectangle[] = []
  private bakedLighting: BakedLighting | null = null
  private caveDarkness: CaveDarkness | null = null
  private ambientOverlay: AmbientOverlay | null = null
  private weatherLayer: WeatherLayer | null = null
  private weatherLayerHidden = true
  private weatherLayerKind: WeatherKind | null = null
  /** Remaining burn of the carried torch, in milliseconds. Persisted per save. */
  private torchFuelMs = 0
  private torchFuelSaveElapsed = 0
  private lowFuelWarned = false
  /** Absolute game time; pauses while a modal UI is open. */
  private clock: ClockState = { totalMinutes: START_MINUTES }
  private weatherSeed = 0
  private weather: WeatherState = { kind: 'clear', untilMinutes: 0, rollIndex: 0 }
  private clockSaveElapsed = 0

  constructor() {
    super('world')
  }

  init(data: WorldSceneData): void {
    this.character = data.character
    this.areaId = resolveAreaId(data.areaId)
    this.spawnPx = data.spawnPx ?? null
    this.playerPoint = { x: 0, y: 0 }
    this.movementState = createMovementState()
    this.activeMovementProfileId = ''
    this.npcMarkers = []
    this.roofMarkers = []
    this.activeEscort = null
    this.portalMarkers = []
    this.itemMarkers = []
    this.chestMarkers = []
    this.stationMarkers = []
    this.chopProgress = new Map()
    this.mineProgress = new Map()
    this.hotbarKeys = []
    this.shiftKey = null
    this.waypoint = null
    this.trackedQuest = null
    this.popupOpen = false
    this.introCardOpen = false
    this.onboardingOpen = false
    this.tradeOpen = false
    this.smithOpen = false
    this.lastAreaBannerLabel = null
    this.lastActionPromptKey = ''
    this.unsubscribeInventory = null
    this.unsubscribeGold = null
    this.unsubscribeCrafting = null
    this.unsubscribeReputation = null
    this.unsubscribeProgression = null
    this.unsubscribeEscorts = null
    this.unsubscribeUiActions = null
    this.idleSeconds = 0
    this.savedPoint = { x: UNSAVED_POINT, y: UNSAVED_POINT }
    this.dimRects = []
    this.bakedLighting = null
    this.caveDarkness = null
    this.ambientOverlay = null
    this.weatherLayer = null
    this.weatherLayerHidden = true
    this.weatherLayerKind = null
    this.hudToggleKey = null
    this.hudSettingsKey = null
    this.escapeKey = null
    this.hudCompassLine = ''
    this.hudCompassVisible = false
    this.torchFuelMs = 0
    this.torchFuelSaveElapsed = 0
    this.lowFuelWarned = false
    this.clock = { totalMinutes: START_MINUTES }
    this.weatherSeed = 0
    this.weather = { kind: 'clear', untilMinutes: 0, rollIndex: 0 }
    this.clockSaveElapsed = 0
  }

  create(): void {
    ensurePixelArt(this)

    const area = getAreaById(this.areaId)
    this.areaDef = area

    this.terrain = buildTerrain(this, area)
    this.treeLayer = new TreeLayer(this)
    this.treeLayer.build(area.id, resolveAreaRows(area))
    this.bakedLighting = new BakedLighting(this, area)
    const camera = this.cameras.main
    camera.setZoom(1)
    camera.roundPixels = true
    camera.setDeadzone(32, 24)
    this.createDimRects()

    const spawn = this.resolveSpawn(area, this.spawnPx)
    this.playerPoint = { x: spawn.x, y: spawn.y }

    const classId = this.character?.classId ?? 'warrior'
    this.player = this.add.sprite(spawn.x, spawn.y, characterSpriteKey(classId), 0)
    this.player.setOrigin(0.5, 0.8)
    this.player.setDepth(depthForY(spawn.y))
    this.player.setDisplaySize(32, 48)
    this.physics.add.existing(this.player)
    this.playerBody = this.player.body as Phaser.Physics.Arcade.Body
    this.playerBody.setSize(14, 12)
    this.playerBody.setOffset(1, 11)
    this.playerBody.setCollideWorldBounds(true)

    this.physics.add.collider(this.player, this.terrain)
    this.ensureCharacterAnimations()
    this.cursors = this.input.keyboard!.createCursorKeys()
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D') as WasdKeys
    this.shiftKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT)
    this.interactKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.E)
    this.inventoryKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.I)
    this.craftingKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.C)
    this.journalKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.J)
    this.reputationKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.F)
    this.characterKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.P)
    this.hudToggleKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.H)
    this.hudSettingsKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.G)
    this.escapeKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC)

    this.hotbarKeys = [
      Phaser.Input.Keyboard.KeyCodes.ONE,
      Phaser.Input.Keyboard.KeyCodes.TWO,
      Phaser.Input.Keyboard.KeyCodes.THREE,
      Phaser.Input.Keyboard.KeyCodes.FOUR,
      Phaser.Input.Keyboard.KeyCodes.FIVE,
      Phaser.Input.Keyboard.KeyCodes.SIX,
      Phaser.Input.Keyboard.KeyCodes.SEVEN,
      Phaser.Input.Keyboard.KeyCodes.EIGHT,
      Phaser.Input.Keyboard.KeyCodes.NINE,
    ].map((code) => this.input.keyboard!.addKey(code))

    // Space is a cursor key, but nothing in the world uses it. Leaving it
    // uncaptured lets it activate focused DOM buttons/checkboxes on its own.
    this.input.keyboard!.removeCapture(Phaser.Input.Keyboard.KeyCodes.SPACE)

    this.loadClock()
    this.activeEscort = getActiveEscort()
    const escortOverride =
      this.activeEscort?.areaId === area.id
        ? {
            [this.activeEscort.npcId]: {
              x: this.activeEscort.x,
              y: this.activeEscort.y,
            },
          }
        : undefined
    this.roofMarkers = buildRoofs(this, area)
    this.npcMarkers = buildMarkers(this, area, this.terrain, escortOverride)
    this.applyNpcRoutines()
    this.ensureCharacterAnimations()
    this.portalMarkers = buildPortals(this, area)
    this.itemMarkers = buildItems(this, area)
    this.chestMarkers = buildChests(this, area)
    this.stationMarkers = buildStations(this, area)
    this.updateRoofVisibility(this.currentRoom())
    this.updateNpcSchedule(this.currentRoom())
    this.updateDepthSort()
    this.waypoint = this.resolveWaypoint(area)

    this.applyMovementProfile(resolveMovementProfile(resolveMovementContext(this.areaId, false)))
    this.torchFuelMs = loadTorchFuel()
    this.caveDarkness =
      area.id === 'cave' ? new CaveDarkness(this, this.scale.width, this.scale.height) : null
    this.ambientOverlay = new AmbientOverlay(this, this.scale.width, this.scale.height)
    this.weatherLayer = new WeatherLayer(this, this.scale.width, this.scale.height)

    mountHudPanel(this.buildHudSnapshot())
    this.syncHud()

    mountHotbar(getInventory())
    this.unsubscribeInventory = subscribeInventory((state) => {
      renderHotbar(state)
      this.syncHud()
    })
    this.unsubscribeGold = subscribeGold(() => this.syncHud())
    this.unsubscribeCrafting = subscribeCrafting(() => this.syncHud())
    this.unsubscribeReputation = subscribeReputation(() => this.syncHud())
    this.unsubscribeProgression = subscribeProgression(() => {
      this.syncHud()
    })
    this.unsubscribeEscorts = subscribeEscorts((active) => {
      this.activeEscort = active
      this.syncHud()
    })

    this.unsubscribeUiActions = subscribeUiActions((action) => {
      if (action.type === 'toggle-hud') {
        toggleHudPanelOpen()
        return
      }
      if (action.type === 'hud-settings') {
        toggleHudSettings()
        return
      }
      if (action.type === 'codex') {
        this.handleCodexUiAction(action.tab)
      }
    })

    this.maybeShowIntroCard(area)

    this.events.once('shutdown', () => {
      this.saveCurrentProgress()
      this.unsubscribeInventory?.()
      this.unsubscribeInventory = null
      this.unsubscribeGold?.()
      this.unsubscribeGold = null
      this.unsubscribeCrafting?.()
      this.unsubscribeCrafting = null
      this.unsubscribeReputation?.()
      this.unsubscribeReputation = null
      this.unsubscribeProgression?.()
      this.unsubscribeProgression = null
      this.unsubscribeEscorts?.()
      this.unsubscribeEscorts = null
      this.unsubscribeUiActions?.()
      this.unsubscribeUiActions = null
      closeOnboardingHint()
      closeCodex()
      destroyHudPanel()
      destroyHotbar()
      for (const rect of this.dimRects) rect.destroy()
      this.dimRects = []
      saveTorchFuel(this.torchFuelMs)
      this.saveClock()
      this.bakedLighting?.destroy()
      this.bakedLighting = null
      this.caveDarkness?.destroy()
      this.caveDarkness = null
      this.ambientOverlay?.destroy()
      this.ambientOverlay = null
      this.weatherLayer?.destroy()
      this.weatherLayer = null
    })
  }

  private ensureCharacterAnimations(): void {
    const textureKeys = new Set<string>([this.player.texture.key])
    for (const marker of this.npcMarkers) textureKeys.add(marker.object.texture.key)

    for (const textureKey of textureKeys) {
      const idleKey = `${textureKey}:idle`
      if (!this.anims.exists(idleKey)) {
        this.anims.create({
          key: idleKey,
          frames: spriteFrameIndices('idle').map((frame) => ({ key: textureKey, frame })),
          frameRate: 4,
          repeat: -1,
        })
      }

      for (const direction of SPRITE_DIRECTIONS) {
        const walkKey = `${textureKey}:walk:${direction}`
        if (this.anims.exists(walkKey)) continue
        this.anims.create({
          key: walkKey,
          frames: spriteFrameIndices('walk', direction).map((frame) => ({ key: textureKey, frame })),
          frameRate: 8,
          repeat: -1,
        })
      }
    }
  }

  /**
   * A saved or portal spawn can end up inside rock after a layout change (the
   * cave was resized). Fall back to the area's default spawn when it does.
   */
  private resolveSpawn(
    area: AreaDefinition,
    requested: { x: number; y: number } | null,
  ): { x: number; y: number } {
    if (!requested) return getAreaSpawn(area)
    const tile = worldToTile(requested.x, requested.y)
    if (this.terrain.getTileAt(tile.x, tile.y)?.collides) return getAreaSpawn(area)
    return requested
  }

  private createDimRects(): void {
    for (let i = 0; i < 4; i += 1) {
      const rect = this.add
        .rectangle(0, 0, 0, 0, 0x000000, 0.45)
        .setScrollFactor(0)
        .setDepth(8)
        .setVisible(false)
      this.dimRects.push(rect)
    }
  }

  private syncAreaBanner(room: AreaRoom | null): void {
    const label = room ? `${this.areaDef.name} \u2014 ${room.name}` : this.areaDef.name
    if (label === this.lastAreaBannerLabel) return
    this.lastAreaBannerLabel = label
    showAreaBanner(label)
  }

  private currentRoom(): AreaRoom | null {
    const rooms = this.areaDef.rooms
    if (!rooms) return null
    const tx = Math.floor(this.playerPoint.x / TILE_SIZE)
    const ty = Math.floor(this.playerPoint.y / TILE_SIZE)
    for (const room of rooms) {
      if (
        tx >= room.bounds.x &&
        ty >= room.bounds.y &&
        tx < room.bounds.x + room.bounds.width &&
        ty < room.bounds.y + room.bounds.height
      ) {
        return room
      }
    }
    return null
  }

  private updateAmbient(): void {
    if (!this.ambientOverlay) return
    // The cave owns its own darkness; day/night tint never reaches underground.
    if (this.areaId === 'cave') {
      this.ambientOverlay.hide()
      return
    }
    this.ambientOverlay.update(ambientAt(this.clock.totalMinutes))
  }

  /** Hides interior floors, chests and stations unless the player is inside. */
  private updateRoofVisibility(room: AreaRoom | null): void {
    for (const roof of this.roofMarkers) {
      const open = room?.id === roof.roomId
      roof.object.setVisible(!open)
      for (const wall of roof.walls) wall.setVisible(!open)
      for (const facade of roof.facades) facade.setVisible(!open)
    }
    for (const marker of this.chestMarkers) {
      marker.object.setVisible(marker.roomId === null || marker.roomId === room?.id)
    }
    for (const marker of this.stationMarkers) {
      const visible = marker.roomId === null || marker.roomId === room?.id
      marker.object.setVisible(visible)
      marker.label.setVisible(visible)
    }
  }

  /** Places routed NPCs at the clock-driven pose for the current moment. */
  private applyNpcRoutines(): void {
    const area = getAreaById(this.areaId)
    const rows = resolveAreaRows(area)
    for (const marker of this.npcMarkers) {
      if (this.activeEscort?.npcId === marker.npcId) continue
      const route = getNpcRoute(area.id, marker.npcId)
      if (!route) continue
      const pose = npcPoseAt(route, rows, area.rooms ?? [], this.clock.totalMinutes)
      marker.motion = pose
      marker.roomId = roomIdAt(area.rooms ?? [], pose.tile.x, pose.tile.y)
      marker.object.setPosition(pose.x, pose.y)
      marker.body.reset(pose.x, pose.y)
      marker.label.setPosition(pose.x, pose.y + 14)
      marker.x = pose.x
      marker.y = pose.y
    }
  }

  /** Steers routed NPCs along their clock-driven path each frame. */
  private updateNpcRoutines(): void {
    const area = getAreaById(this.areaId)
    const rows = resolveAreaRows(area)
    for (const marker of this.npcMarkers) {
      if (this.activeEscort?.npcId === marker.npcId) continue
      const route = getNpcRoute(area.id, marker.npcId)
      if (!route) continue
      const pose = npcPoseAt(route, rows, area.rooms ?? [], this.clock.totalMinutes)
      marker.motion = pose
      marker.roomId = roomIdAt(area.rooms ?? [], pose.tile.x, pose.tile.y)
      marker.body.reset(pose.x, pose.y)
      if (!pose.doorJump) marker.body.setVelocity(pose.vx, pose.vy)
      marker.object.setPosition(pose.x, pose.y)
      marker.label.setPosition(pose.x, pose.y + 14)
      marker.x = pose.x
      marker.y = pose.y
    }
  }

  /** Hides and reveals NPC markers by schedule and by whether they are indoors. */
  private updateNpcSchedule(room: AreaRoom | null): void {
    for (const marker of this.npcMarkers) {
      const npc = getNpcById(marker.npcId)
      const active = npc ? isNpcActive(npc, this.clock.totalMinutes) : false
      marker.scheduleActive = active
      const escorted = this.activeEscort?.npcId === marker.npcId
      const indoorsElsewhere = marker.roomId !== null && marker.roomId !== room?.id
      const visible = active && (!indoorsElsewhere || escorted)
      if (marker.object.visible === visible) continue
      marker.object.setVisible(visible)
      marker.label.setVisible(visible)
    }
  }

  private updateWeatherLayer(room: AreaRoom | null): void {
    if (!this.weatherLayer) return

    // Rain, fog, and flashes are weather you can only see under open sky.
    if (this.areaId === 'cave' || room !== null) {
      if (!this.weatherLayerHidden) {
        this.weatherLayer.hide()
        this.weatherLayerHidden = true
      }
      return
    }

    if (this.weatherLayerHidden || this.weatherLayerKind !== this.weather.kind) {
      this.weatherLayer.setWeather(this.weather.kind)
      this.weatherLayerHidden = false
      this.weatherLayerKind = this.weather.kind
    }
  }

  private updateRoomDim(room: AreaRoom | null): void {
    const [top, bottom, left, right] = this.dimRects
    if (!room) {
      for (const rect of this.dimRects) rect.setVisible(false)
      return
    }
    const cam = this.cameras.main
    const b = room.bounds
    const rx1 = b.x * TILE_SIZE - cam.scrollX
    const ry1 = b.y * TILE_SIZE - cam.scrollY
    const rw = b.width * TILE_SIZE
    const rh = b.height * TILE_SIZE
    const w = this.scale.width
    const h = this.scale.height

    top.setPosition(w / 2, ry1 / 2).setSize(w, Math.max(0, ry1)).setVisible(true)
    bottom
      .setPosition(w / 2, ry1 + rh + Math.max(0, h - (ry1 + rh)) / 2)
      .setSize(w, Math.max(0, h - (ry1 + rh)))
      .setVisible(true)
    left.setPosition(rx1 / 2, h / 2).setSize(Math.max(0, rx1), h).setVisible(true)
    right
      .setPosition(rx1 + rw + Math.max(0, w - (rx1 + rw)) / 2, h / 2)
      .setSize(Math.max(0, w - (rx1 + rw)), h)
      .setVisible(true)
  }

  private findDoor(): { door: AreaRoomDoor; room: AreaRoom } | null {
    const rooms = this.areaDef.rooms
    if (!rooms) return null
    for (const room of rooms) {
      for (const door of room.doors) {
        const dx = (door.x * TILE_SIZE + TILE_SIZE / 2) - this.playerPoint.x
        const dy = (door.y * TILE_SIZE + TILE_SIZE / 2) - this.playerPoint.y
        if (Math.sqrt(dx * dx + dy * dy) <= INTERACT_RANGE) {
          return { door, room }
        }
      }
    }
    return null
  }

  private useDoor(entry: { door: AreaRoomDoor; room: AreaRoom }): void {
    const room = this.currentRoom()
    if (room) {
    this.teleportTo(tileToWorld(entry.door.outside))
      this.refreshHudAreaName()
      this.updateRoofVisibility(this.currentRoom())
      this.updateNpcSchedule(this.currentRoom())
      return
    }
    this.teleportTo(tileToWorld(entry.room.spawn))
    this.refreshHudAreaName()
    this.updateRoofVisibility(this.currentRoom())
    this.updateNpcSchedule(this.currentRoom())
  }

  private teleportTo(point: { x: number; y: number }): void {
    this.saveCurrentProgress()
    this.player.setPosition(point.x, point.y)
    this.playerPoint = { x: point.x, y: point.y }
    this.playerBody.setVelocity(0, 0)
    this.cameras.main.centerOn(point.x, point.y)
    this.saveCurrentProgress()
  }

  private refreshHudAreaName(): void {
    this.syncHud()
  }

  private buildHudSnapshot(): HudSnapshot {
    const character = this.character
    const className = character ? (getClassById(character.classId)?.name ?? 'Unknown') : 'Unknown'
    const name = character?.name ?? ''
    const xp = getXp()
    const progress = levelProgress(xp)
    const levelText =
      progress.level >= MAX_LEVEL ? `Lv ${progress.level} Â· MAX` : `Lv ${progress.level} Â· ${progress.current}/${progress.needed} XP`
    const xpDetail =
      progress.level >= MAX_LEVEL ? 'Max level' : `${progress.remaining} XP to next level`
    const selectedStack = getInventory().hotbar[getInventory().selectedHotbarSlot]
    const selectedItem = selectedStack ? getItemById(selectedStack.itemId) : undefined
    const selectedText =
      !selectedStack || !selectedItem
        ? 'Selected: nothing'
        : `Selected: ${selectedItem.name}${selectedStack.quantity > 1 ? ` Ã— ${selectedStack.quantity}` : ''}`
    const top = topStanding(getAllReputation())
    const standingText = top
      ? `Standing: ${formatStanding(top.factionId, top.value)}`
      : 'Standing: Neutral'
    const escortText = (() => {
      const escort = this.activeEscort
      const definition = escort ? getEscortDefinition(escort.escortId) : null
      const npcName = definition ? getNpcById(definition.npcId)?.name : undefined
      return escortHudLine(escort, definition, npcName)
    })()
    const torchText =
      this.areaId === 'cave'
        ? this.torchHudText()
        : this.torchCount() === 0
          ? 'Torch: none'
          : `Torch: ${formatTorchTime(this.torchFuelMs)}`
    const discovered = discoveredRecipeCount(getCraftingState())
    const craftedText =
      discovered === 0
        ? 'Crafted: none'
        : `Crafted: ${discovered}/${CRAFT_RECIPES.length}`
    const stats = character
      ? characterStats(character, getInventory(), getLevel())
      : {}
    const waypointText = this.waypoint
      ? formatCompassReading(this.waypoint, this.playerPoint)
      : ''
    const gold = getGold()
    const room = this.currentRoom()
    const clock = formatClock(this.clock)
    const phase = phaseAt(this.clock.totalMinutes)
    const underground = this.areaId === 'cave'
    const weather = underground ? 'underground' : this.weather.kind
    const trackedQuestText = this.trackedQuest ? trackedQuestHudLine(this.trackedQuest) : ''
    return {
      name,
      className,
      levelText,
      xpRatio: progress.ratio,
      xpDetail,
      goldText: formatGold(gold),
      areaText: room ? `${this.areaDef.name} â€” ${room.name}` : this.areaDef.name,
      waypointText,
      clockText: `${clock} Â· ${phase}`,
      weatherText: `Weather: ${weather}`,
      selectedText,
      standingText,
      trackedQuestText,
      compassText: this.hudCompassLine,
      compassVisible: this.hudCompassVisible,
      escortText,
      torchText,
      torchVisible: this.areaId === 'cave' || this.torchCount() > 0,
      craftedText,
      stats,
      detail: {
        level: {
          value: progress.level,
          max: MAX_LEVEL,
          currentXp: progress.current,
          neededXp: progress.needed,
          remainingXp: progress.remaining,
          maxLevel: progress.level >= MAX_LEVEL,
        },
        wallet: { gold, text: formatGold(gold) },
        world: {
          area: this.areaDef.name,
          room: room ? room.name : null,
          clock,
          phase,
          weather,
          underground,
        },
        objective: {
          title: this.trackedQuest ? this.trackedQuest.quest.title : '',
          detail: trackedQuestText,
          compass: this.hudCompassLine,
          compassVisible: this.hudCompassVisible,
          waypoint: waypointText,
        },
        status: {
          standing: standingText,
          standingTone: standingToneFromText(standingText),
          escort: escortText,
          torch: torchText,
          crafted: craftedText,
          stats,
        },
        hotbar: {
          slot: getInventory().selectedHotbarSlot,
          itemName: selectedItem ? selectedItem.name : null,
          quantity: selectedStack ? selectedStack.quantity : 0,
        },
      },
    }
  }

  private syncHud(): void {
    this.refreshTrackedQuestState()
    this.refreshQuestCompassState()
    updateHudSnapshot(this.buildHudSnapshot())
  }

  private refreshTrackedQuestState(): void {
    if (!this.character) {
      this.trackedQuest = null
      return
    }
    const completedIds = getCompletedQuestIds()
    const entries = buildQuestLog(
      this.character.classId,
      characterStats(this.character, getInventory(), getLevel()),
      completedIds,
      getAllReputation(),
    )
    const trackedId = getTrackedQuestId()
    const entry = resolveTrackedQuest(entries, trackedId)
    this.trackedQuest = entry
    const reconciled = reconcileTrackedQuestId(entries, trackedId)
    if (reconciled !== trackedId) {
      setTrackedQuestId(reconciled)
      if (trackedId && completedIds.includes(trackedId)) {
        showToast('Tracked quest complete')
      }
    }
  }

  private refreshQuestCompassState(): void {
    const entry = this.trackedQuest
    const point = entry
      ? questCompassPoint(
          entry.quest,
          this.areaId,
          entry.npcName,
          this.npcMarkers.find((marker) => marker.npcId === entry.quest.npcId) ?? null,
        )
      : null
    const line = questCompassLine(point, this.playerPoint)
    this.hudCompassLine = line
    this.hudCompassVisible = line.length > 0
  }

  private resolveWaypoint(area: AreaDefinition): Waypoint | null {
    const targetAreaId = area.waypointAreaId
    if (!targetAreaId) return null

    const portal = this.portalMarkers.find((marker) => marker.toAreaId === targetAreaId)
    if (!portal) return null

    return { label: portal.toAreaName, x: portal.x, y: portal.y }
  }

  private maybeShowIntroCard(area: AreaDefinition): void {
    const intro = area.intro
    const introSeen = !intro || loadProgress()?.flags[introFlagKey(area.id)] === true
    if (introSeen) {
      this.maybeShowOnboarding({ kind: 'area', areaId: area.id })
      return
    }

    this.popupOpen = true
    this.introCardOpen = true

    showIntroCard(intro, () => {
      this.introCardOpen = false
      this.popupOpen = false
      setProgressFlag(introFlagKey(area.id), true)
      this.maybeShowOnboarding({ kind: 'area', areaId: area.id })
    })
  }

  /** Shows at most one first-time tip, and never while another UI is in the way. */
  private maybeShowOnboarding(trigger: OnboardingTrigger): void {
    if (this.popupOpen || this.onboardingOpen) return

    const tip = claimTip(trigger)
    if (!tip) return

    this.onboardingOpen = true
    showOnboardingHint(tip, () => {
      this.onboardingOpen = false
    })
  }

  private torchCount(state: InventoryState = getInventory()): number {
    return (
      countItem(state, TORCH_ITEM_ID, 'hotbar') + countItem(state, TORCH_ITEM_ID, 'slots')
    )
  }

  private torchLightState(): TorchLightState {
    return caveLightState(
      this.torchCount(),
      this.torchFuelMs,
      this.selectedHotbarItemId() ?? null,
      TORCH_ITEM_ID,
    )
  }

  private torchHudText(): string {
    if (this.torchCount() === 0 || this.torchFuelMs <= 0) return 'Torch: none'
    if (this.selectedHotbarItemId() !== TORCH_ITEM_ID) return 'Torch: stowed (select to widen)'
    return `Torch: ${formatTorchTime(this.torchFuelMs)}`
  }

  // Torch HUD text is computed in buildHudSnapshot(); no separate Phaser row.

  /**
   * A carried torch lights itself in the cave and burns only while the player
   * holds one and no panel pauses play. Selecting it widens the light; a fresh
   * pickup relights a dead torch. The overlay follows whichever radius applies.
   */
  private updateTorch(delta: number): void {
    const inCave = this.areaId === 'cave'
    const held = this.torchCount()
    const paused = this.popupOpen

    if (inCave && held > 0 && this.torchFuelMs <= 0) {
      this.torchFuelMs = TORCH_BURN_MS
      this.lowFuelWarned = false
    }

    if (inCave && held > 0 && !paused) {
      const result = burnFuel(this.torchFuelMs, delta)
      this.torchFuelMs = result.fuelMs

      if (result.burnedOut) {
        this.extinguishTorch()
      } else if (isLowFuel(this.torchFuelMs) && !this.lowFuelWarned) {
        this.lowFuelWarned = true
        showToast('Torch burning low: under 10s')
      }
    }

    if (inCave) this.persistTorchFuel(delta)
    this.syncHud()

    if (inCave) {
      this.caveDarkness?.update(
        this.cameras.main,
        this.playerPoint.x,
        this.playerPoint.y,
        this.torchLightState(),
      )
    } else {
      this.caveDarkness?.hide()
    }
  }

  private persistTorchFuel(delta: number): void {
    this.torchFuelSaveElapsed += delta
    if (this.torchFuelSaveElapsed < TORCH_FUEL_SAVE_INTERVAL_MS) return

    this.torchFuelSaveElapsed = 0
    saveTorchFuel(this.torchFuelMs)
  }

  /** Consumes the spent torch, relighting the next one or reporting the dark. */
  private extinguishTorch(): void {
    let remaining = 0
    updateInventory((current) => {
      const result = removeItemEverywhere(current, TORCH_ITEM_ID, 1)
      remaining = this.torchCount(result.state)
      return result.state
    })

    if (remaining > 0) {
      this.torchFuelMs = TORCH_BURN_MS
      this.lowFuelWarned = false
      showToast('Another torch is lit')
    } else {
      this.torchFuelMs = 0
      showToast('Your torch has gone out')
    }

    this.torchFuelSaveElapsed = 0
    saveTorchFuel(this.torchFuelMs)
  }

  /** Restores the clock + weather schedule, or starts a fresh seeded one. */
  private loadClock(): void {
    const saved = loadClockSave()
    if (saved) {
      this.clock = { totalMinutes: saved.totalMinutes }
      this.weatherSeed = saved.seed
      this.weather = {
        kind: saved.weather,
        untilMinutes: saved.weatherUntilMinutes,
        rollIndex: saved.weatherRollIndex,
      }
      return
    }

    // A fresh clock starts at Day 1, 08:00 in clear weather. The seed is only
    // written on the next save, so a reload before that simply re-rolls it.
    this.clock = { totalMinutes: START_MINUTES }
    this.weatherSeed = Math.floor(Math.random() * 0x100000000) >>> 0
    this.weather = createWeatherState(this.weatherSeed, this.clock.totalMinutes)
  }

  private saveClock(): void {
    saveClockSave({
      totalMinutes: this.clock.totalMinutes,
      seed: this.weatherSeed,
      weather: this.weather.kind,
      weatherUntilMinutes: this.weather.untilMinutes,
      weatherRollIndex: this.weather.rollIndex,
    })
  }

  /** Batches the clock save to once a second instead of every frame. */
  private persistClock(delta: number): void {
    this.clockSaveElapsed += delta
    if (this.clockSaveElapsed < CLOCK_SAVE_INTERVAL_MS) return

    this.clockSaveElapsed = 0
    this.saveClock()
  }

  applyMovementProfile(profile: MovementProfile): void {
    if (this.activeMovementProfileId === profile.id) return
    this.activeMovementProfileId = profile.id
    this.cameras.main.startFollow(this.player, true, profile.cameraLerpX, profile.cameraLerpY)
  }

  readKeyFlags(): KeyFlags {
    return {
      left: this.cursors.left.isDown || this.wasd.A.isDown,
      right: this.cursors.right.isDown || this.wasd.D.isDown,
      up: this.cursors.up.isDown || this.wasd.W.isDown,
      down: this.cursors.down.isDown || this.wasd.S.isDown,
      sprint: this.shiftKey?.isDown ?? false,
    }
  }

  update(_time: number, delta: number): void {
    this.syncTradeFlag()
    this.syncSmithFlag()
    this.syncOnboardingFlag()
    this.syncPopupOpen()

    // Time and weather pause behind any modal UI, exactly like movement.
    if (!this.popupOpen) {
      this.clock = advanceClock(this.clock, delta)
      const weatherResult = advanceWeather(
        this.weatherSeed,
        this.weather,
        this.clock.totalMinutes,
      )
      this.weather = weatherResult.state
      if (weatherResult.changed) {
        showToast(`The weather turns: ${WEATHER[this.weather.kind].label}`)
      }
    }
    this.persistClock(delta)
    this.syncHud()

    const currentRoom = this.currentRoom()
    this.syncAreaBanner(currentRoom)
    this.updateRoomDim(currentRoom)
    this.updateAmbient()
    this.updateWeatherLayer(currentRoom)
    this.weatherLayer?.update(delta)

    const input = movementInputFromFlags(this.readKeyFlags())
    const panelsOpen = this.popupOpen
    const escortActive = this.activeEscort !== null
    const profile = resolveMovementProfile(resolveMovementContext(this.areaId, escortActive))
    this.applyMovementProfile(profile)
    this.movementState = stepMovement(this.movementState, input, profile, delta / 1000, !panelsOpen)
    this.playerBody.setVelocity(this.movementState.vx, this.movementState.vy)
    this.playerPoint = { x: this.player.x, y: this.player.y }
    this.updateNpcRoutines()
    this.updateEscortFollower(delta)
    this.updateCharacterAnimations()
    this.updateDepthSort()
    this.checkEscortArrival()
    this.updateTorch(delta)
    this.selectHotbarSlotFromKeys()
    this.trackIdleSave(delta)
    this.syncHud()
    const postMoveRoom = this.currentRoom()
    this.syncAreaBanner(postMoveRoom)
    this.updateRoomDim(postMoveRoom)
    this.updateRoofVisibility(postMoveRoom)
    this.updateNpcSchedule(postMoveRoom)

    const portal = this.findPortalUnderfoot()
    const nearest = this.findNearestNpc()
    const nearestStation = this.findNearestStation()
    const nearestItem = this.findNearestItem()
    const nearestChest = this.findNearestChest()
    const nearestTree = this.findNearestTree()
    const nearestStump = this.findNearestStump()
    const nearestOre = this.findNearestOre()
    const nearestNpc = nearest ? getNpcById(nearest.npcId) : undefined
    const doorEntry = this.findDoor()

    if (nearest) {
      this.maybeShowOnboarding({ kind: 'npc', npcId: nearest.npcId })
    }
    if (nearestTree) {
      this.maybeShowOnboarding({ kind: 'tree', areaId: this.areaId })
    }

    const interactPressed = Phaser.Input.Keyboard.JustDown(this.interactKey)
    const inventoryPressed = Phaser.Input.Keyboard.JustDown(this.inventoryKey)
    const craftingPressed = Phaser.Input.Keyboard.JustDown(this.craftingKey)
    const journalPressed = Phaser.Input.Keyboard.JustDown(this.journalKey)
    const reputationPressed = Phaser.Input.Keyboard.JustDown(this.reputationKey)
    const characterPressed = Phaser.Input.Keyboard.JustDown(this.characterKey)
    const hudPressed = this.hudToggleKey ? Phaser.Input.Keyboard.JustDown(this.hudToggleKey) : false
    const hudSettingsPressed = this.hudSettingsKey ? Phaser.Input.Keyboard.JustDown(this.hudSettingsKey) : false
    const escapePressed = this.escapeKey ? Phaser.Input.Keyboard.JustDown(this.escapeKey) : false

    if (hudPressed) toggleHudPanelOpen()
    if (hudSettingsPressed) toggleHudSettings()

    // Blocking overlays handle Escape themselves (the shared modal helper stops
    // the event before Phaser sees it). This covers the non-modal UI instead.
    if (escapePressed) {
      if (this.onboardingOpen) closeOnboardingHint()
      else closeHudSettings()
    }

    if (inventoryPressed && (isCodexOpen() || (!this.popupOpen && !this.introCardOpen))) {
      this.toggleCodexTab('pack')
    }

    if (craftingPressed && (isCodexOpen() || (!this.popupOpen && !this.introCardOpen))) {
      this.toggleCodexTab('crafting')
    }

    if (journalPressed && (isCodexOpen() || (!this.popupOpen && !this.introCardOpen))) {
      this.toggleCodexTab('journal')
    }

    if (
      reputationPressed &&
      (isCodexOpen() || (!this.popupOpen && !this.introCardOpen))
    ) {
      this.toggleCodexTab('standing')
    }

    if (characterPressed && (isCodexOpen() || (!this.popupOpen && !this.introCardOpen))) {
      this.toggleCodexTab('character')
    }

    if (portal && interactPressed && !this.popupOpen) {
      this.usePortal(portal)
      return
    }
    if (doorEntry && interactPressed && !this.popupOpen) {
      this.useDoor(doorEntry)
      return
    }

    if (portal) {
      this.syncActionPrompt({ action: 'Travel to', target: portal.toAreaName })
    } else if (doorEntry) {
      if (currentRoom) {
        this.syncActionPrompt({ action: 'Leave', target: currentRoom.name })
      } else {
        const roomName = doorEntry.room.name.replace('The ', '')
        this.syncActionPrompt({ action: 'Enter', target: roomName })
      }
    } else if (nearest) {
      this.syncActionPrompt({ action: 'Talk to', target: nearestNpc?.name ?? nearest.npcId })
    } else if (nearestStation) {
      this.syncActionPrompt({ action: 'Use', target: nearestStation.name.toLowerCase() })
    } else if (nearestItem) {
      const label =
        nearestItem.quantity > 1
          ? `${nearestItem.name} \u00d7 ${nearestItem.quantity}`
          : nearestItem.name
      this.syncActionPrompt({ action: 'Pick up', target: label })
    } else if (nearestChest) {
      this.syncActionPrompt({ action: 'Open', target: 'chest' })
    } else if (nearestTree) {
      const hasAxe = this.selectedHotbarItemId() === AXE_ITEM_ID
      this.syncActionPrompt(
        hasAxe
          ? { action: 'Chop', target: 'tree' }
          : { action: 'Chop', target: 'tree', requirement: 'Need an axe', tone: 'warn' },
      )
    } else if (nearestStump) {
      const hasSapling = this.selectedHotbarItemId() === SAPLING_ITEM_ID
      this.syncActionPrompt(
        hasSapling
          ? { action: 'Plant', target: 'sapling' }
          : { action: 'Plant', target: 'sapling', requirement: 'Need a sapling', tone: 'warn' },
      )
    } else if (nearestOre) {
      const hasPickaxe = this.selectedHotbarItemId() === PICKAXE_ITEM_ID
      this.syncActionPrompt(
        hasPickaxe
          ? { action: 'Mine', target: 'ore' }
          : { action: 'Mine', target: 'ore', requirement: 'Need a pickaxe', tone: 'warn' },
      )
    } else {
      this.syncActionPrompt(null)
    }

    if (this.popupOpen) this.syncActionPrompt(null)

    // Walk-away closes NPC quest popups, but never the codex or shops.
    if (this.popupOpen && !this.introCardOpen && !this.tradeOpen && !this.smithOpen && !isCodexOpen() && !nearestNpc) {
      closeQuestPopup()
      this.popupOpen = false
      this.syncHud()
    }

    // The trade panel closes on walk-away like the quest popup, but only for
    // itself â€” standing at a quest NPC must not dismiss an open trade panel
    // that was somehow left open.
    if (this.tradeOpen && !nearestNpc) {
      closeTradePanel()
      this.tradeOpen = false
      this.popupOpen = false
    }

    // Walk-away closes the shop and the quest popup layered on top of it, so
    // Brennan's jobs list never outlives the visit that opened it.
    if (this.smithOpen && !nearestNpc) {
      closeSmithPanel()
      closeQuestPopup()
      this.smithOpen = false
      this.popupOpen = false
    }

    if (nearestNpc && this.character && interactPressed && !this.popupOpen) {
      if (nearestNpc.service === 'trade') {
        showTradePanel(nearestNpc)
        this.popupOpen = true
        this.tradeOpen = true
      } else if (nearestNpc.service === 'smith') {
        // Same stat snapshot reasoning as the quest popup: the pack cannot be
        // opened over the shop, so gear bonuses cannot change mid-visit.
        showSmithPanel(
          nearestNpc,
          this.character.classId,
          characterStats(this.character, getInventory(), getLevel()),
        )
        this.popupOpen = true
        this.smithOpen = true
      } else {
        // Gear must be able to unlock stat-gated quests â€” the popup never shows
        // while the inventory is open, so this snapshot cannot go stale.
        showQuestPopup(
          nearestNpc,
          this.character.classId,
          characterStats(this.character, getInventory(), getLevel()),
          { areaId: this.areaId, ...this.playerPoint },
        )
        this.popupOpen = true
      }
    } else if (nearestStation && interactPressed && !this.popupOpen) {
      this.toggleCodexTab('crafting', ['hand', 'workbench'])
    } else if (nearestItem && interactPressed && !this.popupOpen) {
      this.pickupItem(nearestItem)
    } else if (nearestChest && interactPressed && !this.popupOpen) {
      this.openChest(nearestChest)
    } else if (nearestTree && interactPressed && !this.popupOpen) {
      this.chopTree(nearestTree)
    } else if (nearestStump && interactPressed && !this.popupOpen) {
      this.replantStump(nearestStump)
    } else if (nearestOre && interactPressed && !this.popupOpen) {
      this.mineOre(nearestOre)
    }
  }

  /**
   * Picks the stack up into the hotbar first so the result is visible without
   * opening the panel, then into the pack. Whatever does not fit stays on the
   * ground â€” the marker keeps the remainder.
   */
  private pickupItem(marker: AreaItemMarker): void {
    let gained = 0
    let remainder = 0

    updateInventory((current) => {
      const intoHotbar = addItem(current, marker.itemId, marker.quantity, 'hotbar')
      const result =
        intoHotbar.remainder > 0
          ? addItem(intoHotbar.state, marker.itemId, intoHotbar.remainder, 'slots')
          : intoHotbar
      gained = marker.quantity - result.remainder
      remainder = result.remainder
      return result.state
    })

    if (remainder > 0) showToast('Your pack is full')
    if (gained <= 0) return

    marker.quantity -= gained
    // Partial pickup: the rest stays on the ground and the flag stays unset.
    if (marker.quantity > 0) return

    if (marker.flagKey) setProgressFlag(marker.flagKey)
    this.popPickup(marker.object)
    this.itemMarkers = this.itemMarkers.filter((entry) => entry !== marker)
  }

  private openChest(marker: AreaChestMarker): void {
    if (marker.loot.length === 0) {
    if (marker.flagKey) setProgressFlag(marker.flagKey)
    this.popPickup(marker.object)
    this.chestMarkers = this.chestMarkers.filter((entry) => entry !== marker)
    showToast('Empty chest')
    return
  }

    let allGained = true
    for (const loot of marker.loot) {
      const quantity = loot.quantity ?? 1
      if (!this.canHoldItem(loot.itemId, quantity)) {
        allGained = false
      }
    }

    if (!allGained) {
      showToast('Your pack is full')
      return
    }

    for (const loot of marker.loot) {
      const quantity = loot.quantity ?? 1
      this.grantItem(loot.itemId, quantity)
      const name = getItemById(loot.itemId)?.name ?? loot.itemId
      showToast(`+${quantity} ${name}`)
    }

    if (marker.chestId.startsWith('cave-vault-')) {
      const total = marker.loot.reduce((sum, loot) => sum + (loot.quantity ?? 1), 0)
      showToast(`Dungeon chest opened · ${total} items`)
    }

    if (marker.flagKey) setProgressFlag(marker.flagKey)
    this.popPickup(marker.object)
    this.chestMarkers = this.chestMarkers.filter((entry) => entry !== marker)
  }

  private playInteractionPulse(): void {
    this.tweens.killTweensOf(this.player)
    const scaleX = this.player.scaleX
    const scaleY = this.player.scaleY
    this.tweens.add({
      targets: this.player,
      scaleX: scaleX * 0.9,
      scaleY: scaleY * 1.08,
      duration: 70,
      ease: 'Quad.easeOut',
      yoyo: true,
      onComplete: () => this.player.setScale(scaleX, scaleY),
    })
  }

  private popPickup(object: Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform): void {
    this.playInteractionPulse()
    this.tweens.killTweensOf(object)
    this.tweens.add({
      targets: object,
      y: '-=6',
      alpha: 0,
      duration: 140,
      ease: 'Quad.easeIn',
      onComplete: () => object.destroy(),
    })
  }

  /** Same DOM-existence reconciliation as the codex, for the trader. */
  private syncTradeFlag(): void {
    if (!this.tradeOpen || isTradePanelOpen()) return
    this.tradeOpen = false
    this.popupOpen = false
  }

  /** Same DOM-existence reconciliation again, for the smith ï¿½ Close button. */
  private syncSmithFlag(): void {
    if (!this.smithOpen || isSmithPanelOpen()) return
    this.smithOpen = false
    this.popupOpen = false
  }

  /**
   * Derives the aggregate "a menu is open" flag from DOM presence each frame.
   * Escape can close an overlay without the scene initiating it, so trusting the
   * individual flags alone could leave movement and the clock paused forever.
   */
  private syncPopupOpen(): void {
    this.popupOpen =
      isCodexOpen() ||
      this.tradeOpen ||
      this.smithOpen ||
      this.introCardOpen ||
      isQuestPopupOpen()
  }

  private codexContext(
    availableStations: readonly import('../crafting/types').CraftStationId[] = ['hand'],
  ): { character: import('../character').Character; availableStations: readonly import('../crafting/types').CraftStationId[] } | null {
    if (!this.character) return null
    return { character: this.character, availableStations }
  }

  private handleCodexUiAction(tab: import('../ui/codex/types').CodexTabId): void {
    if (this.introCardOpen) return
    const ctx = this.codexContext()
    if (!ctx) return
    this.toggleCodexTab(tab)
  }

  private toggleCodexTab(
    tab: import('../ui/codex/types').CodexTabId,
    availableStations: readonly import('../crafting/types').CraftStationId[] = ['hand'],
  ): void {
    if (isCodexOpen() && activeCodexTab() === tab) {
      closeCodex()
      return
    }
    const ctx = this.codexContext(availableStations)
    if (!ctx) return
    openCodex(tab, ctx)
  }

  /** Closes a visible tip when a menu opens, and notices external removal. */
  private syncOnboardingFlag(): void {
    if (!this.onboardingOpen) return
    if (!isOnboardingHintOpen()) {
      this.onboardingOpen = false
      return
    }
    if (this.popupOpen) {
      closeOnboardingHint()
      this.onboardingOpen = false
    }
  }



  /** `1`â€“`9` select the matching hotbar slot; the store notifies the hotbar. */
  private selectHotbarSlotFromKeys(): void {
    if (this.popupOpen || isCodexOpen()) return
    this.hotbarKeys.forEach((key, index) => {
      if (!Phaser.Input.Keyboard.JustDown(key)) return
      if (getInventory().selectedHotbarSlot === index) return
      updateInventory((current) => ({ ...current, selectedHotbarSlot: index }))
    })
  }

  private syncActionPrompt(input: ActionPromptInput | null): void {
    const next =
      !input || this.popupOpen
        ? ''
        : `${input.action}|${input.target ?? ''}|${input.requirement ?? ''}|${input.tone ?? 'default'}`
    if (next === this.lastActionPromptKey) return
    this.lastActionPromptKey = next
    if (input && !this.popupOpen) showActionPrompt(input)
    else hideActionPrompt()
  }

  private trackIdleSave(delta: number): void {
    if (this.playerBody.speed > 0) {
      this.idleSeconds = 0
      return
    }

    this.idleSeconds += delta / 1000
    if (this.idleSeconds >= IDLE_SAVE_SECONDS) {
      this.idleSeconds = 0
      this.saveCurrentProgress()
    }
  }

  private saveCurrentProgress(): void {
    const x = Math.round(this.playerPoint.x)
    const y = Math.round(this.playerPoint.y)
    if (x === this.savedPoint.x && y === this.savedPoint.y) return

    this.savedPoint = { x, y }
    const previous = loadProgress()
    saveProgress({
      areaId: this.areaId,
      x,
      y,
      flags: previous?.flags ?? {},
      seed: previous?.seed,
      caveSeed: previous?.caveSeed,
      caveLayout: previous?.caveLayout,
    })
  }

  private usePortal(portal: AreaPortalMarker): void {
    closeCodex()
    const escort = this.activeEscort
    if (escort) {
      const definition = getEscortDefinition(escort.escortId)
      if (definition && !canCrossPortalWithEscort(escort, definition, this.playerPoint)) {
        const name = getNpcById(definition.npcId)?.name ?? definition.npcId
        showToast(escortPortalWaitLine(name))
        return
      }
    }

    if (escort) {
      const relocated = relocateEscortAfterPortal(escort, portal.toAreaId, portal.toSpawnPx)
      setActiveEscort(relocated)
      this.activeEscort = relocated
    }

    this.saveCurrentProgress()
    saveTorchFuel(this.torchFuelMs)
    this.saveClock()
    this.scene.restart({
      character: this.character,
      areaId: portal.toAreaId,
      spawnPx: portal.toSpawnPx,
    })
  }

  private findPortalUnderfoot(): AreaPortalMarker | null {
    let nearest: AreaPortalMarker | null = null
    let nearestDistance = PORTAL_RANGE

    for (const marker of this.portalMarkers) {
      const distance = Phaser.Math.Distance.Between(
        this.playerPoint.x,
        this.playerPoint.y,
        marker.x,
        marker.y,
      )
      if (distance <= nearestDistance) {
        nearest = marker
        nearestDistance = distance
      }
    }

    return nearest
  }

  private checkEscortArrival(): void {
    const escort = this.activeEscort
    if (!escort) return

    const definition = getEscortDefinition(escort.escortId)
    if (!definition) return

    const result = advanceEscort(escort, definition, this.playerPoint)
    this.activeEscort = result.progress
    if (result.arrived) {
      setActiveEscort(result.progress)
      showToast(escortArrivalLine(result.arrived))
    }
  }

  private findEscortMarker(escort: EscortProgress): AreaNpcMarker | null {
    if (escort.areaId !== this.areaId) return null
    return this.npcMarkers.find((marker) => marker.npcId === escort.npcId) ?? null
  }

  private directionFromFacing(x: number, y: number): 'down' | 'left' | 'right' | 'up' {
    if (Math.abs(x) > Math.abs(y)) return x < 0 ? 'left' : 'right'
    return y < 0 ? 'up' : 'down'
  }

  private updateCharacterAnimations(): void {
    const moving = Math.hypot(this.movementState.vx, this.movementState.vy) > 8
    const direction = this.directionFromFacing(this.movementState.facing.x, this.movementState.facing.y)
    const key = moving
      ? `${this.player.texture.key}:walk:${direction}`
      : `${this.player.texture.key}:idle`
    this.player.play(key, true)

    for (const marker of this.npcMarkers) {
      if (!marker.object.visible) {
        marker.body.setVelocity(0, 0)
        continue
      }
      const body = marker.body
      const npcMoving = Math.hypot(body.velocity.x, body.velocity.y) > 4
      const npcDirection = npcMoving
        ? this.directionFromFacing(body.velocity.x, body.velocity.y)
        : 'down'
      const npcKey = npcMoving
        ? `${marker.object.texture.key}:walk:${npcDirection}`
        : `${marker.object.texture.key}:idle`
      marker.object.play(npcKey, true)
    }
  }

  private updateDepthSort(): void {
    this.player.setDepth(depthForY(this.player.y))

    for (const marker of this.npcMarkers) {
      const depth = depthForY(marker.object.y)
      marker.object.setDepth(depth)
      marker.label.setDepth(depth + 0.01)
    }
    for (const marker of this.stationMarkers) {
      const depth = depthForY(marker.y)
      marker.object.setDepth(depth)
      marker.label.setDepth(depth + 0.01)
    }
    for (const marker of this.itemMarkers) marker.object.setDepth(depthForY(marker.y))
    for (const marker of this.chestMarkers) marker.object.setDepth(depthForY(marker.y))
  }

  private updateEscortFollower(delta: number): void {
    const escort = this.activeEscort
    if (!escort) return

    const definition = getEscortDefinition(escort.escortId)
    const marker = this.findEscortMarker(escort)
    if (!definition || !marker) return

    const next = stepFollower(escort, definition, this.playerPoint, delta / 1000)
    this.activeEscort = next

    marker.body.reset(next.x, next.y)
    marker.object.setPosition(next.x, next.y)
    marker.label.setPosition(next.x, next.y + 14)
    marker.x = next.x
    marker.y = next.y
  }

  private findNearestNpc(): AreaNpcMarker | null {
    let nearest: AreaNpcMarker | null = null
    let nearestDistance = INTERACT_RANGE

    for (const marker of this.npcMarkers) {
      // Off-duty NPCs are hidden and cannot be interacted with.
      if (!marker.object.visible) continue
      const distance = Phaser.Math.Distance.Between(
        this.playerPoint.x,
        this.playerPoint.y,
        marker.x,
        marker.y,
      )
      if (distance <= nearestDistance) {
        nearest = marker
        nearestDistance = distance
      }
    }

    return nearest
  }

  private findNearestStation(): AreaStationMarker | null {
    let nearest: AreaStationMarker | null = null
    let nearestDistance = INTERACT_RANGE

    for (const marker of this.stationMarkers) {
      const distance = Phaser.Math.Distance.Between(
        this.playerPoint.x,
        this.playerPoint.y,
        marker.x,
        marker.y,
      )
      if (distance <= nearestDistance) {
        nearest = marker
        nearestDistance = distance
      }
    }

    return nearest
  }

  private findNearestItem(): AreaItemMarker | null {
    let nearest: AreaItemMarker | null = null
    let nearestDistance = INTERACT_RANGE

    for (const marker of this.itemMarkers) {
      const distance = Phaser.Math.Distance.Between(
        this.playerPoint.x,
        this.playerPoint.y,
        marker.x,
        marker.y,
      )
      if (distance <= nearestDistance) {
        nearest = marker
        nearestDistance = distance
      }
    }

    return nearest
  }

  private findNearestChest(): AreaChestMarker | null {
    let nearest: AreaChestMarker | null = null
    let nearestDistance = INTERACT_RANGE

    for (const marker of this.chestMarkers) {
      const distance = Phaser.Math.Distance.Between(
        this.playerPoint.x,
        this.playerPoint.y,
        marker.x,
        marker.y,
      )
      if (distance <= nearestDistance) {
        nearest = marker
        nearestDistance = distance
      }
    }

    return nearest
  }

  /** Scans the terrain tiles within reach for a choppable trunk. */
  private findNearestTree(): TreeSpot | null {
    const origin = worldToTile(this.playerPoint.x, this.playerPoint.y)
    const radius = Math.ceil(INTERACT_RANGE / TILE_SIZE)
    let nearest: TreeSpot | null = null
    let nearestDistance = INTERACT_RANGE

    for (let tileY = origin.y - radius; tileY <= origin.y + radius; tileY += 1) {
      for (let tileX = origin.x - radius; tileX <= origin.x + radius; tileX += 1) {
        const tile = this.terrain.getTileAt(tileX, tileY)
        if (!tile || !isTreeTrunkTile(tile.index)) continue

        const x = tileX * TILE_SIZE + TILE_SIZE / 2
        const y = tileY * TILE_SIZE + TILE_SIZE / 2
        const distance = Phaser.Math.Distance.Between(this.playerPoint.x, this.playerPoint.y, x, y)
        if (distance <= nearestDistance) {
          nearest = { tileX, tileY, x, y }
          nearestDistance = distance
        }
      }
    }

    return nearest
  }

  /** Scans the terrain tiles within reach for a felled stump. */
  private findNearestStump(): StumpSpot | null {
    const origin = worldToTile(this.playerPoint.x, this.playerPoint.y)
    const radius = Math.ceil(INTERACT_RANGE / TILE_SIZE)
    let nearest: StumpSpot | null = null
    let nearestDistance = INTERACT_RANGE

    for (let tileY = origin.y - radius; tileY <= origin.y + radius; tileY += 1) {
      for (let tileX = origin.x - radius; tileX <= origin.x + radius; tileX += 1) {
        const tile = this.terrain.getTileAt(tileX, tileY)
        if (!tile || !isStumpTile(tile.index)) continue

        const x = tileX * TILE_SIZE + TILE_SIZE / 2
        const y = tileY * TILE_SIZE + TILE_SIZE / 2
        const distance = Phaser.Math.Distance.Between(this.playerPoint.x, this.playerPoint.y, x, y)
        if (distance <= nearestDistance) {
          nearest = { tileX, tileY, x, y }
          nearestDistance = distance
        }
      }
    }

    return nearest
  }

  /** Scans the terrain tiles within reach for a mineable ore node. */
  private findNearestOre(): OreSpot | null {
    const origin = worldToTile(this.playerPoint.x, this.playerPoint.y)
    const radius = Math.ceil(INTERACT_RANGE / TILE_SIZE)
    let nearest: OreSpot | null = null
    let nearestDistance = INTERACT_RANGE

    for (let tileY = origin.y - radius; tileY <= origin.y + radius; tileY += 1) {
      for (let tileX = origin.x - radius; tileX <= origin.x + radius; tileX += 1) {
        const tile = this.terrain.getTileAt(tileX, tileY)
        if (!tile || !isOreNodeTile(tile.index)) continue

        const x = tileX * TILE_SIZE + TILE_SIZE / 2
        const y = tileY * TILE_SIZE + TILE_SIZE / 2
        const distance = Phaser.Math.Distance.Between(this.playerPoint.x, this.playerPoint.y, x, y)
        if (distance <= nearestDistance) {
          nearest = { tileX, tileY, x, y }
          nearestDistance = distance
        }
      }
    }

    return nearest
  }

  /**
   * Swings the selected hotbar tool at a tree. A trunk only falls to the axe, after
   * `TREE_CHOP_HITS` swings. The final swing is refused â€” tree held at one hit â€” while
   * the pack cannot take the whole yield, so chopped wood is never lost.
   */
  private chopTree(tree: TreeSpot): void {
    if (this.selectedHotbarItemId() !== AXE_ITEM_ID) return

    const key = `${tree.tileX},${tree.tileY}`
    const remaining = chopHitsRemaining(this.chopProgress.get(key))

    if (remaining > 0) {
      this.chopProgress.set(key, remaining)
      this.playInteractionPulse()
      showToast(`Tree: ${remaining} more ${remaining === 1 ? 'hit' : 'hits'}`)
      return
    }

    if (!this.canHoldItem(WOOD_ITEM_ID, WOOD_YIELD)) {
      this.chopProgress.set(key, 1)
      showToast('Your pack is full')
      return
    }

    this.chopProgress.delete(key)
    this.grantItem(WOOD_ITEM_ID, WOOD_YIELD)
    this.playInteractionPulse()
    this.terrain.putTileAt(STUMP_TILE_INDEX, tree.tileX, tree.tileY)
    this.treeLayer.setStump(tree.tileX, tree.tileY)
    setProgressFlag(chopFlagKey(this.areaId, tree.tileX, tree.tileY))
    showToast(`+${WOOD_YIELD} Wood Log`)
  }

  /**
   * Plants a sapling at a felled stump: consumes one from the pack or hotbar,
   * clears the chop flag so the trunk survives reloads, and restores the tile.
   * The player must have a sapling selected in the hotbar.
   */
  private replantStump(stump: StumpSpot): void {
    if (this.selectedHotbarItemId() !== SAPLING_ITEM_ID) return

    let consumed = 0
    updateInventory((current) => {
      const result = removeItemEverywhere(current, SAPLING_ITEM_ID, 1)
      consumed = result.removed
      return result.state
    })

    if (consumed <= 0) {
      showToast('Need a sapling')
      return
    }

    clearChopFlag(this.areaId, stump.tileX, stump.tileY)
    this.playInteractionPulse()
    this.terrain.putTileAt(TREE_TRUNK_INDEX, stump.tileX, stump.tileY)
    this.treeLayer.setTree(stump.tileX, stump.tileY)
    showToast('Sapling planted')
  }

  /**
   * Swings the selected pickaxe at an ore node. Each vein takes its `hits`
   * swings; the final swing is refused â€” node held at one swing â€” while the pack
   * cannot take the whole yield, so ore is never lost. Depletion is permanent:
   * the tile reverts to a walkable pocket and the mine flag persists across
   * reloads. The player must have a pickaxe selected in the hotbar.
   */
  private mineOre(ore: OreSpot): void {
    if (this.selectedHotbarItemId() !== PICKAXE_ITEM_ID) return

    const definition = oreForTile(this.terrain.getTileAt(ore.tileX, ore.tileY)?.index)
    if (!definition) return

    const key = `${ore.tileX},${ore.tileY}`
    const remaining = mineHitsRemaining(this.mineProgress.get(key), definition)

    if (remaining > 0) {
      this.mineProgress.set(key, remaining)
      this.playInteractionPulse()
      showToast(`Ore: ${remaining} more ${remaining === 1 ? 'swing' : 'swings'}`)
      return
    }

    if (!this.canHoldItem(definition.itemId, definition.yield)) {
      this.mineProgress.set(key, 1)
      showToast('Your pack is full')
      return
    }

    this.mineProgress.delete(key)
    this.grantItem(definition.itemId, definition.yield)
    this.playInteractionPulse()
    this.terrain.putTileAt(MINED_OUT_INDEX, ore.tileX, ore.tileY)
    setProgressFlag(mineFlagKey(this.areaId, ore.tileX, ore.tileY))
    const name = getItemById(definition.itemId)?.name ?? definition.itemId
    showToast(`+${definition.yield} ${name}`)
  }

  private canHoldItem(itemId: string, quantity: number): boolean {
    const state = getInventory()
    return (
      remainingCapacity(state, itemId, 'hotbar') +
        remainingCapacity(state, itemId, 'slots') >=
      quantity
    )
  }

  /** Fills the hotbar first so the result is visible, then the pack. */
  private grantItem(itemId: string, quantity: number): void {
    updateInventory((current) => {
      const intoHotbar = addItem(current, itemId, quantity, 'hotbar')
      return intoHotbar.remainder > 0
        ? addItem(intoHotbar.state, itemId, intoHotbar.remainder, 'slots').state
        : intoHotbar.state
    })
  }

  private selectedHotbarItemId(): string | undefined {
    const state = getInventory()
    return state.hotbar[state.selectedHotbarSlot]?.itemId
  }
}


