export const ONBOARDING_STORAGE_KEY = 'dragonborne.onboarding'
const CURRENT_VERSION = 1

interface OnboardingSave {
  version: number
  seen: string[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readSeen(parsed: unknown): string[] | null {
  if (!isRecord(parsed)) return null
  if (parsed.version !== CURRENT_VERSION) return null
  if (!Array.isArray(parsed.seen)) return null

  const seen: string[] = []
  const unique = new Set<string>()
  for (const entry of parsed.seen) {
    if (typeof entry !== 'string' || entry.length === 0) continue
    if (unique.has(entry)) continue
    unique.add(entry)
    seen.push(entry)
  }
  return seen
}

export function loadSeenTipIds(): string[] | null {
  const raw = localStorage.getItem(ONBOARDING_STORAGE_KEY)
  if (!raw) return null

  try {
    return readSeen(JSON.parse(raw) as unknown)
  } catch {
    return null
  }
}

export function saveSeenTipIds(ids: Iterable<string>): void {
  const unique = new Set(ids)
  const save: OnboardingSave = { version: CURRENT_VERSION, seen: [...unique] }
  localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(save))
}

export function clearOnboarding(): void {
  localStorage.removeItem(ONBOARDING_STORAGE_KEY)
}
