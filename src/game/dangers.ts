import Phaser from 'phaser';
import type { Effet } from '../audio/son';
import type { Commandes } from '../core/commandes';
import { HAUTEUR, TUILE, solSous, type Niveau } from '../levels/types';
import { PICS } from '../levels/niveaux';
import type { Piko } from './piko';

const CADENCE = 260, PORTEE = 900; // millisecondes entre deux tirs, durée de vol
const CORPS = { bonhomme: [22, 40, 8, 8], reveil: [22, 28, 4, 4], lanterne: [20, 26, 3, 9], nuage: [30, 18, 4, 4] } as const;
const px = (tuiles: number): number => tuiles * TUILE;
const dessus = (haut: number): number => HAUTEUR - haut * TUILE;
type Image = Phaser.Types.Physics.Arcade.ImageWithDynamicBody;
type Sprite = Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
interface Bonhomme { s: Sprite; de: number; a: number; force: number; fige: number }
interface Stalactite { i: Image; x: number; y: number; sol: number; etat: 'attend' | 'tremble' | 'tombe' | 'absente'; quand: number; distance: number }
interface Jet { vapeur: Phaser.GameObjects.Sprite; decalage: number; actif: boolean; x: number }
interface Liens { effet(e: Effet): void; eclats(x: number, y: number, teintes: number[], nombre: number): void; blesse(id: string, tuile: number, retirer: () => void): void }

/** Boules de neige, bonshommes grognons et pièges de glace. */
export class Dangers {
  private bonshommes: Bonhomme[] = []; private stalactites: Stalactite[] = [];
  private jets: Jet[] = [];
  private boules: Phaser.Physics.Arcade.Group; private dernierTir = -1e9;

  constructor(private scene: Phaser.Scene, n: Niveau, private piko: Piko, private cmd: Commandes, sol: Phaser.Tilemaps.TilemapLayer | Phaser.Tilemaps.TilemapGPULayer, d: { reduit: boolean; vitrine: boolean }, private liens: Liens) {
    const { physics } = scene;
    this.boules = physics.add.group();
    physics.add.collider(this.boules, sol, (b) => this.eclater(b as Image));

    for (const { type = 'bonhomme', x, de, a } of n.creatures) {
      const vole = type === 'lanterne' || type === 'nuage'; const y = dessus(solSous(n, x)) + (vole ? -14 : 1);
      const s = physics.add.sprite(px(x), y, type, 0).setOrigin(0.5, 1).setDepth(7); const [l, h, dx, dy] = CORPS[type];
      s.body.setSize(l, h).setOffset(dx, dy); if (vole && !d.reduit) scene.tweens.add({ targets: s, y: y - 7, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); s.setVelocityX(d.vitrine ? 0 : -22);
      if (!d.reduit && !vole) scene.tweens.add({ targets: s, angle: { from: -3, to: 3 }, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      const b: Bonhomme = { s, de: px(de), a: px(a), force: 2, fige: 0 }; this.bonshommes.push(b);
      physics.add.overlap(this.boules, s, (p, q) => { const boule = (p === s ? q : p) as Image; if (boule.active) { this.eclater(boule); this.toucher(b); } });
      physics.add.overlap(piko, s, () => {
        const t = scene.time.now; if (b.force < 1 || t < piko.protege || !piko.libre) return;
        piko.repousser(t, piko.x < s.x ? -1 : 1); liens.effet('aie');
      });
    }
    n.pics.forEach(([x, l], i) => {
      const y = dessus(solSous(n, x)) + 2; const images = Array.from({ length: l }, (_, k) => scene.add.image(px(x + k) + 8, y, PICS[n.numero] ?? 'pics').setOrigin(0.5, 1).setDepth(7));
      const zone = scene.add.zone(px(x) + px(l) / 2, y - 5, px(l) - 6, 8); physics.add.existing(zone, true);
      const c = physics.add.overlap(piko, zone, () => {
        if (scene.time.now >= piko.protege && piko.libre) liens.blesse(`pics-${i}`, x, () => { c.destroy(); zone.destroy(); images.forEach((m) => m.destroy()); });
      });
    });
    (n.jets ?? []).forEach(([x, decalage], i) => {
      const y = dessus(solSous(n, x)); const cx = px(x) + 8; const buse = scene.add.image(cx, y + 2, 'buse').setOrigin(0.5, 1).setDepth(7);
      const vapeur = scene.add.sprite(cx, y - 8, 'vapeur', 0).setOrigin(0.5, 1).setDepth(8).setAlpha(0.9).setVisible(false);
      const zone = scene.add.zone(cx, y - 34, 10, 52); physics.add.existing(zone, true);
      const j: Jet = { vapeur, decalage, actif: false, x: cx }; this.jets.push(j);
      physics.add.overlap(piko, zone, () => {
        if (j.actif && scene.time.now >= piko.protege && piko.libre) liens.blesse(`jet-${i}`, x, () => { this.jets = this.jets.filter((v) => v !== j); j.actif = false; vapeur.destroy(); buse.destroy(); zone.destroy(); });
      });
    });
    n.stalactites.forEach(([x, h, distance = 96], i) => {
      const y = dessus(h) + 14; const im = physics.add.image(px(x) + 8, y, 'stalactite').setOrigin(0.5, 0).setDepth(5); im.body.setSize(8, 17);
      const g: Stalactite = { i: im, x: im.x, y, sol: dessus(solSous(n, x)), etat: 'attend', quand: 0, distance }; this.stalactites.push(g);
      physics.add.overlap(this.boules, im, (p, q) => { const b = (p === im ? q : p) as Image; if (b.active && g.etat !== 'absente') { this.eclater(b); this.briser(g); } });
      physics.add.overlap(piko, im, () => {
        if (g.etat !== 'tombe' || scene.time.now < piko.protege || !piko.libre) return;
        this.briser(g); liens.blesse(`stalactite-${i}`, x, () => { this.stalactites = this.stalactites.filter((v) => v !== g); im.destroy(); });
      });
    });
  }
  get actifs(): boolean[] { return this.jets.map((j) => j.actif); }
  get restants(): number { return this.bonshommes.filter((b) => b.force > 0).length; }

  avancer(t: number): void {
    const p = this.piko;
    if (this.cmd.prendreTir() && t >= p.sonne && t - this.dernierTir >= CADENCE) {
      this.dernierTir = t; const sens = p.flipX ? -1 : 1; p.tirer(t);
      const b = this.boules.create(p.x + sens * 14, p.y - 17, 'boule') as Image;
      b.setDepth(9).setCircle(4, 1, 1).setVelocity(sens * 270, -50).setGravityY(260); b.setData('fin', t + PORTEE); this.liens.effet('tir');
    }
    for (const b of [...this.boules.getChildren()] as Image[]) if (t > b.getData('fin')) b.destroy();
    for (const b of this.bonshommes) {
      if (b.force < 1) continue;
      if (t < b.fige) { b.s.setVelocityX(0); continue; }
      const v = b.s.body.velocity.x || -22; const sens = b.s.x <= b.de ? 1 : b.s.x >= b.a ? -1 : Math.sign(v);
      b.s.setVelocityX(sens * 22).setFlipX(sens < 0);
    }
    // Cycle : repos 1,7 s, petits nuages d'avertissement 0,5 s, jet 1,2 s.
    for (const j of this.jets) {
      const c = (t + j.decalage) % 3400; const actif = c > 2200; const alerte = c > 1700 && !actif;
      if (actif && !j.actif && Math.abs(p.x - j.x) < 200) this.liens.effet('vapeur');
      j.actif = actif; j.vapeur.setVisible(actif || alerte).setFrame(Math.floor(t / 90) % 3).setScale(1, alerte ? 0.2 : Math.min(1, 0.3 + (c - 2200) / 130));
    }
    for (const g of this.stalactites) {
      if (g.etat === 'attend' && p.y > g.y + 10 && Math.abs(p.x - g.x) < g.distance) { g.etat = 'tremble'; g.quand = t + 600; this.liens.effet('glace'); }
      else if (g.etat === 'tremble') { g.i.x = g.x + (Math.floor(t / 50) % 2 ? 1 : -1); if (t > g.quand) { g.etat = 'tombe'; g.i.setX(g.x).setGravityY(900); } }
      else if (g.etat === 'tombe' && g.i.y + 17 >= g.sol) this.briser(g);
      else if (g.etat === 'absente' && t > g.quand && Math.abs(p.x - g.x) > g.distance + 20) { g.etat = 'attend'; g.i.enableBody(true, g.x, g.y, true, true); }
    }
  }
  private eclater(b: Image): void { this.liens.eclats(b.x, b.y, [0xffffff, 0xa9d8f5], 6); b.destroy(); }
  private toucher(b: Bonhomme): void {
    if (b.force < 1) return;
    b.force--; b.s.setFrame(1); b.fige = this.scene.time.now + 500;
    if (b.force) { this.liens.effet('touche'); return; }
    this.liens.effet('casse'); this.liens.eclats(b.s.x, b.s.y - 22, [0xffffff, 0xeaf6ff, 0xa9b8e8, 0xff6b6b], 26); b.s.disableBody(true, true);
  }
  private briser(g: Stalactite): void {
    this.liens.eclats(g.i.x, g.i.y + 12, [0xffffff, 0x5fa3dc], 9); this.liens.effet('glace');
    g.etat = 'absente'; g.quand = this.scene.time.now + 2500; g.i.setGravityY(0).disableBody(true, true);
  }
}
