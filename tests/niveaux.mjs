// Termine chaque niveau dans un vrai navigateur, avec les mêmes touches qu'un joueur.
// Usage : npm run build && node tests/niveaux.mjs [numéros] [--tactile] [--enchaine : jusqu'au niveau 7 dans la même partie] (ex. : node tests/niveaux.mjs 2,5)
import { chromium } from 'playwright';
import { createServer, preview } from 'vite';
import { existsSync, mkdirSync } from 'node:fs';
const arg = process.argv.slice(2); const TACTILE = arg.includes('--tactile'); const liste = (arg.find((a) => /^[\d,]+$/.test(a)) ?? '1,2,3,4,5,6,7').split(',').map(Number);
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' }); const { NIVEAUX } = await vite.ssrLoadModule('/src/levels/niveaux.ts'); await vite.close();
const port = 4300 + liste[0] + (TACTILE ? 20 : 0); const serveur = await preview({ preview: { port, strictPort: true }, logLevel: 'error' });
mkdirSync('captures', { recursive: true }); const exe = ['/usr/bin/google-chrome'].find(existsSync);
const nav = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const T = 16; let echecs = 0; const ok = (c, m) => { console.log(`${c ? 'ok   ' : 'ÉCHEC'} ${m}`); if (!c) echecs++; };

async function jouer(num, suivants = 0) {
  let n = NIVEAUX[num - 1]; const c = await nav.newContext(TACTILE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true } : { viewport: { width: 860, height: 540 } });
  await c.addInitScript((s) => { if (!localStorage.getItem('happy-jump-2027')) localStorage.setItem('happy-jump-2027', s); }, JSON.stringify({ v: 1, fragments: Array.from({ length: num - 1 }, (_, i) => i + 1), cours: { niveau: num, etincelles: [], pointDeControle: false }, son: false, effetsReduits: false }));
  const p = await c.newPage(); const erreurs = []; p.on('pageerror', (e) => erreurs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/videos\//.test(m.location().url) && erreurs.push(m.text()));
  await p.goto(`http://localhost:${port}/`); await p.waitForSelector('[data-pret=oui]'); await p.click('[data-action=continuer]');
  const lire = () => p.evaluate(() => ({ ...window.__happyJump(), prises: document.querySelectorAll('#etincelles .prise').length, ecran: document.querySelector('.ecran.ouvert')?.id }));
  const bas = new Set(); let touche;
  if (TACTILE) {
    await p.waitForSelector('.touche.saut'); const cdp = await c.newCDPSession(p); const P = {}; let id = 1;
    for (const r of ['d', 's', 't', 'g']) { const b = await p.locator(`[data-role=${r}]`).boundingBox(); P[r] = { x: b.x + b.width / 2, y: b.y + b.height / 2, id: id++ }; }
    touche = async (r, o) => { if (o) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [...bas, r].map((q) => P[q]) }); else await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [P[r]] }); };
  } else { const K = { d: 'ArrowRight', g: 'ArrowLeft', s: 'Space', t: 'x' }; touche = (r, o) => p.keyboard[o ? 'down' : 'up'](K[r]); }
  const mettre = async (r, o) => { if (o === bas.has(r)) return; await touche(r, o); if (o) bas.add(r); else bas.delete(r); };
  for (let reste = suivants; ; reste--) { n = NIVEAUX[num - 1];
  const plats = [...n.sol, ...n.plateformes]; const mob = n.mobiles ?? [], reb = n.rebonds ?? [], jets = n.jets ?? [];
  let petit = false; let morts = 0, dernierX = 0, tir = 0, appui = 0, vu = false; const t0 = Date.now(); let s;
  while (Date.now() - t0 < 85000) {
    s = await lire(); if (s.ecran && s.ecran !== 'coup-de-pouce') break; if (s.ecran) { await p.click('[data-action=aide-non]'); continue; }
    const x = s.x / T, h = (272 - s.y) / T; if (x < dernierX - 3) { morts++; console.log(`      niveau ${num} : retour depuis ${dernierX.toFixed(1)} (hauteur ${h.toFixed(1)})`); } dernierX = x;
    if (!vu && x > n.pointDeControle - 14) { vu = true; await p.screenshot({ path: `captures/niveau-${num}${TACTILE ? '-tactile' : ''}.png` }); }
    let droite = true, saut = false;
    const m = mob.findIndex(([a, , t]) => x > a - 2.2 && x < a + 5 + t + 0.6); const surMobile = m >= 0 && s.sol && Math.abs(h - mob[m][1] - 0.1) < 0.6 && !n.sol.some(([a, b, y]) => x >= a && x < b && Math.abs(h - y) < 0.3);
    const r = reb.find(([a]) => x > a - 0.5 && x < a + 7.5);
    if (s.sol) {
      const ici = [...n.sol, ...n.plateformes].find(([a, b, y]) => x >= a - 0.6 && x < b + 0.6 && Math.abs(h - y) < 0.25);
      if (surMobile) { const g = s.mobiles[m] / T; const fin = mob[m][0] + 2.5 + mob[m][2]; droite = g > fin - 0.5 || x < g - 0.6; if (g > fin - 0.5 && x > g + 1.6) saut = true; }
      else if (ici) {
        const [, fin, y] = ici; const suite = n.sol.find(([a, b]) => fin >= a && fin < b);
        if (n.plateformes.includes(ici) && suite && suite[1] < 1e3 && x > fin - 0.8 && suite[1] - fin < 4 && suite[1] < n.longueur) saut = true;
        if (x > fin - 0.8 && !(n.sol.includes(ici) && suite && suite[2] <= y) && !(n.plateformes.includes(ici) && suite && suite[2] <= y && !plats.some(([a, , q]) => a > fin && a - fin <= 4 && q >= y - 1 && q <= y + 3))) saut = true;
        const marche = n.sol.find(([a, , q]) => q > y && a - x > 0.4 && a - x < 1.5); if (marche) saut = true;
        const pl = n.plateformes.find(([a, , q]) => q > y && q - y <= 3 && a - x > 0.5 && a - x < 2 || (q > y && q - y <= 3 && x >= a && x < a + 1.5)); if (pl) saut = true;
        for (const [a] of [...n.pics, ...(n.blocs ?? [])]) if (a - x > 0.5 && a - x < 1.5 && Math.abs(y - (n.sol.find(([u, v]) => a >= u && a < v)?.[2] ?? 0)) < 0.2) { saut = true; petit = fin - a < 5 && !suite; }
        const mm = mob.findIndex(([a]) => a - x > 0 && a - x < 2.3); if (mm >= 0) { const g = s.mobiles[mm] / T - 2.5; const pres = g - x < 1.9; droite = pres; saut = pres && x > fin - 1.2; if (!pres && x < fin - 0.9) droite = true; }
        const j = jets.find(([a]) => a - x > 0.6 && a - x < 2.6); if (j && y < 5) { const q = (s.t + j[1]) % 3400; if (q > 1100) { droite = false; if (a0(j[0]) - x < 1.6) await mettre('g', true); } }
      }
    } else if (r && s.vy > 0 && x > r[0] + 4.2 && h < r[1] + 6 && s.vy > 60 && h > r[1] && x < r[0] + 6.6) droite = false;
    if (droite) await mettre('g', false);
    await mettre('d', droite); if (!saut && s.vy >= 0 && Date.now() - appui > 160 || petit && Date.now() - appui > 60 && s.vy < 0) { await mettre('s', false); petit = false; }
    if (saut && s.sol && Date.now() - appui > 160) { if (bas.has('s')) await mettre('s', false); await mettre('s', true); appui = Date.now(); }
    if (Date.now() - tir > 340) { tir = Date.now(); await mettre('t', true); } else await mettre('t', false);
    await p.waitForTimeout(6);
  }
  for (const q of [...bas]) await mettre(q, false);
  const duree = ((Date.now() - t0) / 1000).toFixed(0); if (!s.ecran) { await p.screenshot({ path: `captures/blocage-${num}.png` }); }
  ok(!!s.ecran && s.prises === 3, `niveau ${num}, ${n.nom} : ${s.ecran ? 'terminé' : `arrêté en x=${(s.x / T).toFixed(1)}`}, ${s.prises} étincelles, ${morts} retour(s), ${duree} s`);
  if (s.ecran === 'fin') { ok((await p.textContent('#t-fin')).includes('obtenu'), '  fragment annoncé'); await p.click('[data-action=suivant]'); await p.waitForTimeout(500); ok((await lire()).niveau === num + 1, '  le niveau suivant s\'ouvre'); }
  if (!reste || s.ecran !== 'fin') break; num++; }
  ok(!erreurs.length, `  aucune erreur ${erreurs.slice(0, 3)}`); await c.close();
}
const a0 = (v) => v;
if (arg.includes('--enchaine')) await jouer(liste[0], 7 - liste[0]).catch((e) => ok(false, String(e).slice(0, 300)));
else for (const l of liste) await jouer(l).catch((e) => ok(false, `niveau ${l} : ${String(e).slice(0, 200)}`));
await nav.close(); await serveur.close(); console.log(echecs ? `${echecs} échec(s)` : 'Tout est bon'); process.exit(echecs ? 1 : 0);
