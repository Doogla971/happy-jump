/** Musique et effets originaux, synthétisés dans le navigateur : aucun fichier audio à charger. */
const f = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const _ = 0;
// Boucle de 8 mesures en do majeur, croches à 126 à la noire. Composition originale.
const CHANT = [
  76, _, 79, 76, 72, _, 74, 76, 77, _, 76, 74, 72, _, 69, _,
  74, _, 77, 74, 71, _, 72, 74, 76, 74, 72, 71, 72, _, _, _,
  76, _, 79, 81, 84, _, 81, 79, 77, _, 81, 79, 77, _, 76, _,
  74, 76, 77, 74, 79, _, 77, 74, 72, _, 76, 79, 84, _, _, _,
];
const BASSE = [48, 45, 50, 43, 48, 53, 50, 43];
const ACCORDS = [[60, 64, 67], [57, 60, 64], [62, 65, 69], [59, 62, 67], [60, 64, 67], [60, 65, 69], [62, 65, 69], [59, 62, 67]];
const CROCHE = 60 / 126 / 2;

export type Effet = 'saut' | 'etincelle' | 'atterrir' | 'chute' | 'controle' | 'clic' | 'aide' | 'fin' | 'tir' | 'touche' | 'casse' | 'glace' | 'aie' | 'rebond' | 'vapeur' | 'compte' | 'fete';

export class Son {
  private ctx: AudioContext | null = null;
  private general!: GainNode;
  private musique!: GainNode;
  private bruit!: AudioBuffer;
  private pas = 0;
  private prochain = 0;
  constructor(public actif: boolean) {}

  /** À appeler depuis un geste de l'utilisateur : rien ne joue avant. */
  demarrer(): void {
    try {
      if (!this.ctx) {
        const c = this.ctx = new AudioContext();
        this.general = c.createGain(); this.general.gain.value = this.actif ? 0.8 : 0; this.general.connect(c.destination);
        this.musique = c.createGain(); this.musique.gain.value = 0.5; this.musique.connect(this.general);
        this.bruit = c.createBuffer(1, c.sampleRate / 4, c.sampleRate);
        const d = this.bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.prochain = c.currentTime + 0.1;
        window.setInterval(() => this.planifier(), 60);
      }
      void this.ctx.resume().catch(() => {});
    } catch { this.ctx = null; /* pas d'audio : le jeu continue en silence */ }
  }
  regler(actif: boolean): void {
    this.actif = actif;
    if (this.ctx) this.general.gain.setTargetAtTime(actif ? 0.8 : 0, this.ctx.currentTime, 0.02);
  }
  /** Coupe tout quand la page est masquée. */
  suspendre(oui: boolean): void { if (this.ctx) void (oui ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }
  adoucir(oui: boolean): void { if (this.ctx && !this.muette) this.musique.gain.setTargetAtTime(oui ? 0.18 : 0.5, this.ctx.currentTime, 0.1); }

  /** Silence de la boucle pendant une vidéo, qui porte sa propre musique. */
  couperMusique(oui: boolean): void { this.muette = oui; if (this.ctx) this.musique.gain.setTargetAtTime(oui ? 0 : 0.5, this.ctx.currentTime, 0.05); }
  private muette = false;

  private note(type: OscillatorType, freq: number, t: number, duree: number, vol: number, sortie: AudioNode, vers?: number): void {
    const c = this.ctx!; const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(sortie); o.start(t); o.stop(t + duree + 0.02);
  }
  private souffle(t: number, duree: number, vol: number, sortie: AudioNode, coupe: number): void {
    const c = this.ctx!; const s = c.createBufferSource(); const g = c.createGain(); const q = c.createBiquadFilter();
    s.buffer = this.bruit; q.type = 'highpass'; q.frequency.value = coupe;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(q).connect(g).connect(sortie); s.start(t); s.stop(t + duree);
  }
  private planifier(): void {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    if (this.prochain < c.currentTime) this.prochain = c.currentTime + 0.05;
    while (this.prochain < c.currentTime + 0.2) {
      const i = this.pas % 64; const m = i >> 3; const t = this.prochain;
      if (CHANT[i]) this.note('square', f(CHANT[i]), t, CROCHE * 1.6, 0.075, this.musique);
      if (i % 4 === 0) this.note('triangle', f(BASSE[m] - (i % 8 ? -7 : 0)), t, CROCHE * 3, 0.2, this.musique);
      this.note('triangle', f(ACCORDS[m][i % 3] + 12), t, CROCHE * 0.8, 0.05, this.musique);
      if (i % 2) this.souffle(t, 0.04, 0.05, this.musique, 7000);
      this.pas++; this.prochain += CROCHE;
    }
  }
  jouer(e: Effet): void {
    const c = this.ctx; if (!c || !this.actif) return;
    const t = c.currentTime + 0.005; const s = this.general;
    if (e === 'saut') this.note('square', 280, t, 0.16, 0.1, s, 620);
    if (e === 'atterrir') this.souffle(t, 0.07, 0.07, s, 1500);
    if (e === 'etincelle') [84, 88, 91, 96].forEach((n, i) => this.note('square', f(n), t + i * 0.055, 0.18, 0.09, s));
    if (e === 'chute') this.note('triangle', 520, t, 0.4, 0.2, s, 130);
    if (e === 'controle') [72, 79, 84].forEach((n, i) => this.note('triangle', f(n), t + i * 0.09, 0.35, 0.2, s));
    if (e === 'clic') this.note('square', 660, t, 0.06, 0.06, s);
    if (e === 'aide') [67, 71, 74, 79].forEach((n, i) => this.note('triangle', f(n), t + i * 0.07, 0.3, 0.18, s));
    if (e === 'tir') { this.souffle(t, 0.1, 0.09, s, 2500); this.note('square', 520, t, 0.09, 0.05, s, 240); }
    if (e === 'touche') { this.souffle(t, 0.09, 0.14, s, 900); this.note('triangle', 300, t, 0.1, 0.16, s, 180); }
    if (e === 'casse') { this.souffle(t, 0.24, 0.18, s, 500); [67, 72, 76].forEach((n, i) => this.note('square', f(n), t + i * 0.05, 0.14, 0.07, s)); }
    if (e === 'glace') { this.souffle(t, 0.12, 0.08, s, 5000); [96, 91].forEach((n, i) => this.note('triangle', f(n), t + i * 0.04, 0.12, 0.09, s)); }
    if (e === 'rebond') this.note('triangle', 240, t, 0.3, 0.2, s, 900);
    if (e === 'vapeur') this.souffle(t, 0.5, 0.05, s, 3500);
    if (e === 'compte') { this.note('square', f(72), t, 0.25, 0.1, s); this.note('triangle', f(48), t, 0.4, 0.2, s); }
    if (e === 'fete') [72, 76, 79, 84, 88, 91, 96, 91, 96].forEach((n, i) => { this.note('square', f(n), t + i * 0.11, 0.35, 0.08, s); this.note('triangle', f(n - 12), t + i * 0.11, 0.4, 0.13, s); });
    if (e === 'aie') this.note('square', 330, t, 0.2, 0.09, s, 160);
    if (e === 'fin') [[72, 0], [76, .13], [79, .26], [84, .39], [79, .56], [84, .7], [88, .84]].forEach(([n, d]) => { this.note('square', f(n), t + d, 0.4, 0.09, s); this.note('triangle', f(n - 12), t + d, 0.45, 0.16, s); });
  }
}
