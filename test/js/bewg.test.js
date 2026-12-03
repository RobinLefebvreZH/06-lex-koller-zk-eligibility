import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assessNaturalPerson } from '../../app/bewg.js';

const base = { lawfulActualDomicileInCH: false, settlementPermit: false, ownAccount: true };

test('Swiss nationals are eligible wherever they live', () => {
  assert.equal(assessNaturalPerson({ ...base, nationality: 'CH' }).eligible, true);
});

test('EU/EFTA and covered UK nationals need a lawful and actual domicile in Switzerland', () => {
  for (const nationality of ['EU_EFTA', 'UK_CRA']) {
    assert.equal(assessNaturalPerson({ ...base, nationality }).eligible, false);
    const ok = assessNaturalPerson({ ...base, nationality, lawfulActualDomicileInCH: true });
    assert.equal(ok.eligible, true);
    assert.match(ok.basis, /Art\. 5 para\. 1 lit\. a no\. [12] BewG/);
  }
});

test('other foreign nationals need the right to settle (permit C), domicile alone is not enough', () => {
  assert.equal(assessNaturalPerson({ ...base, nationality: 'OTHER', lawfulActualDomicileInCH: true }).eligible, false);
  const ok = assessNaturalPerson({ ...base, nationality: 'OTHER', settlementPermit: true });
  assert.equal(ok.eligible, true);
  assert.equal(ok.basis, 'Art. 5 para. 1 lit. abis BewG');
});

test('acquiring for the account of another person is never eligible', () => {
  const r = assessNaturalPerson({ ...base, nationality: 'CH', ownAccount: false });
  assert.equal(r.eligible, false);
  assert.equal(r.basis, 'Art. 5 para. 1 lit. d BewG');
});

test('unknown categories are refused', () => {
  assert.throws(() => assessNaturalPerson({ ...base, nationality: 'XX' }));
});
