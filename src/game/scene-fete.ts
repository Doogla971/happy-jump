import Phaser from 'phaser';
import type { Effet } from '../audio/son';
import { FEUILLES, images } from './images';
import { FETE } from './scene-niveau';

/** Décor de l'écran de victoire : la place en fête, Piko et ses amis dansent sous les feux d'artifice. */
export class SceneFete extends Phaser.Scene {
  private reduit = false; private marge = 34; private objets: Phaser.GameObjects.GameObject[] = [];
  constructor(private effet: (e: Effet) => void) { super('fete'); }
  init(d: { reduit: boolean; marge: number }): void { this.reduit = d.reduit; this.marge = d.marge; }
  preload(): void {
    for (const k of ['ciel-6', 'loin-6', 'milieu-6', 'tuiles-6', 'piko', 'tic', 'luma', 'fille', 'gars', 'bonhomme', 'grain', 'ballons', 'lampadaire']) {
      if (this.textures.exists(k)) continue; const f = FEUILLES[k];
      if (f) this.load.spritesheet(k, images[k], { frameWidth: f[0], frameHeight: f[1] }); else this.load.image(k, images[k]);
    }
  }
  create(): void {
    this.objets = []; this.cameras.main.setRoundPixels(true); this.poser(); this.effet('fete');
    this.scale.on(Phaser.Scale.Events.RESIZE, this.poser, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, this.poser, this));
    if (!this.reduit) this.time.addEvent({ delay: 750, loop: true, callback: () => this.feu() });
  }
  private poser(): void {
    this.objets.forEach((o) => { this.tweens.killTweensOf(o); o.destroy(); }); this.objets = [];
    const { width: W, height: H } = this.scale; const sol = H - this.marge; const o = this.objets; const cx = Math.round(W / 2);
    o.push(this.add.image(cx, H, 'ciel-6').setOrigin(0.5, 1).setScale(Math.max(1, W / 1000, H / 460)));
    for (const [k, y] of [['loin-6', sol - 20], ['milieu-6', sol + 28]] as const) { const a = this.add.image(cx, y, k).setOrigin(0.5, 1); o.push(a); if (a.width < W) o.push(this.add.image(cx + a.width, y, k).setOrigin(0.5, 1).setFlipX(true), this.add.image(cx - a.width, y, k).setOrigin(0.5, 1).setFlipX(true)); }
    o.push(this.add.tileSprite(0, sol, W, 16, 'tuiles-6').setOrigin(0).setTilePosition(0, 0).setVisible(false));
    for (let x = 0; x * 16 < W; x++) for (let y = 0; y * 16 < this.marge; y++) { const f = ((x * 7 + y * 3) % 4) + (y ? 4 : 0); o.push(this.add.image(x * 16 - f * 16, sol + y * 16, 'tuiles-6').setOrigin(0).setCrop(f * 16, 0, 16, 16)); }
    const danseurs: [string, number, number, number][] = [['gars', -92, 0, 300], ['fille', -50, 0, 260], ['piko', 0, 8, 340], ['bonhomme', 50, 0, 420], ['ballons', 96, 0, 900], ['gars', 130, 0, 280], ['fille', -134, 0, 320]];
    for (const [k, dx, f, duree] of danseurs) {
      if (Math.abs(dx) > W / 2 - 12) continue; const s = this.add.sprite(cx + dx, sol + 1, k, FEUILLES[k] ? f : undefined).setOrigin(0.5, 1).setDepth(k === 'piko' ? 6 : 5).setFlipX(dx > 100); o.push(s);
      if (!this.reduit) this.tweens.add({ targets: s, y: sol - (k === 'piko' ? 16 : 7), duration: duree, yoyo: true, repeat: -1, ease: 'Quad.Out' });
    }
    for (const [k, dx, dy] of (W > 400 ? [['tic', -172, 46], ['luma', 172, 46]] : [['tic', -28, 66], ['luma', 30, 72]]) as [string, number, number][]) { const s = this.add.sprite(cx + dx, sol - dy, k, 1).setDepth(6); o.push(s); if (!this.reduit) this.tweens.add({ targets: s, y: s.y - 8, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); }
    if (!this.reduit) o.push(this.add.particles(0, 0, 'grain', { x: { min: 0, max: W }, y: -6, lifespan: 9000, speedY: { min: 28, max: 60 }, speedX: { min: -16, max: 16 }, rotate: { min: 0, max: 360 }, scale: { min: 0.6, max: 1.1 }, tint: FETE, frequency: 60, advance: 9000 }).setDepth(9));
  }
  private feu(): void {
    const { width: W, height: H } = this.scale; const x = Phaser.Math.Between(20, W - 20), y = Phaser.Math.Between(16, Math.round(H * 0.42)); const t = Phaser.Math.RND.pick(FETE);
    const p = this.add.particles(x, y, 'grain', { speed: { min: 50, max: 90 }, lifespan: 1100, gravityY: 40, scale: { start: 0.9, end: 0.1 }, tint: [t, t, 0xfff7dd], emitting: false }).setDepth(2); p.explode(30); this.time.delayedCall(1300, () => p.destroy());
  }
}
