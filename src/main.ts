import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/jersey-15/latin-400.css';
import './style.css';
import Phaser from 'phaser';
import { Son } from './audio/son';
import { Commandes } from './core/commandes';
import { ecrire, estDebloque, lire, NB_NIVEAUX, recommencer, terminerNiveau } from './core/progression';
import { images } from './game/images';
import { SceneNiveau } from './game/scene-niveau';
import { SceneFete } from './game/scene-fete';
import { FRAGMENTS, NIVEAUX } from './levels/niveaux';
import { icone } from './ui/icones';

const $ = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s)!;
const app = $('#app');
const stockage = ((): Storage | null => { try { return window.localStorage; } catch { return null; } })();
const sauvegarde = lire(stockage);
const garder = (): void => { ecrire(stockage, sauvegarde); };
const mouvementReduit = matchMedia('(prefers-reduced-motion: reduce)');
const son = new Son(sauvegarde.son);
const cmd = new Commandes();
type Etat = 'accueil' | 'jeu' | 'pause' | 'carte' | 'fete';
let reponseAide: { oui(): void; non(): void } | null = null;
let minuterie = 0;

document.querySelectorAll<HTMLElement>('[data-icone]').forEach((e) => { e.innerHTML = icone(e.dataset.icone!); });
for (const n of ['etincelle', 'piko', 'tic']) document.documentElement.style.setProperty(`--img-${n}`, `url("${images[n]}")`);
cmd.brancherTactile($('#tactile'));

// ---- Tactile : affiché sur les écrans tactiles, ou dès le premier toucher.
const tactile = (oui: boolean): void => { if (app.dataset.tactile !== (oui ? 'oui' : 'non')) { app.dataset.tactile = oui ? 'oui' : 'non'; dimensionner(); if (jeu?.scene.isActive('niveau')) scene.cadrer(); } };
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') tactile(true); }, true);
addEventListener('keydown', (e) => { if (/^Arrow| $/.test(e.key) && app.dataset.tactile === 'oui' && !matchMedia('(any-pointer: coarse)').matches) tactile(false); });

// ---- Écrans
const ouverts = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('.ecran.ouvert')];
function ouvrir(id: string): void {
  const e = $(`#${id}`); e.classList.add('ouvert');
  const tous = [...e.querySelectorAll<HTMLButtonElement>('button')].filter((x) => !x.hidden); const b = tous.find((x) => x.matches('.principal')) ?? tous[0]; b?.focus({ preventScroll: true });
}
function fermer(id: string): void { $(`#${id}`).classList.remove('ouvert'); }
function etat(e: Etat): void { app.dataset.etat = e; cmd.actives = e === 'jeu'; if (e !== 'jeu') cmd.relacher(); son.adoucir(e === 'pause'); }

function dire(texte: string, duree = 4200): void {
  const d = $('#dialogue'); clearTimeout(minuterie);
  if (!texte) { d.classList.remove('visible'); return; }
  d.querySelector('p')!.textContent = texte; d.classList.add('visible'); minuterie = window.setTimeout(() => d.classList.remove('visible'), duree);
}
function afficherReglages(): void {
  document.querySelectorAll<HTMLElement>('[data-action="son"]').forEach((b) => {
    if (b.classList.contains('petit')) { b.innerHTML = icone(sauvegarde.son ? 'son' : 'muet'); b.setAttribute('aria-label', sauvegarde.son ? 'Couper le son' : 'Activer le son'); }
    else b.textContent = `Son : ${sauvegarde.son ? 'activé' : 'coupé'}`;
  });
  const e = $('[data-action="effets"]'); e.textContent = `Effets : ${reduit() ? 'réduits' : 'complets'}`;
  const partie = !!sauvegarde.cours || sauvegarde.fragments.length > 0;
  $('[data-action="continuer"]').hidden = !partie; $('[data-action="jouer"]').hidden = partie; $('#accueil [data-action="carte"]').hidden = !partie; $('[data-action="effacer"]').hidden = !partie;
  const f = $('#fragments'); f.querySelector('b')!.textContent = `${sauvegarde.fragments.length}/${NB_NIVEAUX}`; f.setAttribute('aria-label', `${sauvegarde.fragments.length} fragments sur ${NB_NIVEAUX}`);
}
const reduit = (): boolean => sauvegarde.effetsReduits || mouvementReduit.matches;

// ---- Moteur
const scene = new SceneNiveau(cmd, {
  pret: () => { app.dataset.pret = 'oui'; },
  etincelles: (p) => {
    document.querySelectorAll('#etincelles i').forEach((e, i) => e.classList.toggle('prise', i < p.length));
    $('#etincelles').setAttribute('aria-label', `${p.length} étincelle${p.length > 1 ? 's' : ''} sur 3`);
  },
  message: dire,
  proposerAide: (texte, oui, non) => { $('#aide-texte').textContent = texte; reponseAide = { oui, non }; suspendre(); ouvrir('coup-de-pouce'); },
  progres: (c) => { sauvegarde.cours = c; garder(); },
  termine: (n) => { terminerNiveau(sauvegarde, n); garder(); afficherReglages(); if (n === NB_NIVEAUX) void finale(); else resultat(n); },
  effet: (e) => { if (app.dataset.etat === 'jeu') son.jouer(e); },
});
const fete = new SceneFete((e) => son.jouer(e));
let courant = 1;
/** Agrandissement entier en pixels réels : le pixel art reste net sur tous les écrans. */
function mesure(): { w: number; h: number; e: number } {
  const z = $('#zone').getBoundingClientRect(); const r = window.devicePixelRatio || 1;
  const W = Math.max(1, z.width * r), H = Math.max(1, z.height * r);
  const e = Math.max(1, Math.min(Math.floor(W / 280), Math.floor(H / 240)));
  return { w: Math.ceil(W / e), h: Math.ceil(H / e), e: e / r };
}
let jeu: Phaser.Game | null = null;
function dimensionner(): void {
  if (!jeu?.canvas) return; const m = mesure();
  if (jeu.scale.width !== m.w || jeu.scale.height !== m.h) jeu.scale.resize(m.w, m.h);
  jeu.canvas.style.width = `${m.w * m.e}px`; jeu.canvas.style.height = `${m.h * m.e}px`;
}
function lancer(n: number, vitrine: boolean, reprendre: boolean): void {
  dire(''); jeu?.scene.stop('fete'); jeu?.scene.resume('niveau'); courant = n; const niveau = NIVEAUX[n - 1];
  $('#hud .long').textContent = `Niveau ${n} · ${niveau.nom}`; $('#hud .court').textContent = `Niv. ${n}`;
  jeu?.scene.start('niveau', { niveau, cours: reprendre ? sauvegarde.cours : null, vitrine, reduit: reduit(), tactile: () => app.dataset.tactile === 'oui' });
}
function toutFermer(): void { ouverts().forEach((e) => fermer(e.id)); (document.activeElement as HTMLElement | null)?.blur(); }
function suspendre(): void { etat('pause'); jeu?.scene.pause('niveau'); }
function reprendre(): void { toutFermer(); etat('jeu'); jeu?.scene.resume('niveau'); dimensionner(); }
let carton = 0;
// ---- Compteur anonyme, actif sur le site en ligne seulement : une partie par visite, et une de plus après chaque fin de jeu. Aucun cookie.
declare const __COMPTER__: boolean;
let aCompter = true, premiere = false;
function compter(): void {
  if (!aCompter) return; const p = premiere ? 1 : 0; aCompter = false; premiere = false;
  if (__COMPTER__) void fetch(`/api/partie?premiere=${p}`, { method: 'POST', keepalive: true, credentials: 'omit' }).catch(() => undefined);
}
function jouer(n: number, reprise = false): void {
  compter(); toutFermer(); if (!reprise) { sauvegarde.cours = null; garder(); }
  etat('jeu'); dimensionner(); lancer(n, false, reprise);
  const t = $('#titre-niveau'); t.querySelector('b')!.textContent = `Niveau ${n}`; t.querySelector('span')!.textContent = NIVEAUX[n - 1].nom;
  clearTimeout(carton); t.classList.add('visible'); carton = window.setTimeout(() => t.classList.remove('visible'), 1700);
}
/** Prochain niveau à découvrir, ou le dernier. */
const prochain = (): number => Math.min(NB_NIVEAUX, sauvegarde.fragments.length + 1);
function accueil(): void { toutFermer(); etat('accueil'); afficherReglages(); dimensionner(); lancer(prochain(), true, false); ouvrir('accueil'); }
function pause(): void { if (app.dataset.etat === 'jeu') { suspendre(); ouvrir('pause'); } }
function resultat(n: number): void {
  suspendre(); $('#fin-fragment').style.backgroundImage = `url("${images[`fragment-${n}`]}")`; $('#t-fin').textContent = `Fragment ${FRAGMENTS[n - 1]} obtenu !`;
  const r = NB_NIVEAUX - sauvegarde.fragments.length; $('#fin-texte').textContent = `${sauvegarde.fragments.length} fragment${sauvegarde.fragments.length > 1 ? 's' : ''} sur ${NB_NIVEAUX}. ${r ? `Encore ${r} avant minuit.` : 'Ils sont tous réunis !'}`; ouvrir('fin');
}
function carte(): void {
  toutFermer(); etat('carte'); jeu?.scene.stop('fete'); jeu?.scene.pause('niveau'); afficherReglages();
  $('#carte-texte').textContent = `${sauvegarde.fragments.length} fragment${sauvegarde.fragments.length > 1 ? 's' : ''} sur ${NB_NIVEAUX}`; $('[data-action="finale"]').hidden = sauvegarde.fragments.length < NB_NIVEAUX;
  $('#etapes').innerHTML = NIVEAUX.map(({ numero: n, nom }) => {
    const fait = sauvegarde.fragments.includes(n), ouvert = estDebloque(sauvegarde, n); const e = fait ? 'Terminé' : ouvert ? 'À jouer' : 'Verrouillé';
    return `<li class="${fait ? 'fait' : ouvert ? 'ouvert' : 'ferme'}"><button type="button" data-niveau="${n}" ${ouvert ? '' : 'disabled'} aria-label="Niveau ${n}, ${nom}, ${e}"><img src="${images[`vignette-${n}`]}" alt=""><span class="num">${n}</span><span class="nom">${nom}</span><span class="etat">${fait ? `<img src="${images[`fragment-${n}`]}" alt="">` : ouvert ? '' : icone('cadenas')}${e}</span></button></li>`;
  }).join('');
  ouvrir('carte'); $<HTMLButtonElement>(`[data-niveau="${prochain()}"]`)?.focus({ preventScroll: true });
}

// ---- Séquences vidéo : facultatives, toujours remplaçables par une version jouée par le jeu.
const film = $<HTMLVideoElement>('#film'); let finFilm: ((lue: boolean) => void) | null = null;
/** Vrai si la vidéo a été lue ou passée, faux si elle n'est pas disponible. */
function projeter(nom: string): Promise<boolean> {
  if (reduit()) return Promise.resolve(false);
  return new Promise((ok) => {
    toutFermer(); ouvrir('cinema'); son.couperMusique(true);
    const garde = window.setTimeout(() => finFilm?.(false), 5000);
    finFilm = (lue) => { finFilm = null; clearTimeout(garde); film.pause(); film.removeAttribute('src'); film.load(); fermer('cinema'); son.couperMusique(false); ok(lue); };
    film.onplaying = () => { clearTimeout(garde); $('#cinema').classList.add('lecture'); }; film.onended = () => finFilm?.(true); film.onerror = () => { if (film.getAttribute('src')) finFilm?.(false); };
    $('#cinema').classList.remove('lecture'); film.muted = !sauvegarde.son; film.src = `./videos/${nom}.mp4`; film.play().catch(() => { film.muted = true; film.play().catch(() => finFilm?.(false)); });
  });
}
async function introduction(): Promise<void> { suspendre(); if (await projeter('intro')) jouer(1); else { toutFermer(); ouvrir('histoire'); } }
async function finale(): Promise<void> {
  suspendre(); if (await projeter('finale')) { victoire(); return; }
  reprendre(); scene.ouvrirPorte(() => window.setTimeout(victoire)); // hors du calcul de l'image en cours
}
function victoire(): void {
  aCompter = true;
  toutFermer(); etat('fete'); $('#partage').textContent = ''; dimensionner(); jeu?.scene.stop('niveau'); ouvrir('victoire');
  // Les danseurs restent toujours au-dessus des boutons.
  const boutons = $('#victoire .rangee').getBoundingClientRect(), vue = $('#jeu canvas').getBoundingClientRect(), taille = jeu?.scale.height ?? 272;
  jeu?.scene.start('fete', { reduit: reduit(), marge: Math.max(34, Math.ceil(((vue.bottom - boutons.top) / vue.height) * taille) + 6) });
}
async function partager(): Promise<void> {
  const url = location.href.split(/[?#]/)[0]; const dire2 = (t: string): void => { $('#partage').textContent = t; };
  const donnees = { title: 'HAPPY JUMP 2027', text: 'J\'ai ouvert la porte de 2027 ! À ton tour :', url };
  try { if (navigator.share && (!navigator.canShare || navigator.canShare(donnees))) { await navigator.share(donnees); dire2('Merci du partage !'); return; } } catch (e) { if ((e as Error).name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); dire2('Lien copié ! Colle-le où tu veux.'); } catch { dire2(`Copie ce lien : ${url}`); }
}

const actions: Record<string, () => void> = {
  jouer: () => { premiere = true; void introduction(); }, commencer: () => jouer(1), passer: () => finFilm?.(true),
  continuer: () => { if (sauvegarde.cours) jouer(sauvegarde.cours.niveau, true); else if (sauvegarde.fragments.length < NB_NIVEAUX) jouer(prochain()); else carte(); },
  pause, reprendre, recommencer: () => jouer(courant), suivant: () => jouer(Math.min(NB_NIVEAUX, courant + 1)), accueil, carte, finale: () => { void projeter('finale').then(victoire); },
  rejouer: () => jouer(1), partager: () => void partager(),
  aide: () => { fermer('accueil'); ouvrir('aide'); }, 'fermer-aide': () => { fermer('aide'); ouvrir('accueil'); },
  son: () => { sauvegarde.son = !sauvegarde.son; son.regler(sauvegarde.son); film.muted = !sauvegarde.son; garder(); afficherReglages(); },
  effets: () => { sauvegarde.effetsReduits = !sauvegarde.effetsReduits; garder(); afficherReglages(); lancer(prochain(), true, false); },
  effacer: () => { fermer('accueil'); ouvrir('confirmer'); }, 'conf-non': () => { fermer('confirmer'); ouvrir('accueil'); },
  'conf-oui': () => { recommencer(sauvegarde); garder(); accueil(); },
  'aide-oui': () => { const r = reponseAide; reponseAide = null; reprendre(); r?.oui(); }, 'aide-non': () => { const r = reponseAide; reponseAide = null; reprendre(); r?.non(); },
};
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-action],[data-niveau]'); if (!b) return;
  son.demarrer(); if (b.dataset.niveau) jouer(+b.dataset.niveau); else actions[b.dataset.action!]?.(); son.jouer('clic');
  if (b.classList.contains('petit')) b.blur();
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' || (e.key.toLowerCase() === 'p' && app.dataset.etat === 'jeu')) {
    e.preventDefault(); const h = ouverts().at(-1)?.id;
    if (!h) pause(); else if (h === 'pause') reprendre(); else if (h === 'cinema') actions.passer(); else if (h === 'carte') accueil(); else if (h === 'aide') actions['fermer-aide'](); else if (h === 'confirmer') actions['conf-non'](); else if (h === 'coup-de-pouce') actions['aide-non']();
    return;
  }
  const h = ouverts().at(-1); if (!h || e.ctrlKey || e.metaKey || e.altKey) return;
  const pas = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Tab: e.shiftKey ? -1 : 1 }[e.key]; if (!pas) return;
  e.preventDefault(); const b = [...h.querySelectorAll<HTMLButtonElement>('button')].filter((x) => !x.hidden && !x.disabled); if (!b.length) return;
  const i = b.indexOf(document.activeElement as HTMLButtonElement); b[(i + pas + b.length) % b.length].focus();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); film.pause(); } else if (finFilm) void film.play().catch(() => finFilm?.(false)); son.suspendre(document.hidden); });
addEventListener('blur', () => { if (document.hasFocus()) return; pause(); });
addEventListener('pagehide', garder);

tactile(matchMedia('(hover: none) and (pointer: coarse)').matches);
try {
  const m = mesure();
  jeu = new Phaser.Game({
    type: Phaser.AUTO, parent: 'jeu', width: m.w, height: m.h, pixelArt: true, backgroundColor: '#11152B', banner: false,
    scale: { mode: Phaser.Scale.NONE }, audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } }, loader: { imageLoadType: 'HTMLImageElement' },
    callbacks: { postBoot: (g) => { g.scene.add('niveau', scene, false); g.scene.add('fete', fete, false); dimensionner(); accueil(); } },
  });
  new ResizeObserver(dimensionner).observe($('#zone'));
} catch { $('#erreur').classList.add('ouvert'); }
// Lecture seule, pour les tests automatiques.
Object.defineProperty(window, '__happyJump', { value: () => ({ etat: app.dataset.etat, x: scene.piko?.x, y: scene.piko?.y, bonshommes: scene.danger?.restants, niveau: courant, t: scene.time?.now, mobiles: scene.positions, jets: scene.danger?.actifs, vy: scene.piko?.body?.velocity.y, sol: scene.piko?.body?.blocked.down, w: jeu?.scale.width, h: jeu?.scale.height, fps: jeu?.loop.actualFps, rendu: jeu?.renderer.type }) });
