import { areaBannerView } from './areaBannerModel'

const BANNER_ID = 'db-area-banner'
const BANNER_LIFETIME_MS = 2000

let hideTimer: number | null = null

/**
 * Shows a transient area/room banner once per entry change. It does not block
 * input and removes itself after a short delay; repeated calls while visible
 * reset the timer.
 */
export function showAreaBanner(label: string): void {
  let banner = document.getElementById(BANNER_ID)
  if (!banner) {
    banner = document.createElement('div')
    banner.id = BANNER_ID
    banner.className = 'db-area-banner'
    banner.setAttribute('aria-live', 'polite')
    document.body.appendChild(banner)
  }

  banner.innerHTML = `<div class="db-area-banner-kicker">◆ Entered ◆</div><div class="db-area-banner-title">${escapeHtml(label)}</div>`
  banner.style.animation = 'none'
  void banner.offsetWidth
  banner.style.animation = ''

  if (hideTimer !== null) window.clearTimeout(hideTimer)
  hideTimer = window.setTimeout(() => {
    banner?.remove()
    hideTimer = null
  }, BANNER_LIFETIME_MS)
}

export function hideAreaBanner(): void {
  if (hideTimer !== null) {
    window.clearTimeout(hideTimer)
    hideTimer = null
  }
  document.getElementById(BANNER_ID)?.remove()
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export { areaBannerView }