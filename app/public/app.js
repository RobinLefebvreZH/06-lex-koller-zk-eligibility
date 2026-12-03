// Local interface for the Lex Koller pilot. All values are rendered with textContent, never as HTML.

const TOKEN = document.querySelector('meta[name="session-token"]').content;
let EXPLORER = 'https://sepolia.etherscan.io';
let holders = [];

async function api(path, body) {
  const res = await fetch(`/api/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'X-Session-Token': TOKEN, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

function el(tag, text, attrs = {}) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

function txLink(hash, label) {
  return el('a', label ?? `${hash.slice(0, 10)}…`, { href: `${EXPLORER}/tx/${hash}`, target: '_blank', rel: 'noopener noreferrer' });
}

function say(node, parts, kind = '') {
  node.replaceChildren(...parts.map((p) => (typeof p === 'string' ? document.createTextNode(p) : p)));
  node.className = `status ${kind}`;
}

async function busy(button, fn) {
  const all = document.querySelectorAll('button');
  all.forEach((b) => { b.disabled = true; });
  try { await fn(); } finally { all.forEach((b) => { b.disabled = false; }); button.blur(); }
}

const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const date = (iso) => new Date(iso).toLocaleDateString('de-CH', { timeZone: 'UTC' });

function attestForm(h, after) {
  const tbody = after.parentNode;
  if (after.nextSibling?.classList?.contains('detail')) { after.nextSibling.remove(); return; }
  const tr = el('tr', undefined, { class: 'detail' });
  const td = el('td', undefined, { colspan: '6' });
  const box = el('div', undefined, { class: 'attest' });
  const nat = el('select');
  for (const [v, t] of [['CH', 'Swiss'], ['EU_EFTA', 'EU or EFTA state'], ['UK_CRA', 'United Kingdom, covered by the 2019 citizens\' rights agreement'], ['OTHER', 'Other state']]) nat.append(el('option', t, { value: v }));
  const label = (text, input) => { const l = el('label', text); l.append(input); return l; };
  const check = (text, checked = false) => { const i = el('input', undefined, { type: 'checkbox' }); i.checked = checked; const l = el('label', undefined, { class: 'check' }); l.append(i, document.createTextNode(text)); return [l, i]; };
  const [domL, dom] = check('Lawful and actual domicile in Switzerland');
  const [permL, perm] = check('Settlement permit C');
  const [ownL, own] = check('Acquires for own account', true);
  const go = el('button', 'check and attest');
  box.append(label('Nationality', nat), domL, permL, ownL, el('p', 'Synthetic answers. They are evaluated, then discarded: only the result is kept.', { class: 'note' }), go);
  td.append(box);
  tr.append(td);
  after.after(tr);
  go.onclick = () => busy(go, async () => {
    const status = document.getElementById('holder-status');
    say(status, ['Checking Art. 5 BewG, then adding the holder to the group…']);
    try {
      const r = await api(`holders/${h.address}/attest`, { nationality: nat.value, lawfulActualDomicileInCH: dom.checked, settlementPermit: perm.checked, ownAccount: own.checked });
      const text = `${h.name}: ${r.decision.eligible ? 'eligible' : 'not eligible'}. ${r.decision.basis}, ${r.decision.reason}.`;
      say(status, r.tx ? [text, ' Added to the group: ', txLink(r.tx)] : [`${text} Nothing was written on-chain.`], r.decision.eligible ? 'ok' : 'error');
      tr.remove();
      await render();
    } catch (e) { say(status, [e.message], 'error'); }
  });
}

async function render() {
  holders = await api('holders');
  const tbody = document.querySelector('#holder-table tbody');
  tbody.replaceChildren();
  for (const h of holders) {
    const tr = el('tr');
    const addr = el('td');
    addr.append(el('code', short(h.address)));
    tr.append(el('td', h.name), addr, el('td', h.attested ? 'yes' : 'no'), el('td', h.eligibleUntil ? date(h.eligibleUntil) : 'not proven'), el('td', h.balance));
    const actions = el('td', undefined, { class: 'actions' });
    const status = document.getElementById('holder-status');
    if (!h.attested) {
      const b = el('button', 'attest');
      b.onclick = () => attestForm(h, tr);
      actions.append(b);
    } else {
      const prove = el('button', 'prove eligibility');
      prove.onclick = () => busy(prove, async () => {
        say(status, [`Generating the zero-knowledge proof for ${h.name}, then sending it…`]);
        try { const r = await api(`holders/${h.address}/prove`, {}); say(status, [`${h.name} proved eligibility: `, txLink(r.tx)], 'ok'); await render(); }
        catch (e) { say(status, [e.message], 'error'); }
      });
      const revoke = el('button', 'revoke', { class: 'danger' });
      revoke.onclick = () => busy(revoke, async () => {
        if (!confirm(`Revoke ${h.name}? The holder can no longer receive shares.`)) return;
        say(status, [`Revoking ${h.name}…`]);
        try { const r = await api(`holders/${h.address}/revoke`, {}); say(status, [`${h.name} revoked: `, txLink(r.revokeTx), ', removed from the group: ', txLink(r.removeTx)], 'ok'); await render(); }
        catch (e) { say(status, [e.message], 'error'); }
      });
      actions.append(prove, revoke);
    }
    tr.append(actions);
    tbody.append(tr);
  }
  for (const id of ['mint-to', 'from', 'to']) {
    const s = document.getElementById(id);
    const keep = s.value;
    s.replaceChildren(...holders.map((h) => el('option', h.name, { value: h.address })));
    if (keep) s.value = keep;
  }
  if (!document.getElementById('to').dataset.set && holders[1]) { document.getElementById('to').value = holders[1].address; document.getElementById('to').dataset.set = '1'; }
}

function tokenResult(r, okText) {
  const status = document.getElementById('token-status');
  if (r.blocked) say(status, [`Blocked by the rule (code ${r.blocked.code}): ${r.blocked.message}. Nothing was sent.`], 'error');
  else say(status, [okText, ' ', txLink(r.tx)], 'ok');
}

const mint = document.getElementById('mint');
mint.onclick = () => busy(mint, async () => {
  const to = document.getElementById('mint-to').value;
  say(document.getElementById('token-status'), ['Checking the rule, then minting…']);
  try { tokenResult(await api('mint', { to }), 'Minted:'); await render(); }
  catch (e) { say(document.getElementById('token-status'), [e.message], 'error'); }
});

const transfer = document.getElementById('transfer');
transfer.onclick = () => busy(transfer, async () => {
  const from = document.getElementById('from').value;
  const to = document.getElementById('to').value;
  say(document.getElementById('token-status'), ['Checking the rule, then transferring…']);
  try { tokenResult(await api('transfer', { from, to }), 'Transferred:'); await render(); }
  catch (e) { say(document.getElementById('token-status'), [e.message], 'error'); }
});

EXPLORER = (await api('config')).explorer;
await render();
