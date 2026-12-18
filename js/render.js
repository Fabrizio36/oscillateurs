// ============================================================
// js/render.js — rendu SVG des deux scènes MHS (Task 5)
//
// Aucune dépendance, aucun état global : chaque fonction
// nettoie son <svg> (clear) puis le dessine d'un seul coup.
// Les fonctions sont pures côté logique (même entrée → même
// DOM), testables sous Node avec un stub DOM (test/render.smoke.mjs).
//
// Géométrie (viewBox 400×300) :
//  - Pendule : pivot (200,40) ; R = 70 + (L−0,3)/2,4·120 px
//    (L ∈ [0,3 ; 2,7] m) ; bobine (200+R·sinθ, 40+R·cosθ).
//  - Ressort : mur x=40, axe y=150, équilibre x=240 ;
//    X = 240 + (x/0,25)·120 px (x ∈ [−0,25 ; 0,25] m) ;
//    taille de la masse ∝ m (24 px à m=0,1 → 72 px à m=2,0).
//
// Couleurs = source unique du contrat B8 (COLORS) :
//   Éc #0071e3 · Ep #ff9f0a · F #ff3b30 · v #34c759
//
// Flèches (rulings T5) : longueur = min(60, |q|·S), q = 0 →
// pas de flèche. S_V = 30 px/(m/s) (v, les deux scènes).
// S_F ressort : 16 px/N (ruling figé à 3 px/N, dévié — voir
// rapport task-5-report.md, § Réserves : 3 px/N rendait la
// flèche invisible dans la scène par défaut k=10, F≤2,5 N).
// F pendule : « direction seule » (ruling B) — longueur
// 60·|sin θ| px, tangente, vers l'équilibre (θ = 0 → aucune).
//
// Étiquettes : aucun texte littéral hors i18n (B4) —
// « θ = …° » et « x = 0 » / « x = … m » via t()/fmt() (D17).
// ============================================================
import { t, fmt } from './i18n.js';

/** Source unique des couleurs du contrat B8. */
export const COLORS = {
  ec: '#0071e3', // Éc — cinétique (bleu)
  ep: '#ff9f0a', // Ep — potentielle (orange)
  f:  '#ff3b30', // F — force (rouge)
  v:  '#34c759', // v — vitesse (vert)
};

const NS = 'http://www.w3.org/2000/svg';
const r2 = (n) => Math.round(n * 100) / 100;

function el(tag, attrs) {
  const e = document.createElementNS(NS, tag);
  for (const [k, val] of Object.entries(attrs || {})) e.setAttribute(k, val);
  return e;
}

/** Vide entièrement le <svg> (appels successifs sans accumulation). */
export function clear(svg) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
}

/**
 * Flèche de (x1,y1) vers (x2,y2) : tige + tête plein.
 * Tête = min(12 px, moitié de la longueur) pour rester lisible
 * même sur les flèches courtes. Renvoie null si longueur nulle.
 */
export function arrow(parent, x1, y1, x2, y2, color, width = 4) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1e-9) return null;
  const head = Math.min(12, len / 2);
  const ux = dx / len, uy = dy / len;
  const bx = x2 - ux * head, by = y2 - uy * head; // base de la tête
  const px = -uy, py = ux;                       // perpendiculaire
  const w = head * 0.6;
  parent.appendChild(el('line', {
    x1: r2(x1), y1: r2(y1), x2: r2(bx), y2: r2(by),
    stroke: color, 'stroke-width': width, 'stroke-linecap': 'round',
  }));
  parent.appendChild(el('polygon', {
    points: `${r2(x2)},${r2(y2)} ${r2(bx + px * w)},${r2(by + py * w)} ${r2(bx - px * w)},${r2(by - py * w)}`,
    fill: color,
  }));
  return null;
}

/**
 * Scène pendule.
 * @param svg  <svg> cible (sera vidé)
 * @param L    longueur du fil, m ∈ [0,3 ; 2,7]
 * @param theta angle par rapport à la verticale, rad (signé)
 * @param v    vitesse linéaire de la bobine, m/s (signé, >0 = θ croissant)
 */
export function renderPendulum(svg, { L, theta, v }) {
  clear(svg);
  const PX = 200, PY = 40;
  const R = 70 + ((L - 0.3) / 2.4) * 120;
  const bx = PX + R * Math.sin(theta);
  const by = PY + R * Math.cos(theta);

  // Plafond (support du pivot)
  svg.appendChild(el('line', { x1: 150, y1: 40, x2: 250, y2: 40, stroke: '#555', 'stroke-width': 5 }));
  // Verge pivot → bobine
  svg.appendChild(el('line', { x1: PX, y1: PY, x2: r2(bx), y2: r2(by), stroke: '#3a3a3c', 'stroke-width': 3 }));

  // Arc orange (couleur Ep, B8) de la verticale à θ, rayon 40 px (plan T5)
  const deg = (theta * 180) / Math.PI;
  const rA = 40;
  if (Math.abs(theta) > 1e-3) {
    svg.appendChild(el('path', {
      d: `M ${PX} ${PY + rA} A ${rA} ${rA} 0 0 ${theta > 0 ? 0 : 1} ${r2(PX + rA * Math.sin(theta))} ${r2(PY + rA * Math.cos(theta))}`,
      fill: 'none', stroke: COLORS.ep, 'stroke-width': 1.5,
    }));
  }
  const lr = rA + 16;
  const label = el('text', {
    x: r2(PX + lr * Math.sin(theta / 2)), y: r2(PY + lr * Math.cos(theta / 2)),
    'text-anchor': 'middle', 'font-size': 14, fill: '#1c1c1e',
  });
  // Pas d'espace avant « ° » (typographie FR) : « θ = 15° »
  label.textContent = 'θ = ' + fmt(deg, 0) + t('unit.deg');
  svg.appendChild(label);

  // Bobine
  svg.appendChild(el('circle', { cx: r2(bx), cy: r2(by), r: 14, fill: '#1c1c1e', stroke: '#000' }));

  // Flèche verte v (B8) : tangente à la trajectoire, sens = signe de v.
  // Décalée 8 px radialement vers le pivot (revue T5, Minor 3)
  // pour ne pas chevaucher la flèche F.
  if (Math.abs(v) > 1e-9) {
    const len = Math.min(60, 30 * Math.abs(v));
    const d = Math.sign(v);
    const ux = d * Math.cos(theta), uy = -d * Math.sin(theta);
    const ox = -8 * Math.sin(theta), oy = -8 * Math.cos(theta);
    arrow(svg, bx + ox, by + oy, bx + ox + ux * len, by + oy + uy * len, COLORS.v);
  }

  // Flèche rouge F (B8) : tangente, rappel vers l'équilibre (sens = −sign θ).
  // Longueur 60·|sin θ| px (ruling B « direction seule ») ; θ = 0 → aucune.
  // Décalée 8 px radialement vers l'extérieur (revue T5, Minor 3).
  if (Math.abs(theta) > 1e-9) {
    const len = 60 * Math.abs(Math.sin(theta));
    const d = -Math.sign(theta);
    const ux = d * Math.cos(theta), uy = -d * Math.sin(theta);
    const ox = 8 * Math.sin(theta), oy = 8 * Math.cos(theta);
    arrow(svg, bx + ox, by + oy, bx + ox + ux * len, by + oy + uy * len, COLORS.f);
  }
}

/**
 * Scène masse-ressort (horizontal).
 * @param svg  <svg> cible (sera vidé)
 * @param x    déplacement par rapport à l'équilibre, m (signé)
 * @param A    amplitude, m (contexte d'affichage)
 * @param v    vitesse, m/s (signé, >0 = vers la droite)
 * @param F    force de rappel −kx, N (signé)
 * @param m    masse, kg ∈ [0,1 ; 2,0] (taille de la masse)
 */
export function renderSpring(svg, { x, A, v, F, m }) {
  clear(svg);
  const Y = 150, X0 = 240;
  const cx = X0 + (x / 0.25) * 120;
  // 24→72 px : ruling T5 (écart au plan 18→32, documenté — task-5-report.md § Réserves)
  const size = 24 + ((m - 0.1) / 1.9) * 48;
  const left = cx - size / 2;

  // Mur (x = 40) + hachures diagonales (revue T5, Minor 1)
  svg.appendChild(el('line', { x1: 40, y1: 110, x2: 40, y2: 190, stroke: '#555', 'stroke-width': 5 }));
  for (let y = 115; y <= 175; y += 20) {
    svg.appendChild(el('line', { x1: 40, y1: y, x2: 30, y2: y + 10, stroke: '#555', 'stroke-width': 2 }));
  }
  // Position d'équilibre (pointillés)
  svg.appendChild(el('line', { x1: X0, y1: 122, x2: X0, y2: 178, stroke: '#aeaeb2', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }));

  // Ressort : trait droit, zigzag, trait droit jusqu'au bord gauche de la masse
  const coils = 8;
  const x1 = 55;
  const x2 = Math.max(x1 + 8, left - 8);
  const step = (x2 - x1) / coils;
  let d = `M 40 ${Y} L ${x1} ${Y}`;
  for (let i = 1; i <= coils; i++) {
    d += ` L ${r2(x1 + i * step)} ${i === coils ? Y : Y + (i % 2 === 1 ? -18 : 18)}`;
  }
  d += ` L ${r2(left)} ${Y}`;
  svg.appendChild(el('path', { d, fill: 'none', stroke: '#3a3a3c', 'stroke-width': 3, 'stroke-linejoin': 'round' }));

  // Masse (taille ∝ m)
  svg.appendChild(el('rect', {
    x: r2(left), y: r2(Y - size / 2), width: r2(size), height: r2(size),
    fill: '#1c1c1e', stroke: '#000',
  }));

  // Étiquette position : « x = 0 » à l'équilibre, « x = … m » sinon (B4)
  const label = el('text', {
    x: r2(cx), y: r2(Y - size / 2 - 12),
    'text-anchor': 'middle', 'font-size': 14, fill: '#1c1c1e',
  });
  label.textContent = Math.abs(x) < 1e-9 ? 'x = 0' : 'x = ' + fmt(x, 2) + ' ' + t('unit.m');
  svg.appendChild(label);

  // Flèche verte v (B8) : horizontale, au-dessus de la masse, sens = signe de v
  if (Math.abs(v) > 1e-9) {
    const len = Math.min(60, 30 * Math.abs(v));
    const d = Math.sign(v);
    const ay = Y - size / 2 - 8;
    arrow(svg, cx, ay, cx + d * len, ay, COLORS.v);
  }

  // Flèche rouge F = −kx (B8) : horizontale, sous la masse, sens = signe de F
  if (Math.abs(F) > 1e-9) {
    const len = Math.min(60, 16 * Math.abs(F));
    const d = Math.sign(F);
    const fy = Y + size / 2 + 10;
    arrow(svg, cx, fy, cx + d * len, fy, COLORS.f);
  }
}
