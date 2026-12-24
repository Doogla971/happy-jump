import Phaser from 'phaser';
import type { Commandes } from '../core/commandes';

const VITESSE = 128, ACCEL_SOL = 900, ACCEL_AIR = 700, FREIN = 1300;
export const GRAVITE = 900;
const IMPULSION = 345;          // environ 4 tuiles de haut
const COYOTE = 130, MEMOIRE = 150; // millisecondes de tolérance avant et après le bord

export class Piko extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  libre = true;
  /** Jusqu'à quand Piko est repoussé, puis protégé (temps de la scène). */
  sonne = 0; protege = 0; private geste = 0;
  private auSolDepuis = 0; private sautDemande = -1e9; private enSaut = false; private atterri = -1e9; private volait = false;
  constructor(scene: Phaser.Scene, x: number, y: number, private cmd: Commandes, private quand: { saut(): void; sol(): void }) {
    super(scene, x, y, 'piko', 0);
    scene.add.existing(this); scene.physics.add.existing(this);
    this.setOrigin(0.5, 1).setDepth(10);
    this.body.setSize(16, 38).setOffset(17, 10).setGravityY(GRAVITE).setMaxVelocityY(400);
    this.setCollideWorldBounds(true);
  }
  static animations(scene: Phaser.Scene): void {
    const a = scene.anims; if (a.exists('repos')) return;
    const f = (frames: number[]) => a.generateFrameNumbers('piko', { frames });
    a.create({ key: 'repos', frames: f([0, 0, 0, 1, 1]), frameRate: 5, repeat: -1 });
    a.create({ key: 'marche', frames: f([2, 3, 4, 3]), frameRate: 10, repeat: -1 });
    a.create({ key: 'victoire', frames: f([8, 9]), frameRate: 5, repeat: -1 });
  }
  replacer(x: number, y: number): void {
    this.setPosition(x, y).setVelocity(0, 0).setFlipX(false); this.enSaut = false; this.sautDemande = -1e9; this.volait = false; this.sonne = 0;
  }
  get auSol(): boolean { return (this.body.blocked.down || this.body.touching.down) && this.body.velocity.y > -1; }
  /** Lancé en l'air par un nuage : ce n'est pas un saut, la hauteur ne dépend pas du bouton. */
  rebondir(): void { this.setVelocityY(-470); this.enSaut = false; this.auSolDepuis = -1e9; this.sautDemande = -1e9; this.volait = false; }
  tirer(t: number): void { this.geste = t + 130; }
  /** Repousse Piko loin de l'obstacle, sans rien lui faire perdre. */
  repousser(t: number, sens: number): void {
    this.setVelocity(sens * 150, -190); this.enSaut = false; this.sonne = t + 300; this.protege = t + 1400;
  }
  avancer(t: number, dt: number): void {
    const b = this.body; const s = dt / 1000; const sol = this.auSol;
    const libre = this.libre && t >= this.sonne;
    const dir = libre ? this.cmd.direction : 0;
    const v = b.velocity.x; const cible = dir * VITESSE;
    const a = dir === 0 || dir * v < 0 ? FREIN : sol ? ACCEL_SOL : ACCEL_AIR;
    if (libre) this.setVelocityX(v < cible ? Math.min(cible, v + a * s) : Math.max(cible, v - a * s));
    if (dir) this.setFlipX(dir < 0);

    if (sol) { this.auSolDepuis = t; if (b.velocity.y >= 0) this.enSaut = false; if (this.volait) { this.atterri = t; this.quand.sol(); } }
    this.volait = !sol && Math.abs(b.velocity.y) > 60;
    if (this.cmd.prendreSaut() && libre) this.sautDemande = t;
    if (t - this.sautDemande < MEMOIRE && t - this.auSolDepuis < COYOTE && !this.enSaut) {
      this.setVelocityY(-IMPULSION); this.enSaut = true; this.sautDemande = -1e9; this.auSolDepuis = -1e9; this.quand.saut();
    }
    // Relâcher tôt donne un petit saut.
    if (this.enSaut && !this.cmd.sautTenu && b.velocity.y < -140) this.setVelocityY(-140);

    this.setAlpha(t < this.protege ? 0.6 : 1);
    if (t < this.sonne) { this.anims.stop(); this.setFrame(6); }
    else if (t < this.geste) { this.anims.stop(); this.setFrame(11); }
    else if (!sol) { this.anims.stop(); this.setFrame(b.velocity.y < 30 ? 5 : 6); }
    else if (Math.abs(b.velocity.x) > 12) { this.anims.play('marche', true); this.anims.timeScale = Math.max(0.5, Math.abs(b.velocity.x) / VITESSE); }
    else if (t - this.atterri < 110) { this.anims.stop(); this.setFrame(7); }
    else { this.anims.timeScale = 1; this.anims.play('repos', true); }
  }
}
