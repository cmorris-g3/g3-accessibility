import type { Finding } from '../types.js';

interface NoiseFilter {
  id: string;
  matches: (f: Finding) => boolean;
  reason: string;
  vendor?: string;
}

export interface FilteredFinding {
  finding: Finding;
  filter_id: string;
}

export interface ThirdPartyFinding extends Finding {
  third_party: { vendor: string; filter_id: string; reason: string };
}

const ACCESSIBE_MARKUP = /data-acsb|\bacsb-|access-widget-ui/i;

const THIRD_PARTY_FILTERS: NoiseFilter[] = [
  {
    id: 'accessibe-overlay-markup',
    vendor: 'accessiBe',
    reason: 'Markup injected by the accessiBe widget, not site code.',
    matches: (f) => ACCESSIBE_MARKUP.test(f.target ?? '') || ACCESSIBE_MARKUP.test(f.current_value ?? ''),
  },
];

const FILTERS: NoiseFilter[] = [
  {
    id: 'usercentrics-consent-banner-tablist',
    reason:
      'Third-party Usercentrics consent banner shadow-DOM tablist fails axe but is AT-operable.',
    matches: (f) => {
      if (f.finding_type !== 'aria-required-children') return false;
      const t = (f.target ?? '').toLowerCase();
      return (
        t.includes('usercentrics') ||
        t.includes('uc-cmp') ||
        t.includes('usercentrics-root')
      );
    },
  },
];

export function applyNoiseFilters(findings: Finding[]): {
  kept: Finding[];
  filtered: FilteredFinding[];
  thirdParty: ThirdPartyFinding[];
} {
  const kept: Finding[] = [];
  const filtered: FilteredFinding[] = [];
  const thirdParty: ThirdPartyFinding[] = [];
  for (const f of findings) {
    const tp = THIRD_PARTY_FILTERS.find((flt) => flt.matches(f));
    if (tp) {
      filtered.push({ finding: f, filter_id: tp.id });
      thirdParty.push({ ...f, third_party: { vendor: tp.vendor!, filter_id: tp.id, reason: tp.reason } });
      continue;
    }
    if (f.severity === 'critical') {
      kept.push(f);
      continue;
    }
    const match = FILTERS.find((flt) => flt.matches(f));
    if (match) {
      filtered.push({ finding: f, filter_id: match.id });
    } else {
      kept.push(f);
    }
  }
  return { kept, filtered, thirdParty };
}
