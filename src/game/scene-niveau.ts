import Phaser from 'phaser';
import type { Commandes } from '../core/commandes';
import { Chutes, type Cours } from '../core/progression';
import type { Effet } from '../audio/son';
import { HAUTEUR, LARGEUR_MOBILE, LIGNES, RECUL, TUILE, solSous, trous, type Niveau } from '../levels/types';
import { FEUILLES, images } from './images';
import { Dangers } from './dangers';
import { Piko } from './piko';

export interface Evenements {
  pret(): void;
  etincelles(prises: number[]): void;
  message(texte: string, duree?: number): void;
  proposerAide(texte: string, accepter: () => void, refuser: () => void): void;
  progres(cours: Cours): void;
  termine(numero: number): void;
  effet(e: Effet): void;
}
export interface Depart { niveau: Niveau; cours: Cours | null; vitrine: boolean; reduit: boolean; tactile: () => boolean }

/** Rangées sous le niveau : en paysage tactile, la vue descend pour que les boutons ne cachent pas le sol. */
const SOUS_SOL = 3;
const px = (tuiles: number): number => tuiles * TUILE;
const dessus = (haut: number): number => HAUTEUR - haut * TUILE;

export class SceneNiveau extends Phaser.Scene {
  piko!: Piko;
  danger!: Dangers;
  private mobiles: { i: Phaser.Types.Physics.Arcade.ImageWithDynamicBody; de: number; a: number; sens: number; repos: number }[] = [];
  private horloge?: { x: number; y: number; annee: Phaser.GameObjects.Image; luma: Phaser.GameObjects.Sprite };
  private d!: Depart; private chutes!: Chutes; private prises!: Set<number>; private controle = false;
  private tic!: Phaser.GameObjects.Sprite; private lampe!: Phaser.GameObjects.Sprite; private porteHalo!: Phaser.GameObjects.Image;
  private ciel: Phaser.GameObjects.Image[] = []; private lune!: Phaser.GameObjects.Image;
  private passerelles!: Phaser.Physics.Arcade.StaticGroup; private aides = new Set<string>();
  private lus = new Set<number>(); private occupe = false; private rappel = 0; private feu = 0; private dernierSol = 0;

  constructor(private cmd: Commandes, private ev: Evenements) { super('niveau'); }

  init(d: Depart): void { this.d = d; }
  preload(): void {
    for (const [k, u] of Object.entries(images)) {
      // Les décors ne sont chargés que pour le niveau joué.
      const decor = /^(ciel|loin|milieu|tuiles)-(\d)$/.exec(k); if ((decor && +decor[2] !== this.d.niveau.numero) || k.startsWith('vignette') || this.textures.exists(k)) continue;
      const f = FEUILLES[k];
      if (f) this.load.spritesheet(k, u, { frameWidth: f[0], frameHeight: f[1] }); else this.load.image(k, u);
    }
  }

  create(d: Depart): void {
    this.d = d; const n = d.niveau; const L = px(n.longueur); const u = n.numero;
    this.chutes = new Chutes(); this.prises = new Set(d.cours?.etincelles ?? []); this.controle = d.cours?.pointDeControle ?? false;
    this.lus.clear(); this.aides.clear(); this.occupe = false; this.rappel = 0; this.feu = 0; this.ciel = [];
    Piko.animations(this);

    // Fonds : le ciel suit l'écran, le lointain et le village défilent plus lentement que le sol.
    this.ciel.push(this.add.image(0, 0, `ciel-${u}`).setOrigin(0.5, 1).setScrollFactor(0));
    this.lune = this.add.image(0, 0, 'lune').setScrollFactor(0);
    this.lune.setVisible(u === 1 || u === 7);
    if (u !== 2 && u !== 4 && u !== 5) for (const [x, y, v] of [[60, 210, 5], [330, 178, 8], [560, 232, 4]]) {
      const c = this.add.image(x, HAUTEUR - y, 'nuage-ciel').setScrollFactor(0.06, 1);
      if (!d.reduit) this.tweens.add({ targets: c, x: x + v * 12, duration: 24000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    for (const [k, y, f] of [[`loin-${u}`, dessus(2), 0.2], [`milieu-${u}`, dessus(1) - 4, 0.5]] as const) {
      const a = this.add.image(0, y, k).setOrigin(0, 1).setScrollFactor(f, 1); this.add.image(a.width, y, k).setOrigin(0, 1).setScrollFactor(f, 1).setFlipX(true);
    }
    if (u !== 5) for (const t of trous(n)) this.add.rectangle(px(t.debut), dessus(t.haut) + 14, px(t.fin - t.debut), px(t.haut + SOUS_SOL), 0x11152b, 0.8).setOrigin(0, 0);

    const carte = this.make.tilemap({ tileWidth: TUILE, tileHeight: TUILE, width: n.longueur, height: LIGNES + SOUS_SOL });
    const jeu = carte.addTilesetImage('tuiles', `tuiles-${u}`, TUILE, TUILE, 0, 0)!;
    const sol = carte.createBlankLayer('sol', jeu)!.setDepth(6);
    const plats = carte.createBlankLayer('plateformes', jeu)!.setDepth(6);
    for (const [a, b, h] of n.sol) for (let x = a; x < b; x++) for (let y = -SOUS_SOL; y < h; y++) sol.putTileAt((y === h - 1 ? 0 : 4) + ((x * 7 + (y + SOUS_SOL) * 3) % 4), x, LIGNES - 1 - y);
    for (const [a, b, h] of n.plateformes) for (let x = a; x < b; x++) plats.putTileAt(x === a ? 8 : x === b - 1 ? 10 : 9, x, LIGNES - h);
    for (const [a, l] of n.blocs ?? []) for (let x = a; x < a + l; x++) sol.putTileAt(x === a ? 14 : 15, x, LIGNES - 1 - solSous(n, x));
    sol.setCollisionBetween(0, 7); sol.setCollision([14, 15]);
    plats.forEachTile((t) => { if (t.index >= 8) t.setCollision(false, false, true, false); });

    for (const o of n.decor) {
      const y = dessus(solSous(n, o.x)); const x = px(o.x) + 8;
      const s = this.add.sprite(x, y + (o.type === 'sapin' ? 3 : 1), o.type, o.type === 'lampadaire' ? 1 : undefined).setOrigin(0.5, 1).setDepth(5);
      if (o.type === 'engrenage') { s.setOrigin(0.5).setPosition(x, y - 14); if (!d.reduit) this.tweens.add({ targets: s, angle: 360, duration: 9000, repeat: -1 }); }
      if ((o.type === 'fille' || o.type === 'gars') && !d.reduit) this.tweens.add({ targets: s, y: y - 5, duration: 260, yoyo: true, repeat: -1, repeatDelay: 180 + (o.x % 5) * 60, ease: 'Quad.Out' });
      if (o.type === 'ballons' && !d.reduit) this.tweens.add({ targets: s, angle: { from: -3, to: 3 }, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      if (o.type === 'lampadaire') this.halo(x, y - 46, 0.9, 5);
    }

    // Point de contrôle et sortie
    const cx = px(n.pointDeControle); const cy = dessus(solSous(n, n.pointDeControle));
    this.lampe = this.add.sprite(cx, cy, 'lampadaire', this.controle ? 1 : 0).setOrigin(0.5, 1).setDepth(5);
    if (this.controle) this.halo(cx, cy - 46, 1.1, 5);
    const sx = px(n.sortie), sy = dessus(solSous(n, n.sortie));
    this.porteHalo = this.halo(sx, sy - 44, 2.2, 4); 
    if (u === 7) this.poserHorloge(sx, sy); else this.add.image(sx, sy, 'porte').setOrigin(0.5, 1).setDepth(5);

    // Piko et Tic
    this.physics.world.setBounds(0, -500, L, 1200, true, true, false, false);
    const x0 = this.controle ? n.pointDeControle : n.depart;
    this.piko = new Piko(this, px(x0), dessus(solSous(n, x0)), this.cmd, {
      saut: () => { this.ev.effet('saut'); this.poussiere(4); }, sol: () => { this.ev.effet('atterrir'); this.poussiere(6); },
    });
    this.tic = this.add.sprite(this.piko.x - 30, this.piko.y - 60, 'tic', 0).setDepth(9);
    this.physics.add.collider(this.piko, sol); this.physics.add.collider(this.piko, plats);
    this.mobiles = (n.mobiles ?? []).map(([x, h, trajet]) => {
      const i = this.physics.add.image(px(x) + px(LARGEUR_MOBILE) / 2, dessus(h) + 10, 'mobile').setDepth(6).setImmovable(true); i.body.setSize(80, 10).setOffset(0, 0);
      i.body.checkCollision.down = i.body.checkCollision.left = i.body.checkCollision.right = false; this.physics.add.collider(this.piko, i);
      return { i, de: i.x, a: i.x + px(trajet), sens: 1, repos: 0 };
    });
    for (const [x, h] of n.rebonds ?? []) {
      const i = this.physics.add.staticImage(px(x) + 56, dessus(h) + 12, 'rebond').setDepth(6); i.body.setSize(104, 12).setOffset(4, 5); i.body.checkCollision.down = i.body.checkCollision.left = i.body.checkCollision.right = false;
      this.physics.add.collider(this.piko, i, () => {
        if (!this.piko.body.touching.down || this.d.vitrine) return;
        this.piko.rebondir(); this.ev.effet('rebond'); if (!d.reduit) this.tweens.add({ targets: i, scaleY: 0.7, duration: 90, yoyo: true });
      });
    }
    this.passerelles = this.physics.add.staticGroup(); this.physics.add.collider(this.piko, this.passerelles);

    this.danger = new Dangers(this, n, this.piko, this.cmd, sol, d, {
      effet: (e) => this.ev.effet(e), eclats: (x, y, teintes, nombre) => this.eclats(x, y, teintes, nombre),
      blesse: (id, x, retirer) => this.echouer(id, px(x - RECUL), 'Attends le bon moment, puis saute ou passe sans t\'arrêter.', 'Tic peut faire fondre ce piège de glace.', () => { retirer(); this.ev.effet('aide'); this.ev.message('Tic a fait fondre la glace !', 3500); }),
    });

    n.etincelles.forEach(([x, h], i) => {
      if (this.prises.has(i)) return;
      const ex = px(x) + 8, ey = dessus(h) + 4; const lueur = this.halo(ex, ey, 0.75, 7);
      const e = this.physics.add.staticImage(ex, ey, 'etincelle').setDepth(8); e.body.setCircle(15, -5, -5);
      if (!d.reduit) this.tweens.add({ targets: [e, lueur], y: ey - 5, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.physics.add.overlap(this.piko, e, () => {
        if (this.prises.has(i)) return;
        this.prises.add(i); e.disableBody(true, true); lueur.destroy(); this.eclats(ex, ey, [0xffd166, 0xeaf6ff], 12);
        this.ev.effet('etincelle'); this.ev.etincelles([...this.prises]); this.noterProgres(); this.ticContent();
        if (this.prises.size === 3) this.ev.message('Bravo ! Maintenant, rejoins la porte dorée.');
      });
    });

    if (!d.reduit) this.add.particles(0, 0, 'grain', { x: { min: -20, max: 1000 }, y: -6, lifespan: 13000, speedY: { min: 18, max: 42 }, speedX: { min: -12, max: 4 }, scale: { min: 0.25, max: 0.75 }, alpha: { min: 0.5, max: 0.95 }, frequency: 70, advance: 13000 }).setScrollFactor(0).setDepth(12);

    const cam = this.cameras.main; cam.setRoundPixels(true).startFollow(this.piko, true, 0.12, 0.1, 0, 30);
    this.cadrer(); cam.centerOn(this.piko.x, this.piko.y - 30);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.cadrer, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, this.cadrer, this));
    this.ev.etincelles([...this.prises]); this.ev.pret();
  }

  get positions(): number[] { return this.mobiles.map((m) => m.i.x); }
  cadrer(): void {
    const { width: W, height: H } = this.scale; const cam = this.cameras.main;
    const boutons = this.d.tactile() && W > H && !this.d.vitrine; const bas = HAUTEUR + (boutons ? 40 : 0); cam.followOffset.y = boutons ? -20 : 30; const haut = Math.min(-80, bas - H);
    cam.setSize(W, H).setBounds(0, haut, px(this.d.niveau.longueur), bas - haut);
    for (const c of this.ciel) c.setPosition(Math.round(W / 2), H).setScale(Math.max(1, W / 1000, H / 460));
    this.lune.setPosition(Math.round(W * 0.76), Math.round(Math.max(66, H - 205)));
  }
  private halo(x: number, y: number, echelle: number, profondeur: number): Phaser.GameObjects.Image {
    return this.add.image(x, y, 'halo').setScale(echelle).setDepth(profondeur).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.8);
  }
  private eclats(x: number, y: number, teintes: number[], nombre: number, vie = 600, profondeur = 11): void {
    if (this.d.reduit) return;
    const p = this.add.particles(x, y, 'grain', { speed: { min: 30, max: 120 }, lifespan: vie, gravityY: 120, scale: { start: 1, end: 0.2 }, tint: teintes, emitting: false }).setDepth(profondeur);
    p.explode(nombre); this.time.delayedCall(vie + 100, () => p.destroy());
  }
  private poussiere(nombre: number): void {
    if (this.d.reduit || !this.piko) return;
    const p = this.add.particles(this.piko.x, this.piko.y - 1, 'grain', { speedX: { min: -40, max: 40 }, speedY: { min: -25, max: -5 }, lifespan: 280, scale: { start: 0.9, end: 0.2 }, emitting: false }).setDepth(9);
    p.explode(nombre); this.time.delayedCall(350, () => p.destroy());
  }
  private ticContent(): void { this.tic.setFrame(1); this.time.delayedCall(900, () => this.tic.setFrame(0)); }
  private noterProgres(): void { this.ev.progres({ niveau: this.d.niveau.numero, etincelles: [...this.prises].sort(), pointDeControle: this.controle }); }

  update(t: number, dt: number): void {
    const p = this.piko; const n = this.d.niveau;
    for (const m of this.mobiles) {
      if ((m.sens > 0 && m.i.x >= m.a) || (m.sens < 0 && m.i.x <= m.de)) { m.i.setX(m.sens > 0 ? m.a : m.de); m.sens *= -1; m.repos = t + 900; }
      m.i.setVelocityX(t < m.repos ? 0 : m.sens * 44);
    }
    p.avancer(t, Math.min(dt, 40));
    const cote = p.flipX ? 1 : -1; const k = 1 - Math.exp(-dt / 180);
    this.tic.x += (p.x + cote * 30 - this.tic.x) * k; this.tic.y += (p.y - 54 + (this.d.reduit ? 0 : Math.sin(t / 420) * 4) - this.tic.y) * k; this.tic.setFlipX(p.flipX);
    if (!this.d.reduit) this.porteHalo.setAlpha((this.prises.size === 3 ? 0.75 : 0.35) + Math.sin(t / 600) * 0.12);
    // La caméra regarde devant Piko, surtout en portrait où la vue est étroite.
    const suivi = this.cameras.main; const avance = suivi.width * (suivi.width < 400 ? 0.17 : 0.08);
    if (!this.d.vitrine) suivi.followOffset.x += (cote * avance - suivi.followOffset.x) * (1 - Math.exp(-dt / 450));
    if (this.d.vitrine || this.occupe) return;
    this.danger.avancer(t);
    if (n.numero === 3 && !this.d.reduit && t > this.feu) { this.feu = t + 1700; this.eclats(p.x + Phaser.Math.Between(-60, 260), Phaser.Math.Between(20, 70), [0xff6b6b, 0x5de2d0, 0xffd166], 22, 900, 3); }
    if (this.occupe) return;
    if (p.auSol) this.dernierSol = p.x;

    const c = p.x / TUILE;
    n.messages.forEach((m, i) => { if (!this.lus.has(i) && c >= m.x && c < m.x + 8) { this.lus.add(i); if (!(this.controle && m.x < n.pointDeControle)) this.ev.message(this.d.tactile() ? m.tactile : m.clavier); } });
    if (!this.controle && c >= n.pointDeControle && p.auSol) {
      this.controle = true; this.lampe.setFrame(1); this.halo(this.lampe.x, this.lampe.y - 46, 1.1, 5); this.eclats(this.lampe.x, this.lampe.y - 46, [0xffd166], 10);
      this.ev.effet('controle'); this.ev.message('Point de contrôle allumé !', 2500); this.noterProgres();
    }
    if (p.y > HAUTEUR + 60) this.tomber();
    else if (Math.abs(p.x - px(n.sortie)) < 14 && p.auSol) {
      if (this.prises.size === 3) this.finir();
      else if (t > this.rappel) {
        this.rappel = t + 5000; const m = 3 - this.prises.size; const i = [0, 1, 2].find((q) => !this.prises.has(q))!;
        this.ev.message(`Il manque ${m} étincelle${m > 1 ? 's' : ''}. ${n.etincelles[i][0] < c ? 'Regarde plus à gauche !' : 'Regarde autour de toi !'}`);
      }
    }
  }

  private tomber(): void {
    const n = this.d.niveau; const x = this.dernierSol / TUILE;
    const trou = trous(n).reduce((a, b) => (Math.abs((b.debut + b.fin) / 2 - x) < Math.abs((a.debut + a.fin) / 2 - x) ? b : a));
    this.echouer(trou.id, px(this.controle ? n.pointDeControle : n.depart), n.indice, 'Tic peut ajouter une passerelle au-dessus de ce trou.', () => this.passerelle(trou));
  }
  /** Retour rapide, sans rien perdre ; indice puis aide facultative si le même passage résiste. */
  private echouer(id: string, retour: number, indice: string, proposition: string, aider: () => void): void {
    if (this.occupe) return;
    this.occupe = true; this.piko.libre = false; this.piko.setVelocityX(0); this.ev.effet('chute');
    const soutien = this.chutes.noter(id); const cam = this.cameras.main; const duree = this.d.reduit ? 1 : 160;
    cam.fadeOut(duree, 17, 21, 43);
    this.time.delayedCall(duree + 40, () => {
      this.piko.replacer(retour, dessus(solSous(this.d.niveau, retour / TUILE))); this.piko.protege = this.time.now + 1200;
      this.tic.setPosition(this.piko.x - 30, this.piko.y - 54); cam.centerOn(this.piko.x, this.piko.y - 30);
      cam.fadeIn(duree, 17, 21, 43); this.piko.libre = true; this.occupe = false;
      if (soutien === 'indice') this.ev.message(indice, 6000);
      if (soutien === 'aide') this.ev.proposerAide(proposition, () => { this.chutes.clore(id); aider(); }, () => this.chutes.clore(id));
    });
  }
  private passerelle(t: { id: string; debut: number; fin: number; haut: number }): void {
    if (this.aides.has(t.id)) return; this.aides.add(t.id);
    for (let x = t.debut; x < t.fin; x++) {
      const s = this.passerelles.create(px(x) + 8, dessus(t.haut) + 8, 'tuiles', x === t.debut ? 11 : x === t.fin - 1 ? 13 : 12) as Phaser.Physics.Arcade.Sprite; s.setDepth(6);
    }
    this.ev.effet('aide'); this.ev.message('Une passerelle turquoise t\'attend au prochain trou !', 5000);
  }

  private finir(): void {
    this.occupe = true; const p = this.piko; const n = this.d.niveau; p.libre = false; p.setVelocity(0, 0); p.body.setAllowGravity(false).setGravityY(0); p.setX(px(n.sortie)).setAlpha(1);
    this.ev.effet('fin'); this.ev.message('');
    if (n.numero === 7) { this.assembler(); return; }
    p.avancer = () => { p.anims.timeScale = 1; p.anims.play('victoire', true); };
    const x = p.x, y = p.y - 70; const f = this.add.image(x, y, `fragment-${n.numero}`).setDepth(12).setScale(0); const h = this.halo(x, y, 0, 11);
    this.reunir(x, y, () => { this.tweens.add({ targets: f, scale: 2, duration: this.d.reduit ? 1 : 420, ease: 'Back.Out' }); this.tweens.add({ targets: h, scale: 1.4, duration: 400 }); });
    this.time.delayedCall(2300, () => this.ev.termine(n.numero));
  }
  /** Les trois étincelles se rejoignent pour former le fragment. */
  private reunir(x: number, y: number, suite: () => void): void {
    const trois = [-1, 0, 1].map((i) => this.add.image(x + i * 36, y + 26, 'etincelle').setDepth(12));
    this.tweens.add({ targets: trois, x, y, scale: 0.3, duration: this.d.reduit ? 1 : 650, ease: 'Cubic.In', onComplete: () => { trois.forEach((e) => e.destroy()); this.eclats(x, y, FETE, 36, 1300); suite(); } });
  }

  // ---- Niveau 7 : la grande horloge
  private poserHorloge(x: number, y: number): void {
    this.add.image(x, y + 4, 'horloge').setOrigin(0.5, 1).setDepth(4);
    const annee = this.add.image(x, y + 4 - 112, 'an-2026').setDepth(5); const luma = this.add.sprite(x - 116, y - 58, 'luma', 0).setDepth(8); this.halo(luma.x, luma.y, 1, 7);
    if (!this.d.reduit) this.tweens.add({ targets: luma, y: y - 66, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.horloge = { x: x - 85, y: y + 4 - 200, annee, luma };
  }
  /** Les sept fragments s'allument un à un autour du cadran. */
  private assembler(): void {
    const p = this.piko, h = this.horloge!; p.avancer = () => { p.anims.stop(); p.setFrame(10); }; h.luma.setFrame(1);
    this.reunir(p.x, p.y - 62, () => {
      PLACES.forEach(([x, y], i) => this.time.delayedCall(300 + i * 330, () => {
        const f = this.add.image(p.x, p.y - 62, `fragment-${i + 1}`).setDepth(12); this.ev.effet('etincelle');
        this.tweens.add({ targets: f, x: h.x + x, y: h.y + y, scale: 1.3, duration: this.d.reduit ? 1 : 420, ease: 'Cubic.Out', onComplete: () => { this.halo(f.x, f.y, 0.7, 6); this.eclats(f.x, f.y, FETE, 6); } });
      }));
      this.time.delayedCall(300 + 7 * 330 + 700, () => this.ev.termine(7));
    });
  }
  /** Ouverture de 2027 jouée par le moteur : remplace la vidéo si elle est absente, refusée ou passée en effets réduits. */
  ouvrirPorte(fin: () => void): void {
    const h = this.horloge!; const cx = h.annee.x, cy = h.annee.y; h.annee.setVisible(false); const c = this.add.image(cx, cy, 'compte-3').setDepth(12);
    [3, 2, 1].forEach((n, i) => this.time.delayedCall(i * 900, () => { c.setTexture(`compte-${n}`); this.ev.effet('compte'); if (!this.d.reduit) this.tweens.add({ targets: c, scale: { from: 1.25, to: 1 }, duration: 300 }); }));
    this.time.delayedCall(2700, () => {
      c.destroy(); h.annee.setTexture('an-2027').setVisible(true); this.ev.effet('fete'); const l = this.halo(cx, h.y + 170, 1, 7); this.tweens.add({ targets: l, scale: 4, duration: this.d.reduit ? 1 : 1500 });
      this.eclats(cx, cy, FETE, 60, 1500);
      this.piko.avancer = () => { this.piko.anims.play('victoire', true); };
    });
    this.time.delayedCall(5200, fin);
  }
}
/** Emplacements des sept fragments sur l'image de l'horloge, dans le sens des aiguilles. */
const PLACES = [[34, 117], [27, 79], [47, 45], [83, 27], [121, 45], [142, 79], [134, 117]] as const;
export const FETE = [0xff6b6b, 0xffd166, 0x5de2d0, 0x9b87f5, 0xeaf6ff];
