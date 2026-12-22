// Outil de capture (hors enonce) : pilote Chrome sans fenetre par le protocole DevTools
// (WebSocket integre a Node 22), joue un scenario sur l'ecran et enregistre des captures PNG.
// Usage : node capture_ecran.mjs URL DOSSIER_SORTIE PREFIXE [montant]
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url, sortie, prefixe, montant] = process.argv.slice(2);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;
const profil = mkdtempSync(join(tmpdir(), 'chrome-tp11-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profil}`, '--window-size=420,860', '--no-first-run', 'about:blank']);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

let cible;
for (let i = 0; i < 40 && !cible; i++) {
  await pause(250);
  try {
    const liste = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
    cible = liste.find((t) => t.type === 'page');
  } catch { /* Chrome demarre encore */ }
}
const ws = new WebSocket(cible.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let n = 0; const attente = new Map(); const console_ = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && attente.has(m.id)) { attente.get(m.id)(m.result); attente.delete(m.id); }
  if (m.method === 'Runtime.consoleAPICalled') console_.push(m.params.args.map((a) => a.value).join(' '));
  if (m.method === 'Log.entryAdded') console_.push(m.params.entry.text);
});
const cdp = (method, params = {}) => new Promise((r) => {
  const id = ++n; attente.set(id, r); ws.send(JSON.stringify({ id, method, params }));
});
const js = async (expr) => (await cdp('Runtime.evaluate',
  { expression: expr, awaitPromise: true, returnByValue: true })).result?.value;
const capture = async (nom) => {
  const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(sortie, `${prefixe}-${nom}.png`), Buffer.from(data, 'base64'));
};
const texte = () => js(`document.body.innerText + ' ' + [...document.querySelectorAll('flt-semantics')]
  .map((e) => e.getAttribute('aria-label') || '').join(' | ')`);

await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Log.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await cdp('Page.navigate', { url });
for (let i = 0; i < 120 && !(await texte())?.includes('Verifier'); i++) {
  // Flutter web dessine dans un canevas : on active son arbre d'accessibilite (texte dans le DOM)
  await js(`document.querySelector('flt-semantics-placeholder')?.click()`);
  await pause(500);
}
await pause(800);
await capture('1-formulaire');

// saisie : le montant demande ; sur le site Django (formulaire vide au depart), tout le
// dossier de Mme Benali avec la case "Operation de nuit" cochee
await js(`(() => { if (document.forms[0]) document.forms[0].noValidate = true;
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  const ecrire = (e, v) => { set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); };
  const m = document.querySelector('input[name=montant]') || document.querySelector('input:not([type=hidden])');
  if (m && ${JSON.stringify(montant ?? null)} !== null) ecrire(m, ${JSON.stringify(montant ?? '')});
  else if (m && m.value === '') ecrire(m, '1800');
  for (const [nom, v] of [['anciennete', '30'], ['freq_24h', '4']]) {
    const e = document.querySelector('input[name=' + nom + ']'); if (e && e.value === '') ecrire(e, v); }
  const nuit = document.querySelector('input[type=checkbox][name=nuit]'); if (nuit && !nuit.checked) nuit.click();
})()`);
await pause(300);
// Flutter : les champs sont dessines dans le canevas -> clic sur le champ, tout selectionner, taper
if (montant !== undefined && await js(`!!document.querySelector('flt-glass-pane, flutter-view')`)) {
  const champ = await js(`(() => { const b = [...document.querySelectorAll('flt-semantics, input, textarea')]
    .filter((e) => /Montant/.test((e.getAttribute('aria-label') || '') + (e.innerText || '')))
    .map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0)
    .sort((a, c) => a.width * a.height - c.width * c.height)[0];
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await cdp('Input.dispatchMouseEvent', { type, x: champ.x, y: champ.y, button: 'left', clickCount: 1 });
  }
  await pause(500);
  for (const type of ['keyDown', 'keyUp']) {
    await cdp('Input.dispatchKeyEvent', { type, modifiers: 2, key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65 });
  }
  await cdp('Input.insertText', { text: montant });
  await pause(500);
}
// latence reseau de 1,5 s (bridage DevTools) pour voir l'etat "chargement"
await cdp('Network.enable');
await cdp('Network.emulateNetworkConditions',
  { offline: false, latency: 1500, downloadThroughput: -1, uploadThroughput: -1 });
// vrai clic souris au centre du bouton "Verifier" (marche aussi pour le canevas Flutter)
const pos = await js(`(() => { const r = [...document.querySelectorAll('div,button,flt-semantics')]
  .filter((d) => (d.innerText?.trim() === 'Verifier' && d.children.length <= 1)
    || d.getAttribute('aria-label') === 'Verifier')
  .map((el) => (el.closest('[role=button]') || el).getBoundingClientRect())
  .filter((b) => b.width > 0 && b.height > 0)
  .sort((a, b) => a.width * a.height - b.width * b.height)[0];   // le plus petit = le bouton
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
if (process.env.DEBUG_CLIC) console.error('clic en', JSON.stringify(pos));
for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
  await cdp('Input.dispatchMouseEvent', { type, x: pos.x, y: pos.y, button: 'left', clickCount: 1 });
}
await pause(400);
await capture('2-chargement');
for (let i = 0; i < 60; i++) {
  const t = await texte();
  if (/Fraude probable|Transaction normale|Donnees|connexion|repond|autorisee/.test(t)) break;
  await pause(250);
}
await pause(400);
await capture('3-resultat');
console.log((await texte()).replace(/\n+/g, ' | '));
if (console_.length) console.log('Console du navigateur :\n  ' + console_.join('\n  '));
ws.close(); chrome.kill();
