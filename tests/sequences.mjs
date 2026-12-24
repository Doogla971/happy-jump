// Vidéos, solutions de secours, victoire, partage et carte. Usage : npm run build && node tests/sequences.mjs [numéros]
import { chromium } from 'playwright';
import { preview } from 'vite';
import { mkdirSync } from 'node:fs';
const filtre = process.argv[2]; const port = 4270 + Number(filtre?.[0] ?? 9);
const serveur = await preview({ preview: { port, strictPort: true }, logLevel: 'error' }); mkdirSync('captures', { recursive: true });
const nav = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let echecs = 0; const ok = (c, m) => { console.log(`${c ? 'ok   ' : 'ÉCHEC'} ${m}`); if (!c) echecs++; };
async function page(sauvegarde, options = {}, sansVideo = false) {
  const c = await nav.newContext({ viewport: { width: 1100, height: 680 }, permissions: ['clipboard-read', 'clipboard-write'], ...options });
  if (sauvegarde) await c.addInitScript((s) => { if (!localStorage.getItem('happy-jump-2027')) localStorage.setItem('happy-jump-2027', s); }, JSON.stringify({ v: 1, fragments: [], cours: null, son: true, effetsReduits: false, ...sauvegarde }));
  const p = await c.newPage(); p.erreurs = []; p.on('pageerror', (e) => p.erreurs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/videos\//.test(m.location().url) && p.erreurs.push(m.text()));
  if (sansVideo) await p.route('**/videos/**', (r) => r.abort());
  await p.goto(`http://localhost:${port}/`); await p.waitForSelector('[data-pret=oui]'); return p;
}
const ecran = (p) => p.evaluate(() => document.querySelector('.ecran.ouvert')?.id ?? null);
const attendre = async (p, id, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ecran(p) === id) return true; await p.waitForTimeout(80); } return false; };
const SIX = [1, 2, 3, 4, 5, 6]; const FIN = { niveau: 7, etincelles: [0, 1, 2], pointDeControle: true };
/** Court du dernier point de contrôle jusqu'à la grande horloge, en sautant et en tirant. */
async function finir(p) {
  await p.click('[data-action=continuer]'); await p.keyboard.down('ArrowRight'); const t = Date.now(); let tir = false;
  while (Date.now() - t < 22000) { const s = await p.evaluate(() => window.__happyJump()); if (s.x / 16 > 139.4) break; const x = s.x / 16; await p.keyboard[(tir = !tir) ? 'down' : 'up']('x'); const v = [83, 104].some((a) => a - x > 0.4 && a - x < 1.5) || (x > 91 && x < 91.6); await p.keyboard[v ? 'down' : 'up']('Space'); await p.waitForTimeout(12); }
  await p.keyboard.up('ArrowRight'); await p.keyboard.up('Space'); await p.keyboard.up('x');
}
async function introduction() {
  const p = await page(); ok(!(await p.evaluate(() => performance.getEntriesByType('resource').some((r) => /videos/.test(r.name)))), 'aucune vidéo chargée avant le clic');
  await p.click('[data-action=jouer]'); ok(await attendre(p, 'cinema', 2000), 'l\'introduction se lance'); await p.waitForTimeout(3200); ok(await p.evaluate(() => { const f = document.querySelector('#film'); return f.currentTime > 1.5 && !f.muted; }), 'la vidéo avance, avec le son'); await p.screenshot({ path: 'captures/intro.png' });
  await p.waitForFunction(() => !document.querySelector('.ecran.ouvert') && window.__happyJump().etat === 'jeu', null, { timeout: 9000 }); ok((await p.evaluate(() => window.__happyJump().niveau)) === 1, 'puis le niveau 1 commence seul'); ok(!p.erreurs.length, `aucune erreur ${p.erreurs}`);
}
async function secours() {
  const p = await page(null, {}, true); await p.click('[data-action=jouer]'); ok(await attendre(p, 'histoire', 6500), 'vidéo absente : l\'histoire s\'affiche en texte'); await p.screenshot({ path: 'captures/histoire.png' }); await p.keyboard.press('Enter'); await p.waitForTimeout(400); ok((await p.evaluate(() => window.__happyJump().etat)) === 'jeu', 'et le jeu commence');
  const q = await page(null, { reducedMotion: 'reduce' }); await q.click('[data-action=jouer]'); ok(await attendre(q, 'histoire', 1500), 'mouvements réduits : pas de vidéo'); ok(!p.erreurs.length && !q.erreurs.length, `aucune erreur ${p.erreurs}${q.erreurs}`);
}
async function finale() {
  const p = await page({ fragments: SIX, cours: FIN, son: false }); await finir(p); ok(await attendre(p, 'cinema', 9000), 'niveau 7 terminé, la finale se lance'); await p.waitForTimeout(6800); ok(await p.evaluate(() => document.querySelector('#film').muted), 'le son coupé est respecté dans la vidéo'); await p.screenshot({ path: 'captures/finale.png' });
  ok(await p.evaluate(() => Math.abs(document.querySelector('#film').duration - 50) < 1), 'la cinématique dure 50 s'); ok(await attendre(p, 'victoire', 52000), 'puis l\'écran final, sans intervention'); await p.waitForTimeout(1500); await p.screenshot({ path: 'captures/victoire.png' });
  const t = await p.innerText('#victoire'); ok(/BONNE ANNÉE\s+2027 !/.test(t) && ['Malgré les obstacles et les épreuves de 2026, continuons à avancer, à croire en nos rêves et à construire notre avenir.', 'Que cette nouvelle année soit plus belle, riche en créativité, en innovation et en partage.', 'Que nos idées prennent vie, que nos projets se réalisent et que nos rêves deviennent réalité.', 'Osons, créons et avançons ensemble', 'Roger FLOCAN', 'DIGITAL MÉDIATION', 'https://digitalmediation.fr'].every((m) => t.includes(m)), 'message complet');
  await p.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); }); await p.click('[data-action=partager]'); await p.waitForTimeout(300); ok(/Lien copié/.test(await p.innerText('#partage')) && (await p.evaluate(() => navigator.clipboard.readText())).startsWith('http://localhost'), 'partage : lien copié, avec un message visible');
  ok((await p.evaluate(() => JSON.parse(localStorage.getItem('happy-jump-2027')).fragments.length)) === 7, 'sept fragments sauvegardés');
  const lien = p.locator('#victoire a.bouton'); ok((await lien.innerText()) === 'Découvrir Digital Médiation' && (await lien.getAttribute('href')) === 'https://digitalmediation.fr' && (await lien.getAttribute('target')) === '_blank', 'le troisième bouton mène au site'); ok(await p.locator('#victoire .rangee > *').count() === 3, 'trois boutons');
  await p.reload(); await p.waitForSelector('[data-pret=oui]'); await p.click('#accueil [data-action=carte]'); ok(await p.locator('#etapes .fait').count() === 7, 'la carte montre sept niveaux terminés'); await p.click('[data-action=finale]'); await attendre(p, 'cinema', 2000); await p.waitForTimeout(1200); await p.click('[data-action=passer]'); ok(await attendre(p, 'victoire', 1500), 'la finale peut être revue et passée');
  await p.click('[data-action=rejouer]'); await p.waitForTimeout(500); ok((await p.evaluate(() => window.__happyJump())).niveau === 1, 'Rejouer relance le niveau 1'); ok(!p.erreurs.length, `aucune erreur ${p.erreurs}`);
}
async function finaleSecours() {
  const p = await page({ fragments: SIX, cours: FIN }, { reducedMotion: 'reduce' }); await finir(p); await p.waitForTimeout(7600); await p.screenshot({ path: 'captures/finale-jeu.png' });
  ok(await attendre(p, 'victoire', 12000), 'mouvements réduits : la porte s\'ouvre dans le jeu, puis la victoire'); await p.screenshot({ path: 'captures/victoire-reduite.png' }); ok(!p.erreurs.length, `aucune erreur ${p.erreurs}`);
}
async function carte() {
  const p = await page({ fragments: [1, 2], son: false }); await p.click('#accueil [data-action=carte]'); ok(await p.locator('#etapes button:disabled').count() === 4 && await p.locator('#etapes .ouvert').count() === 1 && await p.locator('#etapes .fait').count() === 2, 'carte : 2 terminés, 1 à jouer, 4 verrouillés');
  ok((await p.evaluate(() => document.activeElement.dataset.niveau)) === '3', 'le prochain niveau est sélectionné'); await p.keyboard.press('ArrowUp'); await p.keyboard.press('Enter'); await p.waitForTimeout(500); let s = await p.evaluate(() => window.__happyJump()); ok(s.etat === 'jeu' && s.niveau === 2, 'on peut rejouer un niveau terminé au clavier');
  await p.keyboard.press('Escape'); await p.click('#pause [data-action=carte]'); ok(await ecran(p) === 'carte', 'la pause ramène à la carte'); await p.keyboard.press('Escape'); ok(await ecran(p) === 'accueil', 'Échap ramène à l\'accueil');
  await p.click('[data-action=effacer]'); ok(await ecran(p) === 'confirmer', 'repartir de zéro demande une confirmation'); await p.click('[data-action=conf-non]'); ok((await p.evaluate(() => JSON.parse(localStorage.getItem('happy-jump-2027')).fragments.length)) === 2, 'Non conserve la partie');
  await p.click('[data-action=effacer]'); await p.click('[data-action=conf-oui]'); ok((await p.evaluate(() => JSON.parse(localStorage.getItem('happy-jump-2027')).fragments.length)) === 0, 'Oui efface la partie'); ok(!p.erreurs.length, `aucune erreur ${p.erreurs}`);
}
const lot = [introduction, secours, finale, finaleSecours, carte];
for (const [i, f] of lot.entries()) if (!filtre || filtre.includes(String(i))) { console.log(`--- ${f.name}`); await f().catch((e) => ok(false, String(e).slice(0, 300))); }
await nav.close(); await serveur.close(); console.log(echecs ? `${echecs} échec(s)` : 'Tout est bon'); process.exit(echecs ? 1 : 0);
