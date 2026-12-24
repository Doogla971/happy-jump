// Petits outils partagés. Hasard à graine fixe : chaque rendu est identique.
const alea = (g) => () => { g = (g * 1664525 + 1013904223) >>> 0; return g / 4294967296; };
const COULEURS = ["#ff6b6b", "#ffd166", "#5de2d0", "#9b87f5", "#eaf6ff"];
const PLACES = [[34, 117], [27, 79], [47, 45], [83, 27], [121, 45], [142, 79], [134, 117]];
function grain(parent, x, y, t, c) { const e = document.createElement("i"); e.className = "g"; e.style.cssText = `left:${x}px;top:${y}px;width:${t}px;height:${t}px;background:${c}`; parent.appendChild(e); return e; }
function neige(tl, parent, n, duree, r) { for (let i = 0; i < n; i++) { const e = grain(parent, r() * 500 - 10, r() * 300 - 40, r() > 0.7 ? 2 : 1, "#dce8ff"); tl.fromTo(e, { x: 0, y: 0 }, { x: -20 + r() * 30, y: 40 + r() * 50, duration: duree, ease: "none" }, 0); } }
function feu(tl, parent, x, y, t, c, r) { const m = 22; for (let i = 0; i < m; i++) { const a = (i / m) * Math.PI * 2, d = (i % 2 ? 34 : 22) + r() * 5; const e = grain(parent, x, y, 2, i % 3 ? c : "#fff7dd"); tl.set(e, { opacity: 0 }, 0); tl.fromTo(e, { x: 0, y: 0, opacity: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d, duration: 0.7, ease: "power2.out", immediateRender: false }, t); tl.to(e, { y: Math.sin(a) * d + 12, opacity: 0, duration: 0.7, ease: "power1.in" }, t + 0.7); } }
function gerbe(tl, parent, x, y, t, m, r) { for (let i = 0; i < m; i++) { const a = r() * Math.PI * 2, d = 10 + r() * 22; const e = grain(parent, x, y, 2, COULEURS[i % 5]); tl.set(e, { opacity: 0 }, 0); tl.fromTo(e, { x: 0, y: 0, opacity: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: 0, duration: 0.6, ease: "power2.out", immediateRender: false }, t); } }
function pose(tl, id, largeur, etapes) { for (const [t, f] of etapes) tl.set(id, { backgroundPositionX: `${-f * largeur}px` }, t); }
/** Grand feu d'artifice : une fusée qui monte, puis deux couronnes et des étincelles qui retombent. */
function grandFeu(tl, parent, x, y, t, c, c2, r) {
  const f = grain(parent, x, y, 3, "#fff7dd"); tl.set(f, { opacity: 0 }, 0); tl.fromTo(f, { y: 150, opacity: 1 }, { y: 0, opacity: 0.6, duration: 0.55, ease: "power2.out", immediateRender: false }, t - 0.55); tl.set(f, { opacity: 0 }, t);
  for (let i = 0; i < 62; i++) { const ext = i < 26, mid = i >= 42, m = ext ? 26 : mid ? 20 : 16, a = ((ext ? i : mid ? i - 41.5 : i - 26) / m) * Math.PI * 2, d = (ext ? 58 : mid ? 45 : 30) + r() * 6; const e = grain(parent, x, y, ext ? 3 : 2, ext ? c : i % 2 ? c2 : "#fff7dd"); tl.set(e, { opacity: 0 }, 0);
    tl.fromTo(e, { x: 0, y: 0, opacity: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d, duration: 0.8, ease: "power3.out", immediateRender: false }, t); tl.to(e, { y: Math.sin(a) * d + 20, opacity: 0, duration: 1, ease: "power1.in" }, t + 0.8); }
}
