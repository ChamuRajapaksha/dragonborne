export interface PixelSurface {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
}

export function createCanvas(width: number, height: number): PixelSurface {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Pixel canvas requires a 2D context')
  ctx.imageSmoothingEnabled = false
  return { canvas, ctx }
}

export function put(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  ctx.fillStyle = color
  ctx.fillRect(x, y, 1, 1)
}

export function rect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
): void {
  ctx.fillStyle = color
  ctx.fillRect(x, y, width, height)
}

export function outline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
): void {
  rect(ctx, x, y, width, 1, color)
  rect(ctx, x, y + height - 1, width, 1, color)
  rect(ctx, x, y + 1, 1, height - 2, color)
  rect(ctx, x + width - 1, y + 1, 1, height - 2, color)
}

export function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 0x100000000
  }
}
