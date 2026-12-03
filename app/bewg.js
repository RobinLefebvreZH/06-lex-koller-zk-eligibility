// Art. 5 para. 1 BewG for natural persons (pilot scope). Companies, and with them the control
// test of Art. 6 BewG, are out of scope: the pilot refuses them (docs/OPEN_QUESTIONS.md).
//
// Returns the decision and the provision it rests on. The attributes themselves are never stored:
// only the result and the Semaphore identity commitment are kept (Art. 6 para. 2 and 3 DSG).

export const NATIONALITIES = Object.freeze({
  CH: 'Swiss',
  EU_EFTA: 'EU or EFTA state',
  UK_CRA: 'United Kingdom, covered by Art. 22 para. 2 of the 2019 citizens\' rights agreement',
  OTHER: 'Other state',
});

export function assessNaturalPerson({ nationality, lawfulActualDomicileInCH, settlementPermit, ownAccount }) {
  if (!(nationality in NATIONALITIES)) throw new Error('Unknown nationality category');
  if (!ownAccount) {
    return { eligible: false, basis: 'Art. 5 para. 1 lit. d BewG', reason: 'acquires for the account of another person' };
  }
  if (nationality === 'CH') {
    return { eligible: true, basis: 'Art. 5 para. 1 BewG', reason: 'Swiss nationals are not persons abroad' };
  }
  if (nationality === 'EU_EFTA' || nationality === 'UK_CRA') {
    const no = nationality === 'EU_EFTA' ? '1' : '2';
    return lawfulActualDomicileInCH
      ? { eligible: true, basis: `Art. 5 para. 1 lit. a no. ${no} BewG`, reason: 'lawful and actual domicile in Switzerland' }
      : { eligible: false, basis: `Art. 5 para. 1 lit. a no. ${no} BewG`, reason: 'no lawful and actual domicile in Switzerland' };
  }
  return settlementPermit
    ? { eligible: true, basis: 'Art. 5 para. 1 lit. abis BewG', reason: 'right to settle in Switzerland (settlement permit C)' }
    : { eligible: false, basis: 'Art. 5 para. 1 lit. abis BewG', reason: 'no right to settle in Switzerland' };
}
