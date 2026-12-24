/** Réunit clavier et tactile en une seule intention de jeu : gauche, droite, saut, tir. */
type Role = 'g' | 'd' | 's' | 't';
const ROLE: Record<string, Role> = { ArrowLeft: 'g', ArrowRight: 'd', ArrowUp: 's', ' ': 's', Spacebar: 's', q: 'g', a: 'g', d: 'd', z: 's', w: 's', x: 't', f: 't', Enter: 't' };

export class Commandes {
  actives = false;
  private touches = new Map<string, Role>();
  private doigts = new Map<number, Role>();
  private saut = false; private tir = false;

  constructor() {
    addEventListener('keydown', (e) => {
      const r = ROLE[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (!r || !this.actives || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key === ' ' || e.key === 'Enter') && e.target instanceof HTMLButtonElement) return; // le bouton sélectionné garde Espace
      e.preventDefault();
      if (e.repeat) return;
      this.touches.set(e.code, r);
      if (r === 's') this.saut = true; if (r === 't') this.tir = true;
    });
    addEventListener('keyup', (e) => this.touches.delete(e.code));
    addEventListener('blur', () => this.relacher());
  }

  /** Un doigt peut glisser d'un bouton à l'autre sans être relevé ; plusieurs doigts sont suivis à la fois. */
  brancherTactile(zone: HTMLElement): void {
    const boutons = [...zone.querySelectorAll<HTMLElement>('[data-role]')];
    const viser = (e: PointerEvent): void => {
      // Le bouton le plus proche gagne, avec une marge pour les doigts imprécis.
      let role: Role | undefined; let proche = 14;
      for (const b of boutons) {
        const r = b.getBoundingClientRect(); const d = Math.max(r.left - e.clientX, e.clientX - r.right, r.top - e.clientY, e.clientY - r.bottom, 0);
        if (d < proche) { proche = d; role = b.dataset.role as Role; }
      }
      if (role === 's' && this.doigts.get(e.pointerId) !== 's') this.saut = true;
      if (role === 't' && this.doigts.get(e.pointerId) !== 't') this.tir = true;
      if (role) this.doigts.set(e.pointerId, role); else this.doigts.delete(e.pointerId);
      const pris = new Set(this.doigts.values()); for (const b of boutons) b.classList.toggle('presse', pris.has(b.dataset.role as Role));
    };
    const lever = (e: PointerEvent): void => { this.doigts.delete(e.pointerId); const pris = new Set(this.doigts.values()); for (const b of boutons) b.classList.toggle('presse', pris.has(b.dataset.role as Role)); };
    zone.addEventListener('pointerdown', (e) => { if (!this.actives) return; e.preventDefault(); viser(e); });
    addEventListener('pointermove', (e) => { if (this.doigts.has(e.pointerId)) viser(e); });
    addEventListener('pointerup', lever); addEventListener('pointercancel', lever);
    zone.addEventListener('contextmenu', (e) => e.preventDefault());
    zone.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  }
  private tient(r: Role): boolean { return [...this.touches.values(), ...this.doigts.values()].includes(r); }
  get direction(): number { return this.actives ? Number(this.tient('d')) - Number(this.tient('g')) : 0; }
  get sautTenu(): boolean { return this.actives && this.tient('s'); }
  /** Vrai une seule fois par appui. */
  prendreSaut(): boolean { const s = this.saut && this.actives; this.saut = false; return s; }
  prendreTir(): boolean { const s = this.tir && this.actives; this.tir = false; return s; }
  relacher(): void { this.touches.clear(); this.doigts.clear(); this.saut = false; this.tir = false; document.querySelectorAll('.presse').forEach((b) => b.classList.remove('presse')); }
}
