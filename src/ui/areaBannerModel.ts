export interface AreaBannerView {
  area: string
  room: string | null
  label: string
}

export function areaBannerView(previous: string | null, next: string | null): AreaBannerView | null {
  if (!next || next === previous) return null
  const [area, room] = next.split('|')
  const label = room ? `${area} — ${room}` : area
  return { area, room: room ?? null, label }
}