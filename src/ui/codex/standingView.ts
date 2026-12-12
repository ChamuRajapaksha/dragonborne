/**
 * Pure Standing tab view model.
 *
 * Reuses the reputation panel's faction rows so the codex and the older overlay
 * always agree on ordering, tiers, and price notes. This module only adds the
 * presentation hints the journal cards need: a friendly/neutral/hostile tone, a
 * bar direction, and a single "Tier · value / 100" label. No faction data lives here.
 */

import type { ReputationTier } from '../../factions'
import {
  buildReputationRows,
  formatReputationSummary,
} from '../../reputation/reputationPanelModel'
import type { FactionStandingRow } from '../../reputation/reputationPanelModel'

export type StandingTone = 'hostile' | 'neutral' | 'friendly'

export interface StandingFactionView extends FactionStandingRow {
  tone: StandingTone
  /** Negative standings fill the bar from the centre the other way. */
  barDirection: 'positive' | 'negative'
  /** Pre-composed "Friendly · 35 / 100" label for the card header. */
  valueLabel: string
}

export interface StandingView {
  factions: StandingFactionView[]
  /** One-line tally, e.g. `3 friendly · 2 neutral`. */
  summary: string
}

const TONE_BY_TIER: Record<ReputationTier, StandingTone> = {
  hated: 'hostile',
  hostile: 'hostile',
  neutral: 'neutral',
  friendly: 'friendly',
  honored: 'friendly',
  revered: 'friendly',
}

function toneFor(tier: ReputationTier): StandingTone {
  return TONE_BY_TIER[tier]
}

export function buildStandingView(values: Readonly<Record<string, number>>): StandingView {
  const rows = buildReputationRows(values)

  return {
    factions: rows.map((row) => ({
      ...row,
      tone: toneFor(row.tier),
      barDirection: row.value < 0 ? 'negative' : 'positive',
      valueLabel: `${row.tierLabel} \u00b7 ${row.value} / 100`,
    })),
    summary: formatReputationSummary(rows),
  }
}
