// Outil de capture (hors enonce) : connexion a l'administration Django dans Chrome sans
// fenetre, puis capture de la liste des verifications.
// Usage : node capture_admin.mjs DOSSIER_SORTIE MOT_DE_PASSE   (compte prof)
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [sortie, motDePasse] = process.argv.slice(2);
const PORT = 9334;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'chrome-adm-'))}`,
  '--no-first-run', 'about:blank']);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let cible;
for (let i = 0; i < 40 && !cible; i++) {
  await pause(250);
  try { cible = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((t) => t.type === 'page'); } catch {}
}
const ws = new WebSocket(cible.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let n = 0; const attente = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id) attente.get(m.id)?.(m.result); });
const cdp = (method, params = {}) => new Promise((r) => { const id = ++n; attente.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = (expression) => cdp('Runtime.evaluate', { expression, returnByValue: true });

await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1500, height: 560, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: 'http://127.0.0.1:8080/admin/login/?next=/admin/fraude/verification/' });
await pause(2500);
await js(`document.querySelector('#id_username').value = 'prof';
  document.querySelector('#id_password').value = ${JSON.stringify(motDePasse)};
  document.querySelector('form').submit();`);
await pause(3000);
const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
writeFileSync(join(sortie, 'django-admin-verifications.png'), Buffer.from(data, 'base64'));
console.log('capture admin enregistree');
ws.close(); chrome.kill();
