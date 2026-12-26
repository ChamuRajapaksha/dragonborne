import Phaser from 'phaser'
import type { AreaDefinition } from '../world/areas'
import { resolveAreaRows } from '../world/areas'
import {
  SHADOW_COLOR,
  bakeLightPlan,
  lightSourcesForArea,
} from '../world/bakedLight'

export const BAKED_LIGHT_DEPTH = 0.5

const GLOW_ALPHA_SCALE = 0.38
const WASH_ALPHA = 0.08

function rgb(color: number): readonly [number, number, number] {
  return [(color >> 16) & 255, (color >> 8) & 255, color & 255]
}

function textureKeyFor(areaId: string, rows: readonly string[]): string {
  let hash = 2166136261
  for (const row of rows) {
    for (let index = 0; index < row.length; index += 1) {
      hash = Math.imul(hash ^ row.charCodeAt(index), 16777619) >>> 0
    }
  }
  return `baked-light:${areaId}:${hash.toString(36)}`
}

function ensureBakedTexture(
  scene: Phaser.Scene,
  area: AreaDefinition,
  rows: readonly string[],
): string {
  const key = textureKeyFor(area.id, rows)
  if (scene.textures.exists(key)) return key

  const sources = lightSourcesForArea(area.id, rows, area.portals, area.stations ?? [])
  const plan = bakeLightPlan(rows, sources)
  const texture = scene.textures.createCanvas(key, Math.max(1, plan.width), Math.max(1, plan.height))
  if (!texture) return key

  const context = texture.context
  const [shadowR, shadowG, shadowB] = rgb(SHADOW_COLOR)

  const wash = context.createLinearGradient(0, 0, plan.width, plan.height)
  wash.addColorStop(0, `rgba(${shadowR},${shadowG},${shadowB},0)`)
  wash.addColorStop(1, `rgba(${shadowR},${shadowG},${shadowB},${WASH_ALPHA})`)
  context.fillStyle = wash
  context.fillRect(0, 0, plan.width, plan.height)

  context.fillStyle = `rgb(${shadowR},${shadowG},${shadowB})`
  for (const stamp of plan.shadows) {
    context.globalAlpha = stamp.alpha
    context.fillRect(stamp.x, stamp.y, stamp.width, stamp.height)
  }
  context.globalAlpha = 1

  context.globalCompositeOperation = 'lighter'
  for (const glow of plan.glows) {
    const [glowR, glowG, glowB] = rgb(glow.color)
    const alpha = glow.alpha * GLOW_ALPHA_SCALE
    const gradient = context.createRadialGradient(
      glow.x,
      glow.y,
      0,
      glow.x,
      glow.y,
      glow.radius,
    )
    gradient.addColorStop(0, `rgba(${glowR},${glowG},${glowB},${alpha})`)
    gradient.addColorStop(0.55, `rgba(${glowR},${glowG},${glowB},${alpha * 0.45})`)
    gradient.addColorStop(1, `rgba(${glowR},${glowG},${glowB},0)`)
    context.fillStyle = gradient
    context.fillRect(
      glow.x - glow.radius,
      glow.y - glow.radius,
      glow.radius * 2,
      glow.radius * 2,
    )
  }
  context.globalCompositeOperation = 'source-over'
  texture.refresh()

  return key
}

export class BakedLighting {
  private readonly image: Phaser.GameObjects.Image

  constructor(scene: Phaser.Scene, area: AreaDefinition) {
    const key = ensureBakedTexture(scene, area, resolveAreaRows(area))
    this.image = scene.add
      .image(0, 0, key)
      .setOrigin(0, 0)
      .setDepth(BAKED_LIGHT_DEPTH)
  }

  destroy(): void {
    this.image.destroy()
  }
}
