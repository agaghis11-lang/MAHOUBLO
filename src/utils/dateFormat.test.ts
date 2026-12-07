import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDateFr,
  maskFrenchDateInput,
  parseFrenchDateToIso,
} from './dateFormat';

test('formatDateFr converts ISO dates and timestamps into jj/mm/aaaa', () => {
  assert.equal(formatDateFr('2026-12-06'), '06/12/2026');
  assert.equal(formatDateFr('2015-05-10'), '10/05/2015');
  assert.equal(formatDateFr('2026-12-03T08:15:00.000Z'), '03/12/2026');
  assert.equal(formatDateFr('06/12/2026'), '06/12/2026');
  assert.equal(formatDateFr(''), '—');
  assert.equal(formatDateFr(null, ''), '');
});

test('maskFrenchDateInput formats typed digits progressively as jj/mm/aaaa', () => {
  assert.equal(maskFrenchDateInput('06'), '06');
  assert.equal(maskFrenchDateInput('0612'), '06/12');
  assert.equal(maskFrenchDateInput('06122026'), '06/12/2026');
  assert.equal(maskFrenchDateInput('06/12/202699'), '06/12/2026');
});

test('parseFrenchDateToIso validates calendar dates and outputs ISO YYYY-MM-DD', () => {
  assert.equal(parseFrenchDateToIso('06/12/2026'), '2026-12-06');
  assert.equal(parseFrenchDateToIso('29/02/2024'), '2024-02-29'); // leap year
  assert.equal(parseFrenchDateToIso('29/02/2025'), null); // non-leap year
  assert.equal(parseFrenchDateToIso('31/04/2026'), null); // April has 30 days
  assert.equal(parseFrenchDateToIso('06/12/20'), null);
});
