// Joue réellement le niveau 1 dans un navigateur, au clavier puis au tactile. Usage : npm run build && npm run test:jeu
import { chromium } from 'playwright';
import { preview } from 'vite';
import { existsSync, mkdirSync } from 'node:fs';
const serveur = await preview({ preview: { port: 4179 }, logLevel: 'error' }); const url = 'http://localhost:4179/';
mkdirSync('captures', { recursive: true });
const exe = ['/opt/pw-browsers/chromium/chrome-linux/chrome', '/usr/bin/google-chrome'].find(existsSync);
const nav = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const T = 16; let echecs = 0;
const ok = (c, m) => { console.log(`${c ? 'ok   ' : 'ÉCHEC'} ${m}`); if (!c) echecs++; };
const lire = (p) => p.evaluate(() => ({ ...window.__happyJump(), prises: document.querySelectorAll('#etincelles .prise').length, dialogue: document.querySelector('#dialogue.visible p')?.textContent, ecran: document.querySelector('.ecran.ouvert')?.id }));
const attendre = async (p, f, ms = 8000) => { const t = Date.now(); let s; while (Date.now() - t < ms) { s = await lire(p); if (f(s)) return s; await p.waitForTimeout(16); } return null; };

async function page(opts, sauvegarde) {
  const c = await nav.newContext(opts); if (sauvegarde) await c.addInitScript((s) => { if (!localStorage.getItem('happy-jump-2027')) localStorage.setItem('happy-jump-2027', s); }, sauvegarde);
  const p = await c.newPage(); p.erreurs = []; p.on('pageerror', (e) => p.erreurs.push(e.message)); p.on('console', (m) => m.type() === 'error' && p.erreurs.push(m.text())); p.on('requestfailed', (r) => !/videos\//.test(r.url()) && p.erreurs.push(r.url()));
  await p.goto(url); await p.waitForSelector('[data-pret=oui]'); return p;
}
/** Pilote : avance et saute juste avant chaque repère (en tuiles), au sol seulement. */
async function piloter(p, cmd, sauts, but, max = 60000) {
  const t0 = Date.now(); let s = await lire(p); await cmd.droite(true); let tenu = false, dernier = 0;
  while (Date.now() - t0 < max) {
    s = await lire(p); const x = s.x / T; if (process.env.TRACE && Math.abs(x - (globalThis.dx ?? -9)) > 1) { globalThis.dx = x; process.stdout.write(`${x.toFixed(1)}/${((272 - s.y) / T).toFixed(1)}${s.sol ? '_' : '^'}${s.prises} `); }
    if (but(s, x)) break;
    if (tenu && s.vy >= 0) { await cmd.saut(false); tenu = false; }
    if (!tenu && s.sol && sauts.some(([a, b]) => x >= a && x <= b)) { await cmd.saut(true); tenu = true; }
    if (cmd.tir && Date.now() - dernier > 330 && TIRS.some(([a, b]) => x >= a && x <= b)) { dernier = Date.now(); await cmd.tir(); }
    await p.waitForTimeout(8);
  }
  if (tenu) await cmd.saut(false); await cmd.droite(false); return { ...(await lire(p)), duree: (Date.now() - t0) / 1000 };
}
const clavier = (p, d = 'ArrowRight', s = 'Space') => ({ droite: (o) => p.keyboard[o ? 'down' : 'up'](d), saut: (o) => p.keyboard[o ? 'down' : 'up'](s), tir: () => p.keyboard.press('x') });
// Zones où sauter, en tuiles : marches, trous et plateformes du niveau 1.
const SAUTS = [[28.6, 30], [31.6, 36.5], [39.2, 40.2], [41, 42.2], [49.3, 50.7], [68.2, 70], [75, 76], [76.9, 77.7], [81, 82.2], [92.2, 94], [100, 101.2], [108, 109.2], [116.2, 117.7], [142.3, 143.7]];
// Zones où tirer, juste avant les bonshommes de neige.
const TIRS = [[16, 27], [54, 63], [92, 100], [125, 136]];

/** L'introduction peut être passée : Échap au clavier, bouton au tactile. */
async function passer(p, tactile) { await p.waitForSelector('#cinema.ouvert', { timeout: 3000 }); if (tactile) await p.tap('[data-action=passer]'); else await p.keyboard.press('Escape'); }

async function clavierComplet() {
  const p = await page({ viewport: { width: 1440, height: 900 } });
  await p.waitForTimeout(500); await p.screenshot({ path: 'captures/accueil-ordi.png' });
  ok((await lire(p)).ecran === 'accueil', 'accueil affiché'); await p.keyboard.press('Enter'); await passer(p);
  let s = await attendre(p, (q) => q.etat === 'jeu' && q.sol); ok(!!s, 'Entrée lance la partie');
  s = await attendre(p, (q) => q.dialogue); ok(/flèches/.test(s?.dialogue ?? ''), 'le tutoriel s\'affiche');
  const g = await piloter(p, clavier(p), SAUTS, (q, x) => { return x > 38.4 && x < 39 || x > 158 || q.ecran; });
  await p.screenshot({ path: 'captures/jeu-ordi.png' }); ok(g.prises >= 1, `première étincelle (${g.prises})`);
  await p.keyboard.press('Escape'); ok((await lire(p)).ecran === 'pause', 'Échap met en pause'); const x1 = (await lire(p)).x; await p.waitForTimeout(300); ok((await lire(p)).x === x1, 'la pause fige le jeu'); await p.screenshot({ path: 'captures/pause-ordi.png' }); await p.keyboard.press('Escape');
  s = await piloter(p, clavier(p, 'd', 'ArrowUp'), SAUTS, (q, x) => x > 160.2 || q.ecran || (x > 159.4 && q.prises === 3));
  console.log(`      arrivée x=${(s.x / T).toFixed(1)} étincelles=${s.prises} écran=${s.ecran}`);
  s = await attendre(p, (q) => q.ecran === 'fin', 6000); ok(!!s, 'fin du niveau avec trois étincelles'); ok(s?.bonshommes <= 1, `bonshommes détruits, restants : ${s?.bonshommes} (le troisième est sous le chemin haut)`); await p.screenshot({ path: 'captures/fin-ordi.png' });
  const m = await p.evaluate(() => JSON.parse(localStorage.getItem('happy-jump-2027'))); ok(m.fragments.join() === '1' && m.cours === null, 'fragment sauvegardé');
  await p.reload(); await p.waitForSelector('[data-pret=oui]'); ok((await p.textContent('#fragments b')) === '1/7', 'progression relue après rechargement'); ok(!p.erreurs.length, `aucune erreur ${p.erreurs}`);
}
async function chutes() {
  const p = await page({ viewport: { width: 1280, height: 720 } }, JSON.stringify({ v: 1, fragments: [], son: false, cours: { niveau: 1, etincelles: [0], pointDeControle: false } }));
  ok(!(await p.isVisible('[data-action=jouer]')) && await p.isVisible('[data-action=continuer]'), 'Continuer proposé si une partie existe'); ok((await p.textContent('#accueil [data-action=son]')) === 'Son : coupé', 'le son reste coupé');
  await p.click('[data-action=continuer]'); let s = await attendre(p, (q) => q.etat === 'jeu' && q.sol); ok(!!s && s.prises === 1, 'reprise de la partie avec son étincelle');
  for (let i = 1; i <= 4; i++) {
    await piloter(p, clavier(p), [[28.6, 30]], (q) => q.y > 300, 9000);
    s = await attendre(p, (q) => q.sol && Math.abs(q.x / T - 4) < 1.5, 3000); if (i === 1) ok(!!s && s.prises === 1, 'chute : retour rapide sans perte'); 
    if (i === 2) { s = await attendre(p, (q) => /juste avant le bord/.test(q.dialogue ?? ''), 1500); ok(!!s, 'indice après deux chutes'); }
  }
  s = await attendre(p, (q) => q.ecran === 'coup-de-pouce', 2000); ok(!!s, 'aide proposée à la quatrième chute'); await p.screenshot({ path: 'captures/aide.png' });
  await p.keyboard.press('Enter'); s = await piloter(p, clavier(p), [[28.6, 30]], (q, x) => x > 44.6 || q.y > 300, 12000); ok(s.x / T > 44 && s.y < 260, 'la passerelle permet de traverser sans sauter');
  ok(!p.erreurs.length, `aucune erreur ${p.erreurs}`);
}
async function pieges() {
  const p = await page({ viewport: { width: 1280, height: 720 } }); await p.keyboard.press('Enter'); await passer(p); await attendre(p, (q) => q.etat === 'jeu' && q.sol);
  const c = { ...clavier(p), tir: null };
  await c.droite(true); let s = await attendre(p, (q) => q.x / T > 21, 9000); let max = s.x, recul = 0; const t0 = Date.now();
  while (Date.now() - t0 < 4000 && recul < 8) { s = await lire(p); max = Math.max(max, s.x); recul = max - s.x; await p.waitForTimeout(16); }
  await p.screenshot({ path: 'captures/repousse.png' }); ok(recul >= 8 && s.bonshommes === 4, 'un bonhomme touché repousse Piko sans autre perte');
  s = await piloter(p, c, SAUTS.slice(0, 5), (q, x) => x > 48.5, 15000); await p.screenshot({ path: 'captures/pics.png' });
  for (let i = 1; i <= 4; i++) {
    await c.droite(true); await attendre(p, (q) => q.x / T > 49.5, 4000); s = await attendre(p, (q) => q.x / T < 48 && q.sol, 3000); await c.droite(false);
    if (i === 1) ok(!!s, 'les pics ramènent Piko juste avant'); await p.waitForTimeout(1300);
  }
  s = await attendre(p, (q) => q.ecran === 'coup-de-pouce', 2500); ok(!!s, 'aide proposée au quatrième essai'); await p.screenshot({ path: 'captures/aide-pics.png' });
  await p.keyboard.press('Enter'); s = await piloter(p, c, [], (q, x) => x > 55, 6000); ok(s.x / T > 54, 'les pics fondus ne gênent plus');
  ok(!p.erreurs.length, `aucune erreur ${p.erreurs}`);
}
async function stalactites() {
  const p = await page({ viewport: { width: 1280, height: 720 } }, JSON.stringify({ v: 1, fragments: [], son: false, cours: { niveau: 1, etincelles: [0], pointDeControle: true } }));
  await p.click('[data-action=continuer]'); await attendre(p, (q) => q.etat === 'jeu' && q.sol);
  let s = await piloter(p, clavier(p), [], (q, x) => x > 104.7, 12000); ok(s.x / T > 104.5, 'la première stalactite tombe devant Piko sans le toucher');
  ok(s.bonshommes === 3, 'bonhomme détruit sur le chemin bas'); await p.screenshot({ path: 'captures/stalactite.png' });
  await p.keyboard.down('ArrowRight'); s = await attendre(p, (q) => q.x / T < 103, 2500); await p.keyboard.up('ArrowRight'); ok(!!s && s.prises === 1, 'foncer sous la seconde : elle ramène Piko un peu avant');
  await p.waitForTimeout(500); s = await piloter(p, clavier(p), [], (q, x) => x > 107.6, 6000); ok(s.x / T > 107, 'stalactite tombée : le passage est libre');
  s = await piloter(p, clavier(p), [[107.8, 109.2], [116.2, 117.7], [142.3, 143.7]], (q, x) => /Il manque/.test(q.dialogue ?? '') || x > 163, 15000); ok(/Il manque 2 étincelles/.test(s.dialogue ?? ''), `la porte réclame les étincelles manquantes (${s.dialogue})`);
  ok(!p.erreurs.length, `aucune erreur ${p.erreurs}`);
}
async function tactile(nom, w, h, complet) {
  const p = await page({ viewport: { width: w, height: h }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  await p.waitForTimeout(400); await p.screenshot({ path: `captures/accueil-${nom}.png` }); await p.tap('[data-action=aide]'); await p.screenshot({ path: `captures/comment-${nom}.png` });
  const deborde = () => p.evaluate(() => [...document.querySelectorAll('.ecran.ouvert button,.ecran.ouvert h2,.ecran.ouvert li')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight); }).map((e) => e.textContent.trim().slice(0, 20)));
  ok(!(await deborde()).length, `${nom} : aide entièrement visible ${await deborde()}`); await p.tap('[data-action=fermer-aide]'); ok(!(await deborde()).length, `${nom} : accueil entièrement visible ${await deborde()}`);
  await p.tap('[data-action=jouer]'); await passer(p, true); let s = await attendre(p, (q) => q.etat === 'jeu' && q.sol); ok(!!s && await p.isVisible('.touche.saut'), `${nom} : commandes visibles (vue ${s?.w} × ${s?.h})`);
  const cdp = await p.context().newCDPSession(p); const pt = async (r) => { const b = await p.locator(`[data-role=${r}]`).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const D = { ...(await pt('d')), id: 1 }, S = { ...(await pt('s')), id: 2 }, F = { ...(await pt('t')), id: 3 }; const bas = new Map();
  const doigt = (P) => async (o) => { if (o) { bas.set(P.id, P); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [...bas.values()] }); } else { bas.delete(P.id); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [P] }); } };
  s = await piloter(p, { droite: doigt(D), saut: doigt(S), tir: async () => { await doigt(F)(true); await p.waitForTimeout(30); await doigt(F)(false); } }, SAUTS, (q, x) => (complet ? q.ecran || (x > 159.6 && q.prises === 3) || x > 163 : x > 38.4), 50000);
  ok(s.prises >= 1, `${nom} : courir et sauter à deux doigts (${s.prises} étincelle(s))`); ok(s.bonshommes < 4, `${nom} : tirer en courant (${4 - s.bonshommes} détruit(s))`); await p.screenshot({ path: `captures/jeu-${nom}.png` });
  if (complet) { ok(!!await attendre(p, (q) => q.ecran === 'fin', 6000), `${nom} : niveau terminé au tactile`); await p.screenshot({ path: `captures/fin-${nom}.png` }); }
  ok(await p.evaluate(() => scrollY === 0 && document.documentElement.scrollWidth <= innerWidth), `${nom} : la page ne défile pas`); ok(!p.erreurs.length, `${nom} : aucune erreur ${p.erreurs}`);
}
const lot = [clavierComplet, chutes, () => tactile('portrait', 390, 844, true), () => tactile('paysage', 844, 390, false), pieges, stalactites];
const filtre = process.argv[2]; for (const [i, f] of lot.entries()) if (!filtre || filtre.includes(String(i))) { console.log(`--- ${i}`); try { await f(); } catch (e) { ok(false, String(e).slice(0, 300)); } }
await nav.close(); await serveur.close(); console.log(echecs ? `${echecs} échec(s)` : 'Tout est bon'); process.exit(echecs ? 1 : 0);
