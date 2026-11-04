export type IELTSSection = "listening" | "reading-academic" | "reading-general";

export interface IELTSBandAnchor {
  correct: number;
  band: number;
}

/**
 * IELTS scoring guidance (https://www.ielts.org/take-a-test/your-results/ielts-scoring-in-detail)
 * gives average raw-score anchors, not a universal form-by-form conversion table.
 * These values are references only; exact thresholds vary by form.
 */
export const IELTS_BAND_ANCHORS: Record<IELTSSection, readonly IELTSBandAnchor[]> = {
  listening: [
    { correct: 16, band: 5 },
    { correct: 23, band: 6 },
    { correct: 30, band: 7 },
    { correct: 35, band: 8 },
  ],
  "reading-academic": [
    { correct: 15, band: 5 },
    { correct: 23, band: 6 },
    { correct: 30, band: 7 },
    { correct: 35, band: 8 },
  ],
  "reading-general": [
    { correct: 15, band: 4 },
    { correct: 23, band: 5 },
    { correct: 30, band: 6 },
    { correct: 35, band: 7 },
  ],
};

export interface IELTSBandReference {
  label: string;
  lowerBand?: number;
  upperBand?: number;
}

/**
 * Returns only a reference interval bounded by published average anchors. It does not
 * interpolate or claim an exact score. Short exercises cannot support an IELTS band.
 */
export function getIELTSBandReference(
  correct: number,
  total: number,
  section: IELTSSection,
): IELTSBandReference | null {
  if (total !== 40 || !Number.isInteger(correct) || correct < 0 || correct > 40) return null;
  const anchors = IELTS_BAND_ANCHORS[section];
  const exact = anchors.find((anchor) => anchor.correct === correct);
  if (exact)
    return {
      label: `typical Band ${exact.band} reference`,
      lowerBand: exact.band,
      upperBand: exact.band,
    };

  let lower: IELTSBandAnchor | undefined;
  let upper: IELTSBandAnchor | undefined;
  for (const anchor of anchors) {
    if (anchor.correct < correct) lower = anchor;
    if (anchor.correct > correct) {
      upper = anchor;
      break;
    }
  }
  if (!lower && upper)
    return { label: `below the typical Band ${upper.band} reference`, upperBand: upper.band };
  if (lower && !upper)
    return { label: `at or above the typical Band ${lower.band} reference`, lowerBand: lower.band };
  if (lower && upper) {
    return {
      label: `between typical Band ${lower.band} and Band ${upper.band} references`,
      lowerBand: lower.band,
      upperBand: upper.band,
    };
  }
  return null;
}
