import { describe, expect, it } from 'vitest';

import { RESUME_RULES, shouldOfferResume, worthSaving } from '../resume';

describe('worthSaving', () => {
  it('ignores glances, barely started reads and finished reads', () => {
    expect(worthSaving(0.4, RESUME_RULES.minMs - 1)).toBe(false);
    expect(worthSaving(0.05, 60_000)).toBe(false);
    expect(worthSaving(1, 60_000)).toBe(false);
  });

  it('keeps a meaningful partial read', () => {
    expect(worthSaving(0.1, RESUME_RULES.minMs)).toBe(true);
    expect(worthSaving(0.6, 60_000)).toBe(true);
  });
});

describe('shouldOfferResume', () => {
  const saved = { section: 'results', within: 0.3, progress: 0.5, at: 1 };
  const base = { saved, explicitDestination: false, restored: false, full: true };

  it('offers a saved position on a plain visit to the full article', () => {
    expect(shouldOfferResume(base)).toBe(true);
  });

  it('never offers without a position, on an explicit destination, after Back, or on an overview', () => {
    expect(shouldOfferResume({ ...base, saved: undefined })).toBe(false);
    expect(shouldOfferResume({ ...base, explicitDestination: true })).toBe(false);
    expect(shouldOfferResume({ ...base, restored: true })).toBe(false);
    expect(shouldOfferResume({ ...base, full: false })).toBe(false);
  });
});
