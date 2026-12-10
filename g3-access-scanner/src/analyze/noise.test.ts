import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import type { Finding } from '../types.js';
import { applyNoiseFilters } from './noise.js';

function f(over: Partial<Finding>): Finding {
  return {
    check: 'axe',
    source: 'scanner',
    finding_type: 'region',
    url: 'https://www.example.com/',
    target: null,
    severity: 'moderate',
    wcag: 'WCAG 2.2 SC 1.3.1',
    rationale: '',
    confidence: 'high',
    ...over,
  };
}

test('accessiBe sr-trigger link is classified third-party, not kept', () => {
  const r = applyNoiseFilters([
    f({ target: 'a[data-acsb="sr-trigger"]', current_value: '<a data-acsb="sr-trigger" class="acsb-sr-only" tabindex="-1">' }),
  ]);
  assert.equal(r.kept.length, 0);
  assert.equal(r.thirdParty.length, 1);
  assert.equal(r.thirdParty[0].third_party.vendor, 'accessiBe');
  assert.equal(r.filtered[0].filter_id, 'accessibe-overlay-markup');
});

test('matches on snippet alone, on access-widget-ui, and on critical severity', () => {
  const r = applyNoiseFilters([
    f({ target: 'a', current_value: '<a class="acsb-trigger">' }),
    f({ target: 'access-widget-ui', severity: 'critical' }),
  ]);
  assert.equal(r.kept.length, 0);
  assert.equal(r.thirdParty.length, 2);
});

test('site markup is kept', () => {
  const r = applyNoiseFilters([
    f({ target: '#main > a', current_value: '<a href="/about">About</a>' }),
    f({ target: '.subscribe-btn', current_value: '<button class="subscribe-btn">' }),
  ]);
  assert.equal(r.kept.length, 2);
  assert.equal(r.thirdParty.length, 0);
});
