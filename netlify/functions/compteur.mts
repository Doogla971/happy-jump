import { createHash, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { lireTotal, type Reserve, type Total } from '../../serveur/compteur';

const n = (x: number): string => x.toLocaleString('fr-FR');
/** Ignore les espaces et guillemets ajoutés par un copier-coller, au début ou à la fin. */
const propre = (s: string): string => s.normalize('NFKC').replace(/[\u200b-\u200d\u2060\ufeff]/g, '').replace(/^[\s"'«»]+|[\s"'«»]+$/g, '');
const empreinte = (s: string): Buffer => createHash('sha256').update(s).digest();
const page = (corps: string, status = 200): Response => new Response(`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Compteur HAPPY JUMP</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:center;gap:18px;padding:24px;box-sizing:border-box;background:#11152b;color:#fff6dc;font:18px/1.45 system-ui,sans-serif;text-align:center}h1{font-size:22px;margin:0;color:#ffd166}p{margin:0;max-width:36em}.chiffres{display:flex;gap:40px;justify-content:center}.chiffres b{display:block;font-size:56px;line-height:1.1}input,button{font:inherit;padding:12px 14px;border:2px solid #ffd166;background:#0a0d1f;color:inherit}button{background:#ffd166;color:#11152b;cursor:pointer}form{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}label{flex-basis:100%}table{border-collapse:collapse}td,th{padding:5px 16px;border-bottom:1px solid #ffffff2e;text-align:right}td:first-child,th:first-child{text-align:left}small{opacity:.8}</style><h1>HAPPY JUMP 2027</h1>${corps}</html>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'" } });
const formulaire = (avis = ''): string => `<form method="post"><label for="code">${avis || 'Votre code pour voir le compteur'}</label><input id="code" name="code" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" required autofocus><button>Voir</button></form>`;
const resultat = (t: Total): string => `<div class="chiffres"><p><b>${n(t.joueurs)}</b>joueurs</p><p><b>${n(t.parties)}</b>parties</p></div>
<table><tr><th>Jour</th><th>Joueurs</th><th>Parties</th></tr>${Object.entries(t.jours).sort().reverse().slice(0, 31).map(([j, x]) => `<tr><td>${j.split('-').reverse().join('/')}</td><td>${n(x.joueurs)}</td><td>${n(x.parties)}</td></tr>`).join('') || '<tr><td colspan="3">Aucune partie pour le moment</td></tr>'}</table>
<p><small>Joueurs : appareils qui commencent sans partie enregistrée. C'est une estimation : une personne qui joue sur deux appareils compte pour deux.</small></p>`;

export default async (req: Request): Promise<Response> => {
  const attendu = propre(process.env.COMPTEUR_CODE ?? '');
  if (attendu.length < 8) return page('<p>Le code n\'est pas encore réglé. Dans Netlify, créez la variable COMPTEUR_CODE avec au moins 8 caractères, puis mettez le site à jour.</p>', 503);
  if (req.method !== 'POST') return page(formulaire());
  const code = propre(String((await req.formData().catch(() => null))?.get('code') ?? ''));
  if (!timingSafeEqual(empreinte(code), empreinte(attendu))) return page(formulaire('Ce code ne correspond pas. Vérifiez les majuscules et les minuscules, puis réessayez.'), 401);
  return page(resultat(await lireTotal(getStore('compteur') as unknown as Reserve)));
};
export const config = { path: '/compteur', method: ['GET', 'POST'], rateLimit: { windowLimit: 15, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
